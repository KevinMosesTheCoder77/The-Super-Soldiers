# Comparing SkinSight models

## Set aside a shared test set

1. Compare the two frozen model versions and record their bundle hashes, ordered class IDs, and preprocessing settings. Each model should use its own saved preprocessing.
2. Compare both models' training, validation, and tuning records against the proposed test set by lesion ID and image hash. All images of a lesion belong in one split. Screen for near-duplicates when possible. Use patient-level grouping where reliable patient IDs are available.
3. Use the existing held-out split only if neither team used any test lesion to train, tune, choose checkpoints, or make other modeling decisions. If that cannot be established, choose a new approved test set unseen by both models. After inspecting test results, use a fresh test set for any further model selection.
4. Run both models on exactly the same original images. Save image IDs, true category IDs, predicted category IDs, and seven scores to a restricted local location. Keep images and per-image outputs outside Git. Record runtime versions and any failures so a teammate can reproduce the comparison.

## Report results side by side

- Use macro F1 as the primary metric. It gives each category equal weight. Report accuracy, weighted F1, per-category precision and recall, and both confusion matrices in the same class order. Include the majority-class baseline and each category's image count.
- If computing confidence intervals, resample whole lesions and keep predictions paired across models. Small categories can have wide intervals. Discuss the actual errors and the uncertainty before selecting a model for the educational demo.
- Measure cold startup and warm prediction latency on the same CPU, software environment, and image batch size. Report the median and 95th percentile for warm predictions, bundle size, and peak memory if available.
- Check the category order, preprocessing, artifact integrity, and behavior on invalid inputs before running either model in the app. Describe dataset coverage and avoid clinical claims.

## Backend options

The current backend loads one EfficientNet-B0 bundle and uses its saved settings to preprocess images and order scores. The frontend consumes the seven category IDs and scores through the same endpoint in both model and mock mode.

- For another compatible EfficientNet-B0, set `SKINSIGHT_MODEL_DIR` to the verified bundle directory. A different architecture would need a backend loader for that architecture and tests that check its output against offline inference.
- To offer selectable models, add an allowlisted model registry and a model ID in the API request and response. Allocate memory deliberately and make the selected model visible in the UI.
- An ensemble would need aligned category IDs, a validation-tested rule for combining scores, and a measured improvement that justifies its extra latency and memory. Evaluate the final ensemble on an untouched test set.
