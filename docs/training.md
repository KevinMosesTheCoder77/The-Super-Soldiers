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

1. Run the training cell with a fresh model version. The split script maps source labels to five shared classes, keeps each lesion or patient group in one partition, and verifies that every shared class appears in training, validation, and test. It uses five stratified group folds: three for training, one for validation, and one for test. The shared class IDs are `melanoma`, `nevus`, `basal_cell_carcinoma`, `actinic_keratosis_intraepidermal_carcinoma`, and `benign_keratosis_like`. Training fits the classification layer first, then fine-tunes the network. It chooses the checkpoint by validation macro F1. To continue after a disconnect, reopen the same source snapshot, rerun setup and extraction, and set `resume = True` with the same version and split.
2. Freeze the model before running the evaluation cell. Inspect `evaluation.json` for accuracy, macro F1, per-class precision and recall, support, and the confusion matrix. Matrix rows represent actual labels and columns represent predictions, using the report's class order. The majority-class baseline uses only training labels to choose its predicted class.
3. Run the export cell. Download the resulting ZIP from `MyDrive/SkinSight/artifacts` and unpack it into the local repository's `artifacts/` folder. Keep the version folder and its files together. The ZIP includes the weights, preprocessing, class order, manifest, split, and evaluation report. It contains no images.

## Train BCN20000 and PAD-UFES-20 independently

The [BCN20000 notebook](../ml/notebooks/train_bcn20000.ipynb) expects `bcn20000_metadata.csv` at the dataset root and extracted image files under `images/`. It filters `image_type` to `dermoscopic`, groups by `lesion_id`, and uses `isic_id` and `diagnosis_3`.

The [PAD-UFES-20 notebook](../ml/notebooks/train_pad_ufes20.ipynb) expects `padufes20_metadata.csv` at the dataset root and images under `images/` (nested image-part folders are supported). It groups by `patient_id` to keep every patient's lesions in a single partition, and uses `img_id` and `diagnostic`.

## Fine-tune source models on PAD-UFES-20

After producing the five-class `ham10000-shared5-b0-v1`, `bcn20000-b0-v1`, and `padufes20-b0-v1` bundles, run [finetune_pad_from_ham10000.ipynb](../ml/notebooks/finetune_pad_from_ham10000.ipynb), [finetune_pad_from_bcn20000.ipynb](../ml/notebooks/finetune_pad_from_bcn20000.ipynb), and [finetune_pad_from_bcn20000_frozen8.ipynb](../ml/notebooks/finetune_pad_from_bcn20000_frozen8.ipynb). Each initializes from the corresponding source weights and trains independently on the PAD training partition, selects using PAD validation, and evaluates on the same patient-grouped PAD test split as the PAD baseline. The frozen-eight variant keeps the BCN feature extractor frozen for 8 of 10 epochs, then fine-tunes all layers for 2 epochs. The seven-class legacy HAM bundle is not compatible with this transfer workflow.

The transfer notebooks write to new versioned folders (`padufes20-from-ham10000-v1`, `padufes20-from-bcn20000-v1`, and `padufes20-from-bcn20000-frozen8-v1`). Training refuses to reuse an existing output version unless explicitly resuming its checkpoint, and each transfer manifest records the source version and weight checksum. The source HAM, BCN, and PAD bundles remain unchanged.

The split CLI also supports custom metadata headers through `--image-column`, `--group-column`, and `--label-column`. For example:

```bash
python -m ml.split metadata.csv split.csv --dataset pad-ufes-20 --image-column img_id --group-column patient_id --label-column diagnostic
```

For BCN20000, filtering is available with `--filter-column image_type --filter-value dermoscopic`. The split CLI uses five stratified group folds: three for training, one for validation, and one for test. Known out-of-scope labels are excluded and reported; unknown labels fail rather than being silently dropped. The mapping is maintained in `ml/labels.py`.

The harmonization is deliberately coarse: HAM10000 `bkl`, BCN20000 seborrheic keratosis/solar lentigo, and PAD-UFES-20 `SEK` share the `benign_keratosis_like` class. HAM10000 `akiec` includes intraepidermal carcinoma as well as actinic keratosis, so it shares a broader class with the actinic-keratosis labels in the other sources. HAM10000 `df`/`vasc`, BCN20000 SCC/melanoma metastasis/dermatofibroma/scar, and PAD-UFES-20 `SCC` are excluded from this five-class experiment.

These five-class training bundles are for the cross-dataset experiment. The current FastAPI service still requires the original seven HAM10000 classes, so it cannot load these bundles until the API and website class contracts are updated. Do not point the current service at a five-class bundle.

After the three independent training notebooks and all three transfer notebooks have generated their versioned bundles, open [compare_models.ipynb](../ml/notebooks/compare_models.ipynb) with the project's Python environment and run its code cell. The notebook evaluates all six models against each dataset's held-out test split, prints accuracy and macro-F1 matrices, and writes the detailed report to `artifacts/cross-dataset-evaluation.json` under the data root. Edit the bundle or image-root paths in the cell if your folders or model versions differ.
