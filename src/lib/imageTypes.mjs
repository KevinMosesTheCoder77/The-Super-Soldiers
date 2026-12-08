export const ACCEPTED_IMAGE_FILE_TYPES = [
  "image/jpeg", ".jpg", ".jpeg", ".JPG", ".JPEG",
  "image/png", ".png", ".PNG",
  "image/webp", ".webp", ".WEBP",
];

const MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const EXTENSION_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export function getImageMediaType(file) {
  const mimeType = typeof file?.type === "string"
    ? file.type.split(";", 1)[0].trim().toLowerCase()
    : "";
  if (MIME_TYPES.has(mimeType)) return mimeType;

  const filename = typeof file?.name === "string" ? file.name : "";
  const extension = filename.match(/\.[^.]+$/)?.[0].toLowerCase();
  return extension ? EXTENSION_TYPES[extension] || null : null;
}

export function normalizeImageFile(file) {
  const mimeType = getImageMediaType(file);
  if (!mimeType) return null;
  if (file.type === mimeType) return file;
  return new File([file], file.name, { type: mimeType, lastModified: file.lastModified });
}
