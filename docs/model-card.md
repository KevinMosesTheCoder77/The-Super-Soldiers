# SkinSight model card

## Intended use

SkinSight is an educational research prototype. It helps people who are unsure about a spot on their skin learn which of five common lesion types a phone photo looks most like, so they can learn the warning signs and prepare questions for a doctor. Model scores are rankings across the supported categories, not probabilities of disease. Never use them to decide whether to seek care.

**Not intended for:** diagnosis, triage, treatment decisions, screening, or any clinical use. SkinSight is not a medical device and has not been clinically validated.

## Model

| | |
|---|---|
| Version | `padufes20-from-ham10000-v1` |
| Architecture | EfficientNet-B0 |
| Training path | ImageNet weights → trained on HAM10000 (5 shared classes, `ham10000-shared5-b0-v1`) → fine-tuned on PAD-UFES-20 smartphone photos |
| Classes | melanoma (`mel`), nevus (`nv`), basal cell carcinoma (`bcc`), actinic keratosis / intraepidermal carcinoma (`akiec`), benign keratosis-like (`bkl`) |
| Checkpoint selection | best validation macro F1 (0.728) |
| Seeds | training 42, split 42 |

## Data

- **HAM10000** (Tschandl et al., 2018): dermatoscope images from Austria and Australia. The pretraining stage used the 9,758 images in the five classes shared with PAD-UFES-20 (`artifacts/ham10000-shared5-b0-v1/split.csv`).
- **PAD-UFES-20** (Pacheco et al., 2020): smartphone photos from a dermatology assistance program in Brazil. Fine-tuning used the 2,106 photos in the five shared classes: 1,263 train, 422 validation, 421 test.

Splits are grouped by patient, so all photos of one patient are in a single split. Squamous cell carcinoma, dermatofibroma, and vascular lesions are not covered.

## Model bundle

Each version contains `weights.pt` (EfficientNet-B0 state dictionary), `classes.json` (ordered class names; the backend maps long names to short codes), `preprocessing.json` (resize 256, center crop 224, bicubic interpolation, ImageNet mean and standard deviation), and `manifest.json` (version, architecture, and SHA-256 hashes of the other files). The evaluation report and split manifest travel with the bundle.

## Evaluation

Held-out PAD-UFES-20 test set: 421 smartphone photos from patients not seen in training. Source: `artifacts/padufes20-from-ham10000-v1/evaluation.json`.

| Model | Balanced accuracy | Macro F1 | Accuracy |
|---|---|---|---|
| Training-majority baseline (always BCC) | 20.0% | 0.115 | 40.1% |
| **padufes20-from-ham10000-v1** | **66.4%** | **0.665** | 75.5% |

| Class | Precision | Recall | F1 | Support |
|---|---|---|---|---|
| Melanoma | 0.375 | 0.300 | 0.333 | 10 |
| Nevus | 0.745 | 0.714 | 0.729 | 49 |
| Basal cell carcinoma | 0.815 | 0.757 | 0.785 | 169 |
| Actinic keratosis / IEC | 0.745 | 0.801 | 0.772 | 146 |
| Benign keratosis-like | 0.673 | 0.745 | 0.707 | 47 |

Confusion matrix (rows = true class, columns = predicted; order mel, nv, bcc, akiec, bkl):

```
mel    [  3   1   2   2   2 ]
nv     [  1  35   5   3   5 ]
bcc    [  1   7 128  30   3 ]
akiec  [  1   0  21 117   7 ]
bkl    [  2   4   1   5  35 ]
```

The most common error is confusing basal cell carcinoma with actinic keratosis.

## Uncertainty cutoff

The app shows "No reliable classification" when the top score is below **0.85**. The cutoff was chosen on all 422 validation photos as the lowest value at which the model is right on at least 85% of the photos it answers. Reported once on the test set: the app answers 54.4% of photos and is right on 87.3% of those (balanced accuracy 79.4%). Details: [uncertainty-cutoff.md](uncertainty-cutoff.md).

## Limitations and bias

- **Melanoma:** recall was 30% (3 of 10 test images). Ten images is too few to measure reliably; a low melanoma score must never be read as reassurance.
- **Coverage:** only five classes. Any other condition, including squamous cell carcinoma, is still scored as one of the five.
- **Population and devices:** the smartphone data comes from one program in Brazil. Performance on other cameras, lighting conditions, body sites, and skin tones is unverified.
- **Calibration:** scores are overconfident; below about 70% confidence, validation accuracy stays around 75 to 80%. The cutoff reduces unreliable answers but cannot reliably detect images unlike the training data.
- **Skin check:** the frontend's skin-color check is a simple rule and can be fooled by skin-colored objects or unusual lighting.

## References

- Tschandl P, Rosendahl C, Kittler H. The HAM10000 dataset. *Sci Data* 5, 180161 (2018). [doi:10.1038/sdata.2018.161](https://doi.org/10.1038/sdata.2018.161)
- Pacheco AGC, et al. PAD-UFES-20. *Data Brief* 32, 106221 (2020). [doi:10.1016/j.dib.2020.106221](https://doi.org/10.1016/j.dib.2020.106221)