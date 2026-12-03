# SkinSight prediction API

The browser calls FastAPI directly. Set NEXT_PUBLIC_API_BASE_URL for the frontend and configure the backend to allow the frontend origin. The public demo defaults to approved samples only.

| Method and path | Behavior |
| --- | --- |
| GET /api/v1/health | Returns mode and model version. Returns 503 when real inference is unavailable. |
| GET /api/v1/samples | Returns a samples array with id, name, thumbnail_url, attribution, and dataset_label. Thumbnail URLs may be relative to the API origin. |
| POST /api/v1/predict/sample | Accepts JSON with sample_id. The server resolves it from the approved manifest. |
| POST /api/v1/predict | Accepts one multipart image field. JPEG, PNG, and WebP up to 10 MiB and 25 million decoded pixels. Disabled by default. |

Successful predictions contain mode, model_version, predicted_category, and scores. Scores are seven objects with category and score fields, sorted by descending score. Real scores come from softmax over the seven outputs. Development mock responses use mode mock and a null model version. The interface labels mock results as simulated. Real mode never falls back to a mock.

The supported category order in the initial model bundle is akiec, bcc, bkl, df, mel, nv, vasc. The model bundle records this order explicitly.

Errors return code and message. Status codes include 400 for malformed requests, 403 for disabled uploads, 408 for request read timeouts, 404 for missing samples, 413 for size limits, 415 for unsupported formats, 422 for invalid images, 429 for throttling, 500 for unexpected failures, and 503 for unavailable inference.
