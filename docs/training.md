# Train SkinSight in Google Colab

## 1. Get the authorized dataset

1. Open the [original HAM10000 Harvard Dataverse record](https://doi.org/10.7910/DVN/DBW86T). Review the file terms and citation requirements with the team. The [ISIC challenge data page](https://challenge.isic-archive.com/data/) also documents the attribution and noncommercial terms for the HAM10000 challenge dataset.
2. Download the two image archives, `HAM10000_images_part_1.zip` and `HAM10000_images_part_2.zip`, and the original `HAM10000_metadata` table. If Dataverse offers multiple formats, choose CSV or tab-separated. The table must contain `lesion_id`, `image_id`, and `dx`. Keep the file as `HAM10000_metadata.csv` or `HAM10000_metadata.tab` with the correct extension.
3. Upload those three files to `MyDrive/SkinSight/HAM10000` in a team-approved Google Drive account. Keep the original images off GitHub and out of any publicly shared Drive folder. Publishing curated images is a separate permissions decision.

## 2. Open and configure Colab

1. Open [Google Colab](https://colab.research.google.com/) and upload `ml/notebooks/train_ham10000.ipynb`.
2. Place the SkinSight source at `/content/The-Super-Soldiers`. If the branch is available through your existing GitHub access, clone it in Colab using that approved access. To use a local snapshot, zip the project source without `.git`, `node_modules`, virtual environments, images, model weights, or secrets. Upload and unzip it in the Colab Files pane, then set the notebook's `repo` path and a unique `revision` snapshot ID.
3. Choose **Runtime → Change runtime type → GPU**. Run the setup cell and approve mounting your Drive. The notebook installs the pinned training dependencies. If Colab asks you to restart after installation, restart the runtime and run the setup and remaining cells again. Confirm the training cell reports CUDA. If it cannot find CUDA despite a GPU runtime, use the [PyTorch installation selector](https://pytorch.org/get-started/locally/) to obtain compatible CUDA builds of the pinned Torch and Torchvision versions.
4. Run the data cell. It extracts the JPEGs to temporary Colab storage. Original archives, split manifests, model bundles, and restart checkpoints stay in Drive. The [Colab FAQ](https://research.google.com/colaboratory/faq.html) explains GPU availability and runtime limits.

## 3. Train, evaluate, and download

1. Run the training cell with a fresh model version. The split script puts all images of a lesion together and verifies all seven categories in training, validation, and test. Training fits the classification layer first, then fine-tunes the network. It chooses the checkpoint by validation macro F1. To continue after a disconnect, reopen the same source snapshot, rerun setup and extraction, and set `resume = True` with the same version and split.
2. Freeze the model before running the evaluation cell. Inspect `evaluation.json` for accuracy, macro F1, per-class precision and recall, support, and the confusion matrix. Matrix rows represent actual labels and columns represent predictions, using the report's class order. The majority-class baseline uses only training labels to choose its predicted class.
3. Run the export cell. Download the resulting ZIP from `MyDrive/SkinSight/artifacts` and unpack it into the local repository's `artifacts/` folder. Keep the version folder and its files together. The ZIP includes the weights, preprocessing, class order, manifest, split, and evaluation report. It contains no images.
4. Point `SKINSIGHT_MODEL_DIR` at that version folder, set `SKINSIGHT_MODE=model`, and restart FastAPI. Check that `/api/v1/health` reports the expected version. Keep personal uploads disabled on the public demo and configure approved samples separately using the [demo runbook](demo.md).

## Follow the training run

The training cell prints the device, the current epoch and total epochs, and progress every 25 batches plus the first and last batch. An epoch is one pass through the training set. A batch is a small group of images processed together.

- **Weighted batch loss** is the error the optimizer uses to update the model. The training objective gives more weight to mistakes on rare categories.
- **Training and validation loss** at the end of each epoch use the same unweighted measurement so the values are comparable. Lower values indicate the model assigned more weight to the correct labels.
- **Accuracy** is the fraction of images assigned the correct category. **Macro F1** gives each category an equal say in the reported score, even when some categories have many fewer examples. The evaluation report also includes **weighted F1**, which weights each category by its test image count.
- The training numbers are collected while the model learns from each batch. Validation uses the model at the end of the epoch on separate, unaugmented images. Validation macro F1 determines which weights to export.

The notebook writes `training-history.json` beside the model, and the plot cell saves `training-curves.png`. For a local run, use `python -m ml.plot_history artifacts/<model-version>` to create the same chart. On a local run you can also add `-u` to the Python command and pipe output through `tee artifacts/training.log` to see it live and keep a copy. The training command accepts `--device cuda`, `--device mps` for Apple Metal, or `--device cpu`. Its default preference is CUDA, then MPS, then CPU. For local training, use a data folder whose files are stored on disk. If macOS keeps the dataset in iCloud Drive and the batch log pauses while it fetches JPEGs, mark only the dataset folder **Keep Downloaded** in Finder. [Apple guide to local iCloud files](https://support.apple.com/guide/mac-help/mchl1a02d711/mac).

On macOS, the first local attempt stopped when a JPEG in the synced workspace became unreadable. For the successful rerun, a separate image copy was prepared outside the synced workspace, missing JPEGs were recovered from the original archives, and the whole copy was audited again. Keep the same verified image directory for training and evaluation. Look for saved checkpoint messages in the live log before resuming an interrupted run.

After exporting a real bundle, run the opt-in integration test from the repository root. It compares the API against offline inference on one held-out image from each category, then checks that the score vectors vary across images.

```bash
SKINSIGHT_TEST_BUNDLE=artifacts/ham10000-b0-v1 \
SKINSIGHT_TEST_IMAGES=data/HAM10000 \
python -m pytest -q backend/tests/test_trained_bundle.py
```
