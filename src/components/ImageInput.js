"use client";

import { useRef, useState } from "react";
import { ACCEPTED_IMAGE_FILE_TYPES, normalizeImageFile } from "../lib/imageTypes.mjs";

export default function ImageInput({ onSelect, onError }) {
  const [dragging, setDragging] = useState(false);
  const pending = useRef(0);

  async function select(file) {
    const attempt = ++pending.current;
    if (!file) return;
    const normalizedFile = normalizeImageFile(file);
    if (!normalizedFile) return onError("Choose a JPEG, PNG, or WebP image.");
    if (!normalizedFile.size || normalizedFile.size > 10 * 1024 * 1024) return onError("Choose a nonempty file up to 10 MiB.");
    const url = URL.createObjectURL(normalizedFile);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (attempt !== pending.current) return;
      if (image.naturalWidth * image.naturalHeight > 25_000_000) {
        onError("Choose an image with at most 25 million pixels.");
      } else {
        onSelect(normalizedFile);
      }
    } catch {
      if (attempt === pending.current) onError("This image could not be opened.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  return (
    <div
      onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        if (event.dataTransfer.files.length !== 1) {
          pending.current++;
          onError("Drop one image at a time.");
          return;
        }
        select(event.dataTransfer.files[0]);
      }}
      className={`rounded-3xl border-2 border-dashed p-6 text-center transition-colors sm:p-10 ${dragging ? "border-purple-700 bg-purple-100" : "border-purple-300 bg-white"}`}
    >
      <h2 className="text-xl font-semibold">{dragging ? "Drop your image here" : "Drag and drop an image"}</h2>
      <p id="file-limits" className="mb-5 mt-2 text-sm text-slate-600">JPEG, PNG, or WebP · Up to 10 MiB</p>
      <label className="inline-flex cursor-pointer rounded-full bg-purple-700 px-6 py-3 font-semibold text-white hover:bg-purple-800 focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-purple-700">
        Choose image
        <input className="sr-only" type="file" accept={ACCEPTED_IMAGE_FILE_TYPES.join(",")} aria-describedby="file-limits" onChange={(event) => {
          select(event.target.files[0]);
          event.target.value = "";
        }} />
      </label>
    </div>
  );
}
