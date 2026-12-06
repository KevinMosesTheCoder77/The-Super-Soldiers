// The 5 lesion types SkinSight's model (padufes20-from-ham10000-v1) recognizes.
// Example images live in public/examples/. Credit their source on the page.
export const LESIONS = [
  {
    code: "mel",
    name: "Melanoma",
    image: "/examples/mel.jpg",
    description: "Skin cancer from pigment cells. The most dangerous of the five, so catching it early matters most.",
  },
  {
    code: "bcc",
    name: "Basal cell carcinoma",
    image: "/examples/bcc.jpg",
    description: "The most common skin cancer. Grows slowly and rarely spreads.",
  },
  {
    code: "akiec",
    name: "Actinic keratosis / intraepidermal carcinoma",
    image: "/examples/akiec.jpg",
    description: "Rough patches from sun damage that can turn into cancer, plus early cancers that stay in the top skin layer.",
  },
  {
    code: "nv",
    name: "Melanocytic nevus (mole)",
    image: "/examples/nv.jpg",
    description: "A common mole. Usually harmless.",
  },
  {
    code: "bkl",
    name: "Benign keratosis-like lesion",
    image: "/examples/bkl.jpg",
    description: "Non-cancerous growths such as seborrheic keratoses and sun spots.",
  },
];

// Display names for every code the backend might return (the mock backend still returns all 7).
export const NAMES = {
  mel: "Melanoma",
  bcc: "Basal cell carcinoma",
  akiec: "Actinic keratosis / intraepidermal carcinoma",
  nv: "Melanocytic nevus (mole)",
  bkl: "Benign keratosis-like lesion",
  df: "Dermatofibroma",
  vasc: "Vascular lesion",
};

export const LESION_BY_CODE = Object.fromEntries(LESIONS.map((l) => [l.code, l]));
