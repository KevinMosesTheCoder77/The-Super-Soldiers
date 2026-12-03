import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#FAF9FF] text-[#25213A]">

      {/* Navigation bar */}
      <nav className="flex items-center justify-between flex-wrap gap-4 px-6 py-6 bg-white border-b border-purple-100">
        <h1 className="text-2xl font-bold tracking-tight">
          Skin<span className="text-purple-500">Sight</span>
        </h1>

        <div className="flex items-center gap-4 sm:gap-8 text-sm font-medium">
          <a href="#about" className="hover:text-purple-500">
            About
          </a>
          <a href="#how-it-works" className="hover:text-purple-500">
            How It Works
          </a>
          <Link
            href="/analyze"
            className="rounded-full bg-purple-600 px-6 py-3 text-white hover:bg-purple-700 transition"
          >
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero section */}
      <section className="mx-auto flex max-w-6xl flex-col items-center px-6 py-32 text-center">

        <div className="mb-6 rounded-full bg-purple-100 px-5 py-2 text-sm font-medium text-purple-700">
          AI-Powered Skin Lesion Image Classification
        </div>

        <h2 className="max-w-4xl text-5xl font-bold leading-tight tracking-tight md:text-6xl">
          A Smarter Way to{" "}
          <span className="text-purple-600">
            Explore Skin Health.
          </span>
        </h2>

        <p className="mt-8 max-w-2xl text-lg leading-8 text-gray-500">
          Explore how machine learning can analyze skin lesion images
          and classify visual patterns using artificial intelligence.
        </p>

        <div className="mt-10 flex flex-col gap-4 sm:flex-row">
          <Link
            href="/analyze"
            className="rounded-full bg-purple-600 px-8 py-4 font-semibold text-white shadow-lg shadow-purple-200 hover:bg-purple-700 transition"
          >
            Analyze an Image →
          </Link>

          <a
            href="#how-it-works"
            className="rounded-full border border-purple-200 bg-white px-8 py-4 font-semibold text-purple-700 hover:bg-purple-50 transition"
          >
            Learn More
          </a>
        </div>

        <p className="mt-8 text-sm text-gray-400">
          Educational research project · Not a medical diagnostic tool
        </p>

      </section>

      {/* About section */}
      <section id="about" className="bg-white px-6 py-24">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-3xl font-bold">
            Bringing Machine Learning to Skin Image Analysis
          </h2>

          <p className="mt-6 text-lg leading-8 text-gray-500">
            Our project explores the use of convolutional neural networks
            (CNNs) and machine learning to classify skin lesion images.
            By combining computer vision with accessible web technology,
            we aim to demonstrate how AI can support image-based research.
          </p>
        </div>
      </section>

      {/* How it works section */}
      <section id="how-it-works" className="px-6 py-24">
        <div className="mx-auto max-w-5xl text-center">
          <h2 className="text-3xl font-bold">
            How It Works
          </h2>

          <p className="mt-4 text-gray-500">
            Three simple steps to explore our image classification model.
          </p>

          <div className="mt-12 grid gap-8 md:grid-cols-3">

            <div className="rounded-2xl border border-purple-100 bg-white p-8 shadow-sm">
              <div className="text-3xl">📷</div>
              <h3 className="mt-5 text-xl font-semibold">1. Upload</h3>
              <p className="mt-3 text-gray-500">
                Select an image of a skin lesion to upload.
              </p>
            </div>

            <div className="rounded-2xl border border-purple-100 bg-white p-8 shadow-sm">
              <div className="text-3xl">🧠</div>
              <h3 className="mt-5 text-xl font-semibold">2. Analyze</h3>
              <p className="mt-3 text-gray-500">
                Our machine learning model processes the image.
              </p>
            </div>

            <div className="rounded-2xl border border-purple-100 bg-white p-8 shadow-sm">
              <div className="text-3xl">📊</div>
              <h3 className="mt-5 text-xl font-semibold">3. Results</h3>
              <p className="mt-3 text-gray-500">
                Explore the model’s predicted classification.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* Analysis entry point */}
      <section id="upload" className="bg-white px-6 py-24">
        <div className="mx-auto max-w-3xl rounded-3xl border border-purple-100 bg-purple-50 p-12 text-center">
          <h2 className="text-3xl font-bold">
            Ready to Get Started?
          </h2>

          <p className="mt-4 text-gray-500">
            Explore how SkinSight ranks the seven lesion categories it was designed to study.
          </p>

          <p className="mt-6 text-sm text-purple-600">
            <Link href="/analyze" className="inline-block rounded-full bg-purple-700 px-6 py-3 font-semibold text-white hover:bg-purple-800">Open the analysis workspace</Link>
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-purple-100 bg-white px-6 py-8 text-center text-sm text-gray-400">
        © 2026 SkinSight · Machine Learning Research Project
      </footer>

    </main>
  );
}
