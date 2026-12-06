CLASSES = (
    "melanoma",
    "nevus",
    "basal_cell_carcinoma",
    "actinic_keratosis_intraepidermal_carcinoma",
    "benign_keratosis_like",
)

DATASET_LABEL_MAPS = {
    "ham10000": {
        "akiec": "actinic_keratosis_intraepidermal_carcinoma",
        "bcc": "basal_cell_carcinoma",
        "bkl": "benign_keratosis_like",
        "df": None,
        "mel": "melanoma",
        "nv": "nevus",
        "vasc": None,
    },
    "bcn20000": {
        "nevus": "nevus",
        "melanoma, nos": "melanoma",
        "squamous cell carcinoma, nos": None,
        "solar lentigo": "benign_keratosis_like",
        "basal cell carcinoma": "basal_cell_carcinoma",
        "melanoma metastasis": None,
        "seborrheic keratosis": "benign_keratosis_like",
        "solar or actinic keratosis": "actinic_keratosis_intraepidermal_carcinoma",
        "dermatofibroma": None,
        "scar": None,
    },
    "pad-ufes-20": {
        "nev": "nevus",
        "bcc": "basal_cell_carcinoma",
        "ack": "actinic_keratosis_intraepidermal_carcinoma",
        "sek": "benign_keratosis_like",
        "scc": None,
        "mel": "melanoma",
    },
}


def normalize_label(dataset, label):
    if dataset not in DATASET_LABEL_MAPS:
        raise ValueError(f"Unsupported dataset: {dataset}")
    if not isinstance(label, str) or not label.strip():
        raise ValueError("Metadata contains an empty class label")
    key = " ".join(label.split()).casefold()
    try:
        return DATASET_LABEL_MAPS[dataset][key]
    except KeyError:
        raise ValueError(f"Unknown {dataset} class label: {label}") from None
