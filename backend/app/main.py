import asyncio
import json
import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from starlette.concurrency import run_in_threadpool
from starlette.datastructures import UploadFile
from starlette.exceptions import HTTPException

from .images import MAX_BYTES, MEDIA_TYPES, InputError, decode_image
from .predictor import MockPredictor, ModelPredictor
from .schemas import Prediction, Sample, SampleRequest

logger = logging.getLogger(__name__)
ROOT = Path(__file__).resolve().parents[1]
API = "/api/v1"
MAX_REQUEST_BYTES = MAX_BYTES + 64 * 1024


def error_response(status, code, message):
    return JSONResponse({"code": code, "message": message}, status_code=status)


class RequestLimit:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["method"] != "POST" or not scope["path"].startswith(f"{API}/predict"):
            await self.app(scope, receive, send)
            return

        limit = 4096 if scope["path"].endswith("/sample") else MAX_REQUEST_BYTES
        received = 0
        deadline = asyncio.get_running_loop().time() + 15

        async def bounded_receive():
            nonlocal received
            try:
                async with asyncio.timeout_at(deadline):
                    message = await receive()
            except TimeoutError as error:
                raise InputError(408, "upload_timeout", "The upload took too long.") from error
            received += len(message.get("body", b""))
            if received > limit:
                raise InputError(413, "request_too_large", "The request exceeds the size limit.")
            return message

        await self.app(scope, bounded_receive, send)


def create_app():
    mode = os.getenv("SKINSIGHT_MODE", "model")
    allow_uploads = os.getenv("SKINSIGHT_ALLOW_UPLOADS") == "true"
    sample_dir = Path(os.getenv("SKINSIGHT_SAMPLE_DIR", str(ROOT / "samples"))).resolve()
    origins = os.getenv("SKINSIGHT_ALLOWED_ORIGINS", "http://localhost:3000").split(",")

    @asynccontextmanager
    async def lifespan(app):
        if mode not in {"model", "mock"}:
            raise ValueError("SKINSIGHT_MODE must be model or mock")
        app.state.samples = {}
        app.state.inference_slots = asyncio.Semaphore(2)
        for raw in json.loads((sample_dir / "manifest.json").read_text()):
            sample = Sample.model_validate(raw)
            path = (sample_dir / sample.filename).resolve()
            if not path.is_relative_to(sample_dir) or not path.is_file() or sample.id in app.state.samples:
                raise ValueError("Invalid sample manifest")
            app.state.samples[sample.id] = (sample, path)
        app.state.predictor = None
        try:
            if mode == "mock":
                logger.warning("SkinSight is running with simulated output")
                app.state.predictor = MockPredictor()
            else:
                model_dir = os.getenv("SKINSIGHT_MODEL_DIR")
                if model_dir:
                    app.state.predictor = await run_in_threadpool(ModelPredictor, Path(model_dir))
        except (OSError, ValueError, RuntimeError, KeyError, ImportError):
            logger.exception("SkinSight could not load the configured model")
        yield

    app = FastAPI(title="SkinSight", lifespan=lifespan)

    @app.exception_handler(InputError)
    async def input_error(_request, error):
        return error_response(error.status, error.code, str(error))

    @app.exception_handler(RequestValidationError)
    async def validation_error(_request, _error):
        return error_response(400, "invalid_request", "Check the request fields and try again.")

    @app.exception_handler(HTTPException)
    async def http_error(_request, error):
        return error_response(error.status_code, "invalid_request", "The request could not be processed.")

    @app.exception_handler(Exception)
    async def unexpected_error(_request, _error):
        logger.error("Unexpected SkinSight request failure")
        return error_response(500, "internal_error", "Analysis failed. Try again.")

    def require_predictor():
        if app.state.predictor is None:
            raise InputError(503, "model_unavailable", "The trained model is unavailable.")
        return app.state.predictor

    def require_sample(sample_id):
        if sample_id not in app.state.samples:
            raise InputError(404, "sample_not_found", "This dermoscopic sample is unavailable.")
        return app.state.samples[sample_id]

    async def classify(read_image):
        predictor = require_predictor()
        if app.state.inference_slots.locked():
            raise InputError(429, "busy", "The service is busy. Try again shortly.")
        async with app.state.inference_slots:
            data = await read_image()
            return await run_in_threadpool(lambda: predictor.predict(decode_image(data)))

    @app.get(f"{API}/health")
    async def health():
        predictor = require_predictor()
        return {"mode": mode, "model_version": predictor.version}

    @app.get(f"{API}/samples")
    async def samples():
        return {"samples": [
            {**sample.model_dump(exclude={"filename"}), "thumbnail_url": f"{API}/samples/{sample.id}/image"}
            for sample, _ in app.state.samples.values()
        ]}

    @app.get(f"{API}/samples/{{sample_id}}/image")
    async def thumbnail(sample_id: str):
        _, path = require_sample(sample_id)
        return FileResponse(path, headers={"X-Content-Type-Options": "nosniff"})

    @app.post(f"{API}/predict/sample", response_model=Prediction)
    async def predict_sample(request: SampleRequest):
        _, path = require_sample(request.sample_id)

        def read():
            with path.open("rb") as file:
                return file.read(MAX_BYTES + 1)

        return await classify(lambda: run_in_threadpool(read))

    @app.post(f"{API}/predict", response_model=Prediction)
    async def predict_upload(request: Request):
        if not allow_uploads:
            raise InputError(403, "uploads_disabled", "This SkinSight demo accepts curated samples only.")
        require_predictor()
        if not request.headers.get("content-type", "").lower().startswith("multipart/form-data;"):
            raise InputError(400, "invalid_request", "Send a multipart image field.")
        if app.state.inference_slots.locked():
            raise InputError(429, "busy", "The service is busy. Try again shortly.")
        async with app.state.inference_slots:
            # Apply byte and time limits before the multipart parser opens temporary files.
            await request.body()
            async with request.form(max_files=1, max_fields=0) as form:
                image = form.get("image")
                if len(form) != 1 or not isinstance(image, UploadFile):
                    raise InputError(400, "invalid_request", "Send one file in the image field.")
                media_type = (image.content_type or "").split(";", 1)[0].strip().lower()
                if media_type not in MEDIA_TYPES:
                    raise InputError(415, "unsupported_format", "Choose a JPEG, PNG, or WebP image.")
                data = await image.read(MAX_BYTES + 1)
            predictor = require_predictor()
            return await run_in_threadpool(lambda: predictor.predict(decode_image(data)))

    app.add_middleware(RequestLimit)
    app.add_middleware(
        CORSMiddleware, allow_origins=[origin.strip() for origin in origins],
        allow_methods=["GET", "POST"], allow_headers=["Content-Type"],
    )
    return app


app = create_app()
