from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Category = Literal["akiec", "bcc", "bkl", "df", "mel", "nv", "vasc"]
CLASSES = ("akiec", "bcc", "bkl", "df", "mel", "nv", "vasc")

# Long class names used by some model bundles (e.g. padufes20-from-ham10000-v1),
# mapped to the short codes the API returns.
CLASS_ALIASES = {
    "actinic_keratosis_intraepidermal_carcinoma": "akiec",
    "basal_cell_carcinoma": "bcc",
    "benign_keratosis_like": "bkl",
    "dermatofibroma": "df",
    "melanoma": "mel",
    "nevus": "nv",
    "vascular_lesion": "vasc",
}


class SampleRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    sample_id: str = Field(min_length=1, max_length=80)


class Score(BaseModel):
    category: Category
    score: float = Field(ge=0, le=1)


class Prediction(BaseModel):
    mode: Literal["model", "mock"]
    model_version: str | None
    predicted_category: Category
    scores: list[Score] = Field(min_length=2, max_length=7)


class Sample(BaseModel):
    id: str = Field(pattern=r"^[a-zA-Z0-9_-]{1,80}$")
    name: str
    filename: str
    attribution: str
    dataset_label: Category
