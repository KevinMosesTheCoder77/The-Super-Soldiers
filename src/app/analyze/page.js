"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ImageInput from "@/components/ImageInput";
import PredictionResults from "@/components/PredictionResults";
import SamplePicker from "@/components/SamplePicker";
import { categories } from "@/lib/lesionCategories";
import { getSamples, predict, sampleThumbnail } from "@/lib/prediction";

const uploads = process.env.NEXT_PUBLIC_ALLOW_UPLOADS === "true";

export default function AnalyzePage() {
  const [selection, setSelection] = useState(null);
  const [samples, setSamples] = useState([]);
  const [sampleMessage, setSampleMessage] = useState("Loading dermoscopic samples…");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef(null);
  const preview = useRef(null);

  useEffect(() => {
    let mounted = true;
    getSamples().then(({ samples }) => {
      if (!mounted) return;
      setSamples(samples);
      setSampleMessage(samples.length ? "" : "No dermoscopic samples are configured.");
    }).catch((error) => {
      if (mounted) setSampleMessage(error.message);
    });
    return () => {
      mounted = false;
      request.current?.abort();
      if (preview.current) URL.revokeObjectURL(preview.current);
    };
  }, []);

  function choose(next) {
    request.current?.abort();
    request.current = null;
    if (preview.current) URL.revokeObjectURL(preview.current);
    preview.current = next?.file ? URL.createObjectURL(next.file) : null;
    setSelection(next ? { ...next, url: preview.current || sampleThumbnail(next.sample.thumbnail_url) } : null);
    setResult(null);
    setError("");
    setBusy(false);
  }

  async function analyze() {
    if (!selection || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const response = await predict(selection, controller.signal);
      if (request.current === controller) setResult(response);
    } catch (error) {
      if (request.current === controller) setError(error.message);
    } finally {
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }

  return (
    <main className="min-h-screen bg-[#FAF9FF] text-[#25213A]">
      <nav aria-label="Main" className="flex items-center justify-between border-b border-purple-100 bg-white px-6 py-5 sm:px-10">
        <Link href="/" className="text-2xl font-bold">Skin<span className="text-purple-600">Sight</span></Link>
        <Link href="/" className="text-sm font-medium hover:text-purple-700">← Back to Home</Link>
      </nav>
      <section className="border-b border-purple-100 bg-gradient-to-br from-white to-purple-100">
        <div className="mx-auto max-w-6xl px-6 py-12 sm:py-16">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Analyze an image</h1>
          <p className="mt-4 max-w-xl leading-7 text-slate-700">Explore how the model ranks seven categories of skin lesions using dermoscopic images.</p>
        </div>
      </section>
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 lg:grid-cols-2">
        <section className="space-y-6">
          {sampleMessage && <p role="status" className="text-sm text-slate-600">{sampleMessage}</p>}
          <SamplePicker samples={samples} active={selection?.sample?.id} onSelect={(sample) => choose({ sample })} />
          {uploads && <ImageInput onSelect={(file) => choose({ file })} onError={setError} />}
          {selection && (
            <div className="space-y-4 rounded-3xl border border-purple-100 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-semibold">Image preview</h2>
              {/* eslint-disable-next-line @next/next/no-img-element -- Local blob or API-served sample URL */}
              <img src={selection.url} alt="Selected image preview" className="max-h-80 w-full rounded-xl bg-purple-50 object-contain" />
              <p className="break-all text-sm font-medium">{selection.file?.name || selection.sample?.name}</p>
              {selection.sample?.attribution && <p className="text-xs text-slate-600">{selection.sample.attribution}</p>}
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={analyze} disabled={busy} className="rounded-full bg-purple-700 px-5 py-3 font-semibold text-white hover:bg-purple-800 disabled:opacity-70">Analyze image</button>
                <button type="button" onClick={() => choose(null)} className="rounded-full border border-purple-200 px-5 py-3 font-medium text-purple-800 hover:bg-purple-50">Remove image</button>
              </div>
            </div>
          )}
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-900">{error}</p>}
          <p className="text-sm leading-6 text-slate-600">For educational research only. Do not use SkinSight to diagnose or rule out a condition. Ask a qualified clinician about personal health concerns.</p>
        </section>
        <div className="space-y-5">
          <div role="status" aria-live="polite">
            {busy && <div className="flex items-center gap-3 rounded-3xl border border-purple-100 bg-white p-6"><span aria-hidden="true" className="size-5 rounded-full border-2 border-purple-200 border-t-purple-700 motion-safe:animate-spin" />Analyzing image…</div>}
          </div>
          {result && <PredictionResults result={result} sample={selection?.sample} />}
          <details className="rounded-3xl border border-purple-100 bg-white p-6">
            <summary className="cursor-pointer font-semibold">Explore the seven supported categories</summary>
            <dl className="mt-4 space-y-4 text-sm">
              {Object.entries(categories).map(([id, [name, description]]) => (
                <div key={id}><dt className="font-semibold">{name}</dt><dd className="mt-1 leading-6 text-slate-600">{description}</dd></div>
              ))}
            </dl>
          </details>
        </div>
      </div>
    </main>
  );
}
