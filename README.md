# SkinSight

SkinSight is an educational research project by the App Dev Club at the University of Maryland. It helps people who are unsure about a spot on their skin learn about it before they see a doctor: they upload a photo, see which of seven common lesion types it looks most like, and learn the warning signs and questions to ask their doctor. It never tells anyone a spot is safe.

The Next.js frontend previews images and presents scores. A separate FastAPI service validates images and runs a PyTorch model. The browser calls the service over HTTP. Training runs in Colab and publishes a model bundle that the service can load on CPU.

HAM10000 is publicly available from [Harvard Dataverse](https://doi.org/10.7910/DVN/DBW86T) under CC BY-NC 4.0 (non-commercial use; accept the terms of use before downloading). This checkout does not include trained weights, personal images, dataset images, or measured performance.

## Local setup

Use Node.js 24 and Python 3.12. Open two terminals at the repository root.

In the first terminal, create a Python environment and start the lightweight mock API.

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements-api.txt
SKINSIGHT_MODE=mock SKINSIGHT_ALLOW_UPLOADS=true python -m uvicorn backend.app.main:app --port 8000 --no-access-log
```

In the second terminal, install dependencies and start the frontend.

```bash
npm ci
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000 NEXT_PUBLIC_ALLOW_UPLOADS=true npm run dev
```

Open [localhost:3000](http://localhost:3000), select **Analyze a Photo**, and choose a non-sensitive JPEG, PNG, or WebP, or pick a research sample. Until the analyze page is connected to the backend (`src/lib/classify.js`), it shows simulated scores and labels them "Simulated output." Sample images are placeholders until real HAM10000 images are added.

## Train and serve

Follow the [step-by-step Colab training guide](docs/training.md) for dataset access, setup, and bundle export.

1. Download the HAM10000 metadata and JPEG files from [Harvard Dataverse](https://doi.org/10.7910/DVN/DBW86T) (accept the terms of use first). Open `ml/notebooks/train_ham10000.ipynb` in Colab, make the development checkout and data available, then select a GPU runtime.
2. Run the notebook to freeze a lesion-grouped split, select a checkpoint on the validation set, and produce the held-out evaluation report. Confirm the reported GPU and compatible Torch and Torchvision builds. Save versioned artifacts outside the temporary notebook runtime.
3. Copy the trusted inference files into `artifacts/<model-version>/`. For local inference, install `backend/requirements.txt` in the virtual environment, then start FastAPI with `SKINSIGHT_MODE=model` and `SKINSIGHT_MODEL_DIR` pointing to that folder. Set the frontend API URL before building or starting Next.js. See [.env.example](.env.example).
4. Check [API readiness](http://localhost:8000/api/v1/health) for the configured version. Real mode reports unavailable if it cannot load the configured bundle.

## Tests

```bash
npm run lint
npm run build
python -m pip install -r backend/requirements-test.txt
python -m pytest backend/tests
python -m unittest discover -s ml/tests
```

Install the real inference requirements as well to run the model-parity test. That test uses temporary untrained weights and synthetic input solely to check that offline and API results match.

## Demo and limitations

See the [demo runbook](docs/demo.md), [API contract](docs/api.md), and [model card](docs/model-card.md). SkinSight explores a limited set of dermoscopic image classes and is for educational research only. Model scores must never guide diagnosis, triage, or treatment. The model is trained on dermoscopic images; ordinary phone photos show less detail, so results on them may be less accurate.