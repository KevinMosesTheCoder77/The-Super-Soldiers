import assert from "node:assert/strict";
import test from "node:test";

import { getImageMediaType, normalizeImageFile } from "./imageTypes.mjs";

test("recognizes approved filename extensions without relying on MIME metadata", () => {
  assert.equal(getImageMediaType({ name: "photo.JPEG", type: "" }), "image/jpeg");
  assert.equal(getImageMediaType({ name: "photo.JPG", type: "application/octet-stream" }), "image/jpeg");
  assert.equal(getImageMediaType({ name: "photo.PNG", type: "" }), "image/png");
  assert.equal(getImageMediaType({ name: "photo.WEBP", type: "" }), "image/webp");
});

test("normalizes case-insensitive approved MIME types", () => {
  assert.equal(getImageMediaType({ name: "photo.unknown", type: "IMAGE/JPEG" }), "image/jpeg");
  assert.equal(getImageMediaType({ name: "photo.unknown", type: "Image/PNG; charset=binary" }), "image/png");
});

test("normalizes fallback file MIME type before upload", () => {
  const original = new File(["image bytes"], "photo.JPEG", { type: "" });
  const normalized = normalizeImageFile(original);

  assert.equal(normalized.name, "photo.JPEG");
  assert.equal(normalized.type, "image/jpeg");
});

test("rejects files that do not match an approved type", () => {
  assert.equal(getImageMediaType({ name: "photo.gif", type: "application/octet-stream" }), null);
});
