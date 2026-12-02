
"use client";

import { useState } from "react";

export default function AnalyzePage() {
  const [image, setImage] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  // Process an uploaded image
  function handleFile(file) {
    if (!file) return;

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
        alert("Please upload a JPG, PNG, or WEBP image.");
        return;
    }

    const maxSize = 10 * 1024 * 1024; // 10 MB

    if (file.size > maxSize) {
        alert("Your image must be smaller than 10 MB.");
        return;
    }

    const imageUrl = URL.createObjectURL(file);
    setImageFile(file);
    setImage(imageUrl);
    }

  // Handle selecting a file
  function handleImageUpload(event) {
    const file = event.target.files[0];
    handleFile(file);
  }

  // Handle dragging an image over the upload box
  function handleDragOver(event) {
    event.preventDefault();
    setIsDragging(true);
  }

  // Handle leaving the upload box
  function handleDragLeave(event) {
    event.preventDefault();
    setIsDragging(false);
  }

  // Handle dropping an image
  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);

    const file = event.dataTransfer.files[0];
    handleFile(file);
  }

  return (
    <main className="min-h-screen bg-[#FAF9FF] text-[#25213A]">

      {/* Navigation */}
      <nav className="flex items-center justify-between bg-white border-b border-purple-100 px-10 py-6">
        <a href="/" className="text-2xl font-bold">
          Skin<span className="text-purple-500">Sight</span>
        </a>

        <a href="/" className="text-sm font-medium hover:text-purple-600">
          ← Back to Home
        </a>
      </nav>

      {/* Upload section */}
      <section className="mx-auto max-w-3xl px-6 py-20 text-center">

        <div className="mb-4 inline-block rounded-full bg-purple-100 px-5 py-2 text-sm text-purple-700">
          AI-Powered Image Classification
        </div>

        <h1 className="text-4xl font-bold tracking-tight">
          Upload Your Image
        </h1>

        <p className="mt-4 text-gray-500">
          Select an image to explore our skin lesion classification model.
        </p>

        {/* Upload box */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`mt-12 rounded-3xl border-2 border-dashed p-12 transition ${
            isDragging
              ? "border-purple-600 bg-purple-100"
              : "border-purple-300 bg-white"
          }`}
        >

          {!image ? (
            <>
              <div className="text-5xl">📁</div>

              <h2 className="mt-6 text-xl font-semibold">
                {isDragging
                  ? "Drop your image here!"
                  : "Drag and drop your image here"}
              </h2>

              <p className="mt-3 text-sm text-gray-400">
                Or browse files from your computer
              </p>

              <label className="mt-8 inline-block cursor-pointer rounded-full bg-purple-600 px-8 py-4 font-semibold text-white hover:bg-purple-700 transition">
                Choose Image

                <input
                  type="file"
                  accept="image/png, image/jpeg, image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>

              <p className="mt-5 text-xs text-gray-400">
                PNG, JPG, or WEBP
              </p>
            </>
          ) : (
            <>
              <h2 className="mb-5 text-xl font-semibold">
                Image Preview
              </h2>

              <img
                src={image}
                alt="Uploaded image preview"
                className="mx-auto max-h-80 rounded-2xl object-contain"
              />

              <div className="mt-5">
                <p className="font-semibold text-gray-800">
                    {imageFile.name}
                </p>

                <p className="mt-1 text-sm text-gray-400">
                    {(imageFile.size / (1024 * 1024)).toFixed(2)} MB
                </p>

                <p className="mt-2 text-sm text-green-600">
                    ✓ Image uploaded successfully
                </p>
            </div>

              <button
                onClick={() => {
                    setImage(null);
                    setImageFile(null);
                }}
                className="mt-6 rounded-full border border-purple-200 px-6 py-3 text-purple-700 hover:bg-purple-50"
              >
                Remove Image
              </button>

              <button
                onClick={() => {
                    alert("Our machine learning model is not connected yet!");
                }}
                className="mt-4 block mx-auto rounded-full bg-purple-600 px-8 py-4 font-semibold text-white hover:bg-purple-700 transition"
               >
                Analyze Image →
              </button>
            </>
          )}

        </div>

        <p className="mt-8 text-sm text-gray-400">
          Educational research project only. Not a medical diagnostic tool.
        </p>

      </section>
    </main>
  );
}
