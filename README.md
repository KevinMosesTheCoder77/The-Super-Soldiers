# SkinSight

SkinSight is an App Dev Club at the University of Maryland educational research project. The Next.js frontend previews images and presents scores. A separate FastAPI service validates images and runs a PyTorch model. The browser calls the service over HTTP. Training runs in Colab and publishes a model bundle that the service can load on CPU.

Training on HAM10000 and release of curated samples require approved dataset access. This checkout does not include trained weights, personal images, curated images, or measured performance.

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

Open [localhost:3000](http://localhost:3000), select **Analyze an Image**, and choose a non-sensitive JPEG, PNG, or WebP. The API mock returns a fixed uniform fixture and the interface explicitly labels it simulated. Samples remain empty until you configure an approved manifest. The upload route and file chooser default to off unless their respective settings are enabled.

## Train and serve

Follow the [step-by-step Colab training guide](docs/training.md) for dataset access, setup, and bundle export.

1. Obtain the datasets through approved sources and place their metadata/images under the paths configured at the top of each notebook: [HAM10000](ml/notebooks/train_ham10000.ipynb), [BCN20000](ml/notebooks/train_bcn20000.ipynb), and [PAD-UFES-20](ml/notebooks/train_pad_ufes20.ipynb).
2. Run these notebooks independently to create their lesion- or patient-grouped splits, train each base model, and produce held-out evaluation reports. All use the five shared classes documented in [training.md](docs/training.md). Confirm the reported GPU and compatible Torch and Torchvision builds. Save versioned artifacts outside the temporary notebook runtime.
3. Optionally run the [HAM-to-PAD](ml/notebooks/finetune_pad_from_ham10000.ipynb), [BCN-to-PAD](ml/notebooks/finetune_pad_from_bcn20000.ipynb), and [BCN-to-PAD with 8 frozen epochs](ml/notebooks/finetune_pad_from_bcn20000_frozen8.ipynb) fine-tuning notebooks after creating the source bundles. Each writes a new bundle without overwriting its source model or other runs.
4. Once all six bundles exist, run [compare_models.ipynb](ml/notebooks/compare_models.ipynb) for the six-model-by-three-dataset results.
5. These five-class cross-dataset bundles are not compatible with the current FastAPI service, which still expects the original seven HAM10000 classes. Do not configure one as the website's live model until the API and frontend class contracts are updated.
6. For a compatible model bundle, check [API readiness](http://localhost:8000/api/v1/health) for the configured version. Real mode reports unavailable if it cannot load the configured bundle.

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

See the [demo runbook](docs/demo.md), [API contract](docs/api.md), and [model card](docs/model-card.md). SkinSight explores a limited set of dermoscopic image classes and is for educational research only. Model scores must never guide diagnosis, triage, or treatment.
