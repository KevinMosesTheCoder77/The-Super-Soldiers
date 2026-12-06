import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from ml.labels import CLASSES, normalize_label
from ml.split import make_split, normalize_rows, read_metadata, validate_split


class SplitTests(unittest.TestCase):
    def test_reproducible_and_grouped(self):
        source_labels = {
            "melanoma": "mel",
            "nevus": "nv",
            "basal_cell_carcinoma": "bcc",
            "actinic_keratosis_intraepidermal_carcinoma": "akiec",
            "benign_keratosis_like": "bkl",
        }
        rows = [
            {
                "lesion_id": f"{label}-{lesion}",
                "image_id": f"{label}-{lesion}-{view}",
                "dx": source_labels[label],
            }
            for label in CLASSES for lesion in range(20) for view in range(2)
        ]
        result = make_split(rows, 42, "ham10000")
        self.assertEqual(result, make_split(list(reversed(rows)), 42, "ham10000"))
        self.assertEqual(len(result), len(rows))
        validate_split(result)
        changed, *remaining = result
        new_split = "train" if changed["split"] != "train" else "test"
        with self.assertRaisesRegex(ValueError, "leakage"):
            validate_split([{**changed, "split": new_split}, *remaining])

    def test_reject_duplicate_images(self):
        row = {"lesion_id": "a", "image_id": "a", "dx": "nv"}
        with self.assertRaisesRegex(ValueError, "duplicate"):
            make_split([row, row], 42)

    def test_maps_all_three_dataset_schemas_to_shared_classes(self):
        cases = [
            ("ham10000", "mel", "melanoma"),
            ("ham10000", "nv", "nevus"),
            ("bcn20000", "Basal cell carcinoma", "basal_cell_carcinoma"),
            ("bcn20000", "Solar or actinic keratosis", "actinic_keratosis_intraepidermal_carcinoma"),
            ("bcn20000", "Solar lentigo", "benign_keratosis_like"),
            ("pad-ufes-20", "ACK", "actinic_keratosis_intraepidermal_carcinoma"),
            ("pad-ufes-20", "SEK", "benign_keratosis_like"),
        ]
        for dataset, source_label, expected in cases:
            with self.subTest(dataset=dataset, source_label=source_label):
                self.assertEqual(normalize_label(dataset, source_label), expected)

    def test_creates_valid_shared_class_splits_for_all_datasets(self):
        labels_by_dataset = {
            "ham10000": {
                "melanoma": "mel",
                "nevus": "nv",
                "basal_cell_carcinoma": "bcc",
                "actinic_keratosis_intraepidermal_carcinoma": "akiec",
                "benign_keratosis_like": "bkl",
            },
            "bcn20000": {
                "melanoma": "Melanoma, NOS",
                "nevus": "Nevus",
                "basal_cell_carcinoma": "Basal cell carcinoma",
                "actinic_keratosis_intraepidermal_carcinoma": "Solar or actinic keratosis",
                "benign_keratosis_like": "Seborrheic keratosis",
            },
            "pad-ufes-20": {
                "melanoma": "MEL",
                "nevus": "NEV",
                "basal_cell_carcinoma": "BCC",
                "actinic_keratosis_intraepidermal_carcinoma": "ACK",
                "benign_keratosis_like": "SEK",
            },
        }
        for dataset, source_labels in labels_by_dataset.items():
            with self.subTest(dataset=dataset):
                rows = [
                    {
                        "group_id": f"{label}-{lesion}",
                        "image_id": f"{label}-{lesion}",
                        "dx": source_label,
                    }
                    for label, source_label in source_labels.items()
                    for lesion in range(10)
                ]
                result = make_split(rows, 42, dataset)
                validate_split(result)
                self.assertEqual({row["dx"] for row in result}, set(CLASSES))

    def test_patient_groups_can_contain_multiple_classes_without_leakage(self):
        source_labels = {
            "melanoma": "MEL",
            "nevus": "NEV",
            "basal_cell_carcinoma": "BCC",
            "actinic_keratosis_intraepidermal_carcinoma": "ACK",
            "benign_keratosis_like": "SEK",
        }
        rows = []
        for label, source_label in source_labels.items():
            for index in range(10):
                group_id = "shared-patient" if index == 0 and label in {"melanoma", "nevus"} else f"{label}-{index}"
                rows.append({"group_id": group_id, "image_id": f"{label}-{index}", "dx": source_label})
        result = make_split(rows, 42, "pad-ufes-20")
        validate_split(result)
        shared_splits = {row["split"] for row in result if row["group_id"] == "shared-patient"}
        self.assertEqual(len(shared_splits), 1)

    def test_excludes_known_out_of_scope_labels_and_reports_counts(self):
        rows = [
            {"lesion_id": "included", "image_id": "image-1", "dx": "MEL"},
            {"lesion_id": "excluded", "image_id": "image-2", "dx": "SCC"},
            {"lesion_id": "unlabelled", "image_id": "image-3", "dx": ""},
        ]
        normalized, excluded = normalize_rows(rows, "pad-ufes-20")
        self.assertEqual(normalized, [
            {"group_id": "included", "image_id": "image-1", "dx": "melanoma"}
        ])
        self.assertEqual(excluded, {"<missing>": 1, "SCC": 1})

    def test_rejects_unrecognized_source_labels(self):
        row = {"lesion_id": "a", "image_id": "a", "dx": "unknown"}
        with self.assertRaisesRegex(ValueError, "Unknown pad-ufes-20 class label"):
            normalize_rows([row], "pad-ufes-20")

    def test_reads_custom_columns_and_filters_image_type(self):
        with TemporaryDirectory() as directory:
            metadata = Path(directory) / "metadata.csv"
            metadata.write_text(
                "isic_id,diagnosis_3,lesion_id,image_type\n"
                "image-1,Melanoma NOS,lesion-1,dermoscopic\n"
                "image-2,Melanoma NOS,lesion-2,clinical\n",
                encoding="utf-8",
            )
            rows, filtered = read_metadata(
                metadata,
                image_column="isic_id",
                group_column="lesion_id",
                label_column="diagnosis_3",
                filter_column="image_type",
                filter_value="DERMOSCOPIC",
            )
        self.assertEqual(rows, [{
            "group_id": "lesion-1", "image_id": "image-1", "dx": "Melanoma NOS"
        }])
        self.assertEqual(filtered, 1)
