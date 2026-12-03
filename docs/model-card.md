# SkinSight model card

## Intended use

SkinSight is an educational research prototype for exploring seven HAM10000 categories in dermoscopic images. Model scores are rankings across supported categories. Never use them to decide whether to seek care.

## Model bundle

Each version contains weights.pt (EfficientNet-B0 state dictionary), classes.json (ordered array of seven category IDs), preprocessing.json (resize, crop, interpolation, mean, and standard deviation), and manifest.json (version, architecture, and SHA-256 hashes of the other three files). The evaluation report and split manifest travel with the bundle.

## Evaluation status

No trained checkpoint or measured results are available in this repository. Report held-out accuracy, macro F1, per-class precision and recall with support, and a confusion matrix for the selected model and the training-majority baseline.

HAM10000 contains repeated views of lesions and substantial class imbalance. Keep lesion IDs disjoint across training, validation, and test. Performance on phone photos, unsupported conditions, and underrepresented populations remains unverified.

[HAM10000 data descriptor](https://www.nature.com/articles/sdata2018161)
