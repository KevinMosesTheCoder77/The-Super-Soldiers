// Real results, copied from artifacts/padufes20-from-ham10000-v1/evaluation.json.
// Test set: PAD-UFES-20 smartphone photos the model never saw during training.
// Balanced accuracy = average recall across the 5 classes.
// If you retrain, update these numbers from the new evaluation.json. Never type in estimates.

export const MODEL_VERSION = "padufes20-from-ham10000-v1";
export const TEST_IMAGES = 421;

// Same order as the confusion matrix rows and columns.
export const CLASS_ORDER = ["mel", "nv", "bcc", "akiec", "bkl"];
export const SHORT_NAMES = { mel: "Melanoma", nv: "Mole", bcc: "BCC", akiec: "AK / IEC", bkl: "Benign keratosis" };

export const SUPPORT = { mel: 10, nv: 49, bcc: 169, akiec: 146, bkl: 47 };

export const MODEL = {
  balancedAccuracy: 0.663547,
  macroF1: 0.665425,
  accuracy: 0.755344,
  recall: { mel: 0.3, nv: 0.714286, bcc: 0.757396, akiec: 0.80137, bkl: 0.744681 },
  // Rows = true class, columns = predicted class, in CLASS_ORDER.
  confusion: [
    [3, 1, 2, 2, 2],
    [1, 35, 5, 3, 5],
    [1, 7, 128, 30, 3],
    [1, 0, 21, 117, 7],
    [2, 4, 1, 5, 35],
  ],
};

// Majority-class baseline: always predicts basal cell carcinoma, the most common class in the test set.
export const BASELINE = {
  balancedAccuracy: 0.2,
  macroF1: 0.114576,
  accuracy: 0.401425,
  recall: { mel: 0, nv: 0, bcc: 1, akiec: 0, bkl: 0 },
};

export const pct = (x) => `${(x * 100).toFixed(1)}%`;
