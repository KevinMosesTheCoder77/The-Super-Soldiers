// Ordered from most to fewest images.
export const LESIONS = [
    { code: "nv", name: "Melanocytic nevi", count: 6705, description: "Common moles. Usually harmless, and the most common type in the dataset." },
    { code: "mel", name: "Melanoma", count: 1113, description: "Skin cancer from pigment cells. The most dangerous of the seven, so catching it early matters most." },
    { code: "bkl", name: "Benign keratosis-like lesions", count: 1099, description: "Non-cancerous growths such as seborrheic keratoses and sun spots." },
    { code: "bcc", name: "Basal cell carcinoma", count: 514, description: "The most common skin cancer. Grows slowly and rarely spreads." },
    { code: "akiec", name: "Actinic keratoses", count: 327, description: "Rough patches from sun damage that can turn into cancer, plus early cancers that stay in the top skin layer." },
    { code: "vasc", name: "Vascular lesions", count: 142, description: "Spots made of blood vessels, such as cherry angiomas." },
    { code: "df", name: "Dermatofibroma", count: 115, description: "A firm, non-cancerous bump, often found on the legs." },
];
export const LESION_BY_CODE = Object.fromEntries(LESIONS.map((l) => [l.code, l]));
export const TOTAL_IMAGES = 10015;
