// A simple "does this look like a photo of skin?" check, run in the browser before an upload is sent.
//
// How it works: the image is shrunk to about 128 px, and each pixel's color is converted to YCbCr.
// A pixel counts as skin-colored if its color (Cb, Cr) falls in a range commonly used for skin detection
// (Chai & Ngan, 1999). Brightness (Y) is ignored, so light and dark skin tones are both counted.
//
// Limits: it is a color rule, not a learned model. Things with skin-like colors (wood, cardboard, some
// food) pass, and unusual lighting can make real skin fail. That's why the page lets people continue anyway.

/** Minimum share of skin-colored pixels to treat an image as a skin photo. TODO: tune on real photos of
 *  many skin tones (start with your PAD-UFES-20 validation images) and write down what you chose. */
export const SKIN_MIN_FRACTION = 0.3;

const CR_MIN = 133;
const CR_MAX = 173;
const CB_MIN = 77;
const CB_MAX = 127;

/** Returns the share (0 to 1) of skin-colored pixels in an image file, or null if it can't be measured. */
export async function skinFraction(file) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 128 / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close?.();
    const { data } = ctx.getImageData(0, 0, w, h);

    let skin = 0;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
      if (cr >= CR_MIN && cr <= CR_MAX && cb >= CB_MIN && cb <= CB_MAX) skin += 1;
    }
    return skin / (w * h);
  } catch {
    return null; // e.g. an old browser: skip the check rather than block the user
  }
}
