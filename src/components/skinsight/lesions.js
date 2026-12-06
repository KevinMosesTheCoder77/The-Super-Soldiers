// The 5 lesion types SkinSight's model (padufes20-from-ham10000-v1) recognizes.
// Example images live in public/examples/. Credit their source on the page.
export const LESIONS = [
  {
    code: "mel",
    name: "Melanoma",
    image: "/examples/mel.jpg",
    description: "Skin cancer from pigment cells. The most dangerous of the five, so catching it early matters most.",
    details:
      "Often an irregular, multicolored dark spot, or a mole that is changing in size, shape or color. It can appear anywhere, including skin that rarely sees the sun. A doctor will usually examine it closely and may take a small sample (biopsy). Caught early, it is very treatable.",
  },
  {
    code: "bcc",
    name: "Basal cell carcinoma",
    image: "/examples/bcc.jpg",
    description: "The most common skin cancer. Grows slowly and rarely spreads.",
    details:
      "Often a shiny, pearly or pink bump, sometimes with tiny visible blood vessels, or a sore that keeps healing and coming back. It usually appears on sun-exposed skin like the face, neck and arms. A doctor may biopsy it, and it is usually treated by removing it.",
  },
  {
    code: "akiec",
    name: "Actinic keratosis / intraepidermal carcinoma",
    image: "/examples/akiec.jpg",
    description: "Rough patches from sun damage that can turn into cancer, plus early cancers that stay in the top skin layer.",
    details:
      "Usually a rough, dry or scaly patch on sun-exposed skin, often easier to feel than to see. Some are red and scaly patches that are an early skin cancer still in the top layer. Doctors can treat them, for example by freezing them or with prescription creams.",
  },
  {
    code: "nv",
    name: "Melanocytic nevus (mole)",
    image: "/examples/nv.jpg",
    description: "A common mole. Usually harmless.",
    details:
      "Usually a small, round or oval spot with an even color and a smooth edge. Most moles stay the same for years. A mole that looks different from your others, or that changes, is worth showing a doctor.",
  },
  {
    code: "bkl",
    name: "Benign keratosis-like lesion",
    image: "/examples/bkl.jpg",
    description: "Non-cancerous growths such as seborrheic keratoses and sun spots.",
    details:
      "Seborrheic keratoses often look waxy, rough or “stuck on,” and range from light brown to black. They become more common with age and are harmless, but because some can look like melanoma, a doctor should check new or changing dark spots.",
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
