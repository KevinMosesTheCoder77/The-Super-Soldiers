# SkinSight prediction API

The browser calls FastAPI directly. Set `NEXT_PUBLIC_API_BASE_URL` for the frontend and configure the backend to allow the frontend origin. Uploads are off by default: enable them with `SKINSIGHT_ALLOW_UPLOADS=true` on the backend and `NEXT_PUBLIC_ALLOW_UPLOADS=true` on the frontend. Without uploads, the demo uses approved samples only.

| Method and path | Behavior |
| --- | --- |
| GET /api/v1/health | Returns mode and model version. Returns 503 when real inference is unavailable. |
| GET /api/v1/samples | Returns a samples array with id, name, thumbnail_url, attribution, and dataset_label. Thumbnail URLs may be relative to the API origin. |
| POST /api/v1/predict/sample | Accepts JSON with `sample_id`. The server resolves it from the approved manifest. |
| POST /api/v1/predict | Accepts exactly one multipart file field named `image`. JPEG, PNG, and WebP up to 10 MiB and 25 million decoded pixels. Browser filename extensions are matched case-insensitively; the API validates the image contents. Disabled by default. |

## Predictions

Successful predictions contain `mode`, `model_version`, `predicted_category`, and `scores`. `scores` has one object per category the loaded model supports, each with `category` and `score` fields, sorted by descending score. Real scores come from a softmax over the model's outputs, so they sum to 1. They are model outputs, not calibrated probabilities of disease.

Example response from the deployed model:

```json
{
  "mode": "model",
  "model_version": "padufes20-from-ham10000-v1",
  "predicted_category": "bcc",
  "scores": [
    { "category": "bcc", "score": 0.727 },
    { "category": "nv", "score": 0.265 },
    { "category": "bkl", "score": 0.004 },
    { "category": "akiec", "score": 0.003 },
    { "category": "mel", "score": 0.001 }
  ]
}
```

Development mock responses use mode `mock` and a null model version, and return a uniform score for all seven codes. The interface labels mock results as simulated. Real mode never falls back to a mock.

## Categories

The API always returns short category codes:

| Code | Category | Long name accepted in `classes.json` |
| --- | --- | --- |
| `mel` | Melanoma | `melanoma` |
| `nv` | Melanocytic nevus | `nevus` |
| `bcc` | Basal cell carcinoma | `basal_cell_carcinoma` |
| `akiec` | Actinic keratosis / intraepidermal carcinoma | `actinic_keratosis_intraepidermal_carcinoma` |
| `bkl` | Benign keratosis-like lesion | `benign_keratosis_like` |
| `df` | Dermatofibroma | `dermatofibroma` |
| `vasc` | Vascular lesion | `vascular_lesion` |

A model bundle may cover any subset of these (at least two). Its `classes.json` records the output order explicitly, using either codes or the long names above; the backend maps long names to codes. The deployed model, `padufes20-from-ham10000-v1`, covers five: `mel`, `nv`, `bcc`, `akiec`, `bkl`.

## Handled in the frontend, not the API

- **Skin check:** before uploading, the browser checks that enough of the image is skin-colored (`src/lib/skinCheck.js`). Images that fail are not sent unless the user chooses to continue.
- **Uncertainty cutoff:** if the top score is below `UNCERTAINTY_THRESHOLD` (`src/lib/classify.js`), the interface shows "No reliable classification" instead of a result. The API itself always returns all scores.

## Errors

Errors return `code` and `message`. Status codes include 400 for malformed requests, 403 for disabled uploads, 408 for request read timeouts, 404 for missing samples, 413 for size limits, 415 for unsupported formats, 422 for invalid images, 429 for throttling, 500 for unexpected failures, and 503 for unavailable inference.