# SkinSight

SkinSight is an App Dev Club at the University of Maryland educational research project. The Next.js frontend previews images and presents scores. A separate FastAPI service validates images and runs a PyTorch model. The browser calls the service over HTTP. Training can run locally or in Colab and exports a model bundle that the service loads on CPU.

Training on HAM10000 and release of curated samples require approved dataset access. Raw data, approved local samples, and trained weights stay outside Git. The [model card](docs/model-card.md) records measured performance for the first local run.

## Local setup

Install Node.js 24 and Python 3.12, then open a terminal in the folder containing this README. Python 3.14 was also verified on Apple silicon. Use `node --version` and `python3 --version` to check what your terminal sees.

### Run with the trained model

1. Get the team-approved `ham10000-b0-dec05-local-inference-verified.zip` and its `.sha256` file. This release candidate is 14.41 MiB. On macOS or Linux, run `shasum -a 256 -c ham10000-b0-dec05-local-inference-verified.zip.sha256` beside the ZIP and check that it reports `OK`. Extract the folder `ham10000-b0-dec05-local` directly under `artifacts/inference/`. You should see `artifacts/inference/ham10000-b0-dec05-local/weights.pt`, `manifest.json`, `classes.json`, and `preprocessing.json`. The raw HAM10000 dataset and a training run are unnecessary.
2. Run setup once, and again when the dependency files change. It creates the local Python environment `.venv`, installs the model runtime, and installs the exact frontend dependencies from `package-lock.json`.

   ```bash
   npm run setup:local
   ```

3. Start both services from the same terminal.

   ```bash
   npm run dev:local
   ```

4. Open [the analysis page](http://localhost:3000/analyze). Select an approved dermoscopic sample or choose a non-sensitive dermoscopic JPEG, PNG, or WebP. Press **Analyze image**. [API health](http://localhost:8000/api/v1/health) shows `mode: model` and the loaded version. Press **Control+C** in the launcher terminal to stop both services.

For the sample picker, put a team-approved manifest and its images in `artifacts/demo-samples/`. Without those files, the launcher still supports choosing a local image. For a sample-only demo, set `SKINSIGHT_ALLOW_UPLOADS=false`. See the [demo runbook](docs/demo.md) for sample setup.

### Run without the model

```bash
npm run setup:local -- mock
npm run dev:local -- mock
```

Mock setup installs the lightweight API dependencies and the same frontend. The results page explicitly labels its fixed scores as simulated. Use real setup later to add PyTorch and run without the `-- mock` option.

### Troubleshooting

- **Python is missing or points to the wrong interpreter.** Install a supported Python, or set `SKINSIGHT_PYTHON=python3.12` for setup before creating `.venv`.
- **A bundle file is missing.** Check that the ZIP extracted into the expected version folder without an extra nested directory. For a different trusted bundle, set `SKINSIGHT_MODEL_DIR` to its directory before launch.
- **A port is already in use.** Stop the older launcher or select unused ports. On macOS and Linux, run `SKINSIGHT_WEB_PORT=3001 SKINSIGHT_API_PORT=8001 npm run dev:local`. The launcher configures the browser URL and API access together.
- **The launcher stalls after a restart in an iCloud-synced checkout.** In Finder, right-click `node_modules` and choose **Keep Downloaded**. Do the same for `.venv`, the inference bundle, and any local demo samples used by the launcher. Press **Command+Shift+.** in Finder to show `.venv`. Wait for Finder's downloads to finish before restarting the launcher. Use a checkout outside cloud-synced folders for a fresh setup. If you keep this checkout in place, the ignored `.env.skinsight-local` file can set `SKINSIGHT_VENV_DIR`, `SKINSIGHT_MODEL_DIR`, and `SKINSIGHT_SAMPLE_DIR` to absolute paths outside the synced folder. Quote paths containing spaces and rerun setup if you choose a new virtual environment.

## Model bundle and training

Distribute the inference ZIP separately from Git history. It contains the weights, ordered labels, preprocessing settings, integrity manifest, aggregate evaluation, and attribution notes. Keep images, split metadata, checkpoints, and training logs out of the inference ZIP. Prefer a team-restricted shared location after approval. A release asset is another option if the repository's audience is appropriate and the team approves distribution.

HAM10000 is attributed to Tschandl, Rosendahl, Kittler, and the ViDIR Group. Its source data are published under CC BY-NC 4.0. Review the applicable terms for the trained weights and pretrained inputs before any release. See the [dataset record](https://doi.org/10.7910/DVN/DBW86T), [ISIC attribution guidance](https://challenge.isic-archive.com/data/), and [model card](docs/model-card.md).

For retraining, see the [training guide](docs/training.md). The December local run is recorded in `artifacts/training-local.log`.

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

See the [demo runbook](docs/demo.md), [API contract](docs/api.md), [model card](docs/model-card.md), and [model comparison guide](docs/model-comparison.md). SkinSight explores a limited set of dermoscopic image classes and is for educational research only. Model scores must never guide diagnosis, triage, or treatment.
