# SkinSight

SkinSight is an educational research project by the App Dev Club at the University of Maryland. It helps people who are unsure about a spot on their skin learn about it before they see a doctor: they upload a phone photo, see which of five common lesion types it looks most like, and learn the warning signs and questions to ask their doctor. It never tells anyone a spot is safe.

The Next.js frontend previews images and presents scores. A separate FastAPI service validates images and runs a PyTorch model. The browser calls the service over HTTP. Training runs in Colab and publishes a model bundle that the service can load on CPU.

## The model

The deployed model is **`padufes20-from-ham10000-v1`**: an EfficientNet-B0 pretrained on ImageNet, trained on [HAM10000](https://doi.org/10.7910/DVN/DBW86T) dermatoscope images, then fine-tuned on [PAD-UFES-20](https://doi.org/10.1016/j.dib.2020.106221) smartphone photos. It covers the five lesion types the two datasets share:

| Code | Lesion type |
|---|---|
| `mel` | Melanoma |
| `nv` | Melanocytic nevus (mole) |
| `bcc` | Basal cell carcinoma |
| `akiec` | Actinic keratosis / intraepidermal carcinoma |
| `bkl` | Benign keratosis-like lesion |

Splits are grouped by patient, so photos of the same patient never appear in both training and test, the checkpoint is selected on the validation set, and the test set is used once for the final report.

## Results

Held-out test set: **421 PAD-UFES-20 smartphone photos** the model never saw during training. Source: `artifacts/padufes20-from-ham10000-v1/evaluation.json`. Balanced accuracy is the mean recall across the five classes.

| Model | Balanced accuracy | Macro F1 | Melanoma recall | Accuracy |
|---|---|---|---|---|
| Majority-class baseline (always predicts BCC) | 20.0% | 0.115 | 0% | 40.1% |
| **padufes20-from-ham10000-v1** | **66.4%** | **0.665** | **30% (3 of 10)** | 75.5% |

Plain accuracy is misleading here: the baseline reaches 40.1% without learning anything because basal cell carcinoma is the most common class. We therefore report balanced accuracy and macro F1.

Recall by class: melanoma 30.0% (10 test images), nevus 71.4% (49), basal cell carcinoma 75.7% (169), actinic keratosis / intraepidermal carcinoma 80.1% (146), benign keratosis-like 74.5% (47). The most common error is confusing basal cell carcinoma with actinic keratosis. The confusion matrix is shown on the website's Model Performance section.

**Main weakness:** the model found only 3 of the 10 melanomas in the test set. Ten images is too few to measure melanoma performance reliably, and it is the main reason SkinSight never presents a result as reassurance.

### Safeguards

- **Uncertainty cutoff (0.85):** if the top score is below 0.85, the app shows "No reliable classification" instead of a result. The cutoff was chosen on all 422 validation photos as the lowest cutoff at which the model is right on at least 85% of the photos it answers; the test set was not used to choose it. Reported once on the test set: the app answers 54.4% of photos and is right on 87.3% of those (balanced accuracy 79.4%), and 3 of 10 test melanomas were answered with a wrong type. Details: [docs/uncertainty-cutoff.md](docs/uncertainty-cutoff.md).
- **Skin check:** before uploading, the browser checks that enough of the image is skin-colored, so unrelated photos aren't scored as a lesion. It is a simple color rule, so users can choose to continue if it wrongly rejects a real skin photo.

### Other models we trained

All are in `artifacts/`, with training notebooks in `ml/notebooks/` and a comparison in `ml/notebooks/compare_models.ipynb`.

| Artifact | What it is |
|---|---|
| `ham10000-b0-v1` | EfficientNet-B0 trained on HAM10000 (7 classes) |
| `ham10000-shared5-b0-v1` | HAM10000 restricted to the 5 shared classes |
| `bcn20000-b0-v1` | Trained on BCN20000 dermatoscope images |
| `padufes20-b0-v1` | Trained on PAD-UFES-20 phone photos only |
| `padufes20-from-bcn20000-v1`, `-frozen8-v1` | BCN20000 model fine-tuned on PAD-UFES-20 |
| `padufes20-from-ham10000-v1` | **Deployed:** HAM10000 model fine-tuned on PAD-UFES-20 |

## Local setup

Use Node.js 24 and Python 3.12. Open two terminals at the repository root.

In the first terminal, create a Python environment and start the API with the trained model.

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
SKINSIGHT_MODE=model SKINSIGHT_MODEL_DIR=artifacts/padufes20-from-ham10000-v1 SKINSIGHT_ALLOW_UPLOADS=true python -m uvicorn backend.app.main:app --port 8000 --no-access-log
```

To try the interface without PyTorch, install `backend/requirements-api.txt` instead and start with `SKINSIGHT_MODE=mock`. The interface labels mock results as simulated.

In the second terminal, install dependencies and start the frontend.

```bash
npm ci
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000 NEXT_PUBLIC_ALLOW_UPLOADS=true npm run dev
```

Open [localhost:3000](http://localhost:3000), select **Analyze a Photo**, and choose a non-sensitive JPEG, PNG, or WebP, or pick a research sample. Uploads are off unless both `SKINSIGHT_ALLOW_UPLOADS` and `NEXT_PUBLIC_ALLOW_UPLOADS` are `true`. Research samples appear once an approved manifest is configured on the backend.

## Train and serve

Follow the [step-by-step Colab training guide](docs/training.md) for dataset access, setup, and bundle export.

1. Download HAM10000 from [Harvard Dataverse](https://doi.org/10.7910/DVN/DBW86T) and PAD-UFES-20 from [Mendeley Data](https://doi.org/10.17632/zr7vgbcyr2.1) (accept each dataset's terms first). Open the notebooks in `ml/notebooks/` in Colab, make the development checkout and data available, then select a GPU runtime.
2. Run the notebooks to freeze grouped splits, select a checkpoint on the validation set, and produce the held-out evaluation report. Confirm the reported GPU and compatible Torch and Torchvision builds. Save versioned artifacts outside the temporary notebook runtime.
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

See the [demo runbook](docs/demo.md), [API contract](docs/api.md), and [model card](docs/model-card.md). SkinSight is for educational research only. Model scores must never guide diagnosis, triage, or treatment.

- It only knows five lesion types; any other condition is still scored as one of them.
- Melanoma recall on the test set was 30% (3 of 10), measured on very few images.
- Its smartphone training data comes from one program in Brazil, so it may work less well on other cameras, lighting, or skin tones.
- The model's confidence is not well calibrated: below about 70% confidence, its answers are right only about three times in four on validation. The uncertainty cutoff reduces unreliable answers but cannot catch every unusual image.

## Dataset citations

Tschandl P, Rosendahl C, Kittler H. The HAM10000 dataset, a large collection of multi-source dermatoscopic images of common pigmented skin lesions. *Sci Data* 5, 180161 (2018). [doi:10.1038/sdata.2018.161](https://doi.org/10.1038/sdata.2018.161). Data: Harvard Dataverse,