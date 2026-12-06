# Uncertainty cutoff

Model: `padufes20-from-ham10000-v1`. When the top score is below the cutoff, SkinSight shows "No reliable classification" instead of a result.

## How it was chosen

On the validation split (422 of 422 photos available), we picked the lowest cutoff at which the model is right on at least 85% of the photos it still answers. The test set was not used to choose it.

**Chosen cutoff: 0.85.** On validation it answers 53.6% of photos and is right on 87.2% of those.

## Validation trade-off

| Cutoff | Photos answered | Accuracy on answered | Balanced accuracy on answered | Melanomas answered wrongly |
|---|---|---|---|---|
| 0.30 | 100.0% | 74.9% | 71.5% | 5 of 11 |
| 0.35 | 100.0% | 74.9% | 71.5% | 5 of 11 |
| 0.40 | 99.3% | 75.2% | 71.6% | 5 of 11 |
| 0.45 | 97.9% | 75.3% | 71.6% | 5 of 11 |
| 0.50 | 94.8% | 75.8% | 70.9% | 4 of 11 |
| 0.55 | 87.9% | 77.6% | 74.1% | 3 of 11 |
| 0.60 | 81.8% | 78.6% | 73.7% | 3 of 11 |
| 0.65 | 76.8% | 79.0% | 73.8% | 3 of 11 |
| 0.70 | 72.3% | 80.7% | 70.3% | 3 of 11 |
| 0.75 | 65.9% | 82.4% | 71.5% | 3 of 11 |
| 0.80 | 60.0% | 85.0% | 74.6% | 2 of 11 |
| 0.85 | 53.6% | 87.2% | 75.8% | 2 of 11 |
| 0.90 | 42.4% | 88.8% | 80.0% | 1 of 11 |
| 0.95 | 29.6% | 94.4% | 95.4% | 0 of 11 |

## Test set (reported once, after choosing)

On 421 of 421 test photos, a 0.85 cutoff answers 54.4% of photos; on those it is right 87.3% of the time (balanced accuracy 79.4%). 3 of 10 test melanomas were answered with a wrong type.

## Limits

A confidence cutoff cannot reliably catch images unlike anything the model learned from; a model can be confidently wrong. It reduces unreliable answers but does not remove them.
