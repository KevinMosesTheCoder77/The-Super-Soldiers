# SkinSight model card

## Intended use

SkinSight is an educational research prototype for exploring seven HAM10000 categories in dermoscopic images. Model scores are rankings across supported categories. Never use them to decide whether to seek care.

## Model bundle

Each version contains weights.pt (EfficientNet-B0 state dictionary), classes.json (ordered array of seven category IDs), preprocessing.json (resize, crop, interpolation, mean, and standard deviation), and manifest.json (version, architecture, and SHA-256 hashes for the weights, class map, preprocessing settings, and split manifest). The evaluation report and split manifest travel with the bundle.

## Dataset audit

The local audit matched 10,015 HAM10000 JPEGs to 7,470 lesions. The split groups images by lesion ID and uses seed 42. Training contains 7,027 images, validation 1,485, and test 1,503. Every split includes all seven categories. The audit found no identical JPEG bytes across splits and recorded two duplicate files within splits. It does not check near-duplicates or guarantee patient-level separation.

The smallest category in this copy contains 115 dermatofibroma images, while the largest contains 6,705 melanocytic nevus images. Accuracy can therefore look high even when rare categories are classified poorly.

## Training run

The local `ham10000-b0-dec05-local` run used ImageNet-pretrained EfficientNet-B0, batch size 8, and three epochs on Apple Metal. The first epoch trained the seven-class head with the feature layers frozen. The last two fine-tuned the full network. Training used class-weighted cross-entropy, AdamW, random flips, and seed 42. Validation macro F1 selected epoch 3 before held-out evaluation.

| Epoch | Train loss | Train accuracy | Train macro F1 | Validation loss | Validation accuracy | Validation macro F1 |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | 1.017 | 64.7% | 0.410 | 0.884 | 67.9% | 0.490 |
| 2 | 0.932 | 64.5% | 0.471 | 0.661 | 75.6% | 0.603 |
| 3 | 0.694 | 72.7% | 0.627 | 0.563 | 77.3% | 0.637 |

The loss columns use the same unweighted cross-entropy for comparison. The batch loss printed during optimization is class-weighted.

## Held-out HAM10000 evaluation

Both systems were scored on the same 1,503 images. The baseline always predicts `nv`, the most common class in training.

| System | Accuracy | Macro F1 | Weighted F1 |
|---|---:|---:|---:|
| EfficientNet-B0 | 79.71% | 0.683 | 0.802 |
| Training-majority baseline | 66.47% | 0.114 | 0.531 |

| Class | Precision | Recall | F1 | Test images |
|---|---:|---:|---:|---:|
| akiec | 0.472 | 0.680 | 0.557 | 50 |
| bcc | 0.724 | 0.778 | 0.750 | 81 |
| bkl | 0.607 | 0.698 | 0.649 | 159 |
| df | 0.415 | 1.000 | 0.586 | 17 |
| mel | 0.525 | 0.483 | 0.503 | 172 |
| nv | 0.927 | 0.870 | 0.898 | 999 |
| vasc | 0.840 | 0.840 | 0.840 | 25 |

Confusion matrix rows are dataset categories and columns are predicted categories.

| Dataset / predicted | akiec | bcc | bkl | df | mel | nv | vasc |
|---|---:|---:|---:|---:|---:|---:|---:|
| akiec | 34 | 4 | 5 | 2 | 5 | 0 | 0 |
| bcc | 8 | 63 | 5 | 1 | 2 | 2 | 0 |
| bkl | 12 | 5 | 111 | 5 | 9 | 17 | 0 |
| df | 0 | 0 | 0 | 17 | 0 | 0 | 0 |
| mel | 10 | 3 | 23 | 6 | 83 | 47 | 0 |
| nv | 8 | 12 | 38 | 10 | 58 | 869 | 4 |
| vasc | 0 | 0 | 1 | 0 | 1 | 2 | 21 |

The lowest class F1 was `mel`. Rare classes have small test counts, so a handful of examples can change their reported metrics substantially.

The ignored model directory contains the evaluation JSON, training history, learning curves, and a confusion matrix image. Keep model weights and raw data out of Git.

## Limitations

This is one lesion-grouped split of an imbalanced dermoscopy dataset. Clinical reliability, scores on ordinary phone photos, and performance across new populations and skin tones remain unverified. The model assigns scores across its seven categories even for unsupported inputs. Use results for education only.

[HAM10000 data descriptor](https://www.nature.com/articles/sdata2018161)
