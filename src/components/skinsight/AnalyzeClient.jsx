"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChartIcon, ImageIcon, UploadIcon } from "./Icons";
import { LESION_BY_CODE } from "./lesions";
import { classifyImage, UNCERTAINTY_THRESHOLD } from "../../lib/classify";
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
// TODO: point these at real HAM10000 test images in your public folder, e.g. "/samples/sample-1.jpg".
const SAMPLES = [
    { id: "sample-1", label: "Sample 1" },
    { id: "sample-2", label: "Sample 2" },
    { id: "sample-3", label: "Sample 3" },
    { id: "sample-4", label: "Sample 4" },
];
// Used only by the "low-confidence example" button while results are simulated.
const LOW_CONFIDENCE_DEMO = {
    nv: 0.31, mel: 0.27, bkl: 0.22, bcc: 0.1, akiec: 0.06, df: 0.02, vasc: 0.02,
};
export default function AnalyzeClient() {
    const [selected, setSelected] = useState(null);
    const [acknowledged, setAcknowledged] = useState(false);
    const [phase, setPhase] = useState("idle");
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");
    const [dragging, setDragging] = useState(false);
    const [showLowDemo, setShowLowDemo] = useState(false);
    const fileInput = useRef(null);
    // Free the preview URL when the image changes or the page closes.
    useEffect(() => {
        return () => {
            if (selected?.kind === "file")
                URL.revokeObjectURL(selected.previewUrl);
        };
    }, [selected]);
    function clearResults() {
        setPhase("idle");
        setResult(null);
        setShowLowDemo(false);
    }
    function loadFile(file) {
        if (!file)
            return;
        if (!ACCEPTED_TYPES.includes(file.type)) {
            setError("Please choose a JPEG, PNG or WebP image.");
            return;
        }
        if (file.size > MAX_BYTES) {
            setError("That file is larger than 10 MB. Please choose a smaller image.");
            return;
        }
        setError("");
        setSelected({ kind: "file", file, previewUrl: URL.createObjectURL(file), name: file.name });
        clearResults();
    }
    function onPick(e) {
        loadFile(e.target.files?.[0]);
        e.target.value = ""; // lets you pick the same file again
    }
    function onDrop(e) {
        e.preventDefault();
        setDragging(false);
        loadFile(e.dataTransfer.files?.[0]);
    }
    function pickSample(sample) {
        setError("");
        setSelected({ kind: "sample", id: sample.id, name: `Research sample (${sample.label})`, image: sample.image });
        clearResults();
    }
    function removeImage() {
        setSelected(null);
        setError("");
        clearResults();
    }
    function reset() {
        removeImage();
        setAcknowledged(false);
    }
    async function run() {
        if (!selected || !acknowledged || phase === "loading")
            return;
        const input = selected.kind === "file" ? { kind: "file", file: selected.file } : { kind: "sample", id: selected.id };
        setPhase("loading");
        setError("");
        try {
            setResult(await classifyImage(input));
            setPhase("done");
        }
        catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
            setPhase("error");
        }
    }
    const scores = result ? (showLowDemo ? LOW_CONFIDENCE_DEMO : result.scores) : null;
    const ranked = scores
        ? Object.entries(scores).sort((a, b) => b[1] - a[1])
        : [];
    const [topCode, topScore] = ranked[0] ?? [null, 0];
    const confident = topCode !== null && topScore >= UNCERTAINTY_THRESHOLD;
    const top = topCode ? LESION_BY_CODE[topCode] : null;
    const ready = !!selected && acknowledged && phase !== "loading";
    return (<div className="ss-container ss-row" style={{ paddingBottom: 80, alignItems: "flex-start" }}>
      {/* Left panel: choose an image */}
      <section className="ss-card ss-col-wide ss-stack" style={{ gap: 20, borderRadius: 20 }} aria-labelledby="choose-heading">
        <h2 id="choose-heading" style={{ fontSize: 22 }}>1. Choose an image</h2>

        <input ref={fileInput} id="ss-file-input" type="file" accept={ACCEPTED_TYPES.join(",")} onChange={onPick} className="ss-visually-hidden" aria-label="Upload a photo"/>

        {!selected ? (<label htmlFor="ss-file-input" className={`ss-drop${dragging ? " is-dragging" : ""}`} onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop}>
            <UploadIcon size={40}/>
            <span style={{ fontSize: 17, fontWeight: 600 }}>Drag and drop a photo here</span>
            <span className="ss-small">or</span>
            <span className="ss-btn ss-btn-solid" style={{ fontSize: 15, padding: "12px 20px" }}>Browse files</span>
            <span className="ss-small" style={{ fontSize: 13 }}>JPEG, PNG or WebP · up to 10 MB</span>
          </label>) : (<div className="ss-stack">
            <div className="ss-preview">
              {selected.kind === "file" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={selected.previewUrl} alt="Your uploaded photo"/>) : selected.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={selected.image} alt={selected.name}/>) : (<div className="ss-stack ss-small" style={{ alignItems: "center", textAlign: "center", padding: 16 }}>
                  <ImageIcon size={32}/>
                  {selected.name}
                  <span style={{ fontSize: 12 }}>Placeholder: add the real HAM10000 image</span>
                </div>)}
            </div>
            <div className="ss-row" style={{ justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <span className="ss-small" style={{ overflowWrap: "anywhere" }}>{selected.name}</span>
              <div className="ss-row" style={{ gap: 8 }}>
                <button type="button" className="ss-btn ss-btn-outline" onClick={() => fileInput.current?.click()}>Replace</button>
                <button type="button" className="ss-btn ss-btn-outline" onClick={removeImage}>Remove</button>
              </div>
            </div>
          </div>)}

        {error && <div role="alert" className="ss-warn">{error}</div>}

        <div className="ss-stack" style={{ gap: 10 }}>
          <span style={{ fontSize: 14, fontWeight: 600 }}>Or try a research sample</span>
          <div className="ss-row" style={{ gap: 10 }}>
            {SAMPLES.map((sample) => (<button key={sample.id} type="button" className="ss-sample" onClick={() => pickSample(sample)}>
                <span className="ss-sample-thumb">
                  {sample.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={sample.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 8 }}/>) : (<ImageIcon size={20}/>)}
                </span>
                {sample.label}
              </button>))}
          </div>
          <span className="ss-small" style={{ fontSize: 12 }}>Samples from HAM10000 (Tschandl et al., 2018), CC BY-NC 4.0.</span>
        </div>

        <div className="ss-note" style={{ fontSize: 14 }}>
          Our model was trained on close-up dermatoscope images, not ordinary phone photos. Get close, use daylight, and
          use a clip-on magnifying lens if you have one.
        </div>

        <label className="ss-check">
          <input type="checkbox" checked={acknowledged} onChange={(e) => setAcknowledged(e.target.checked)}/>
          <span>
            I understand this is an educational research tool. It does not diagnose anything, and I should see a doctor
            about any spot I’m worried about.
          </span>
        </label>

        <button type="button" className="ss-btn ss-btn-primary" disabled={!ready} onClick={run} style={{ width: "100%" }}>
          {phase === "loading" ? "Analyzing…" : "Run Classification"}
        </button>
      </section>

      {/* Right panel: results */}
      <section className="ss-card ss-col-wide ss-stack" style={{ gap: 20, borderRadius: 20, minHeight: 560 }} aria-live="polite" aria-labelledby="results-heading">
        <div className="ss-row" style={{ justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <h2 id="results-heading" style={{ fontSize: 22 }}>2. Results</h2>
          {result?.simulated && <span className="ss-pill-warn">Simulated output · model not connected</span>}
        </div>

        {(phase === "idle" || phase === "error") && (<div className="ss-empty">
            <ChartIcon size={44} color="#6F8789"/>
            <span style={{ fontSize: 18, fontWeight: 600 }}>No results yet</span>
            <span className="ss-body" style={{ fontSize: 15, maxWidth: 320 }}>
              Choose a photo or a research sample, tick the box, then run the classification.
            </span>
          </div>)}

        {phase === "loading" && (<div className="ss-empty" style={{ border: 0 }}>
            <div className="ss-spinner" aria-hidden="true"/>
            <span style={{ fontSize: 17, fontWeight: 600 }}>Analyzing your image…</span>
            <span className="ss-small">Checking the image and running the model</span>
          </div>)}

        {phase === "done" && scores && (<div className="ss-stack" style={{ gap: 20 }}>
            {confident && top ? (<div className="ss-dark ss-stack" style={{ borderRadius: 16, padding: 22, gap: 6 }}>
                <span style={{ fontSize: 13, color: "#8FA6A4" }}>Highest model score</span>
                <span className="ss-logo-text" style={{ fontSize: 28, color: "#fff" }}>{top.name}</span>
                <span className="ss-small">This means the image looks most like this type to our model. It is not a diagnosis.</span>
              </div>) : (<div className="ss-warn ss-stack" style={{ padding: 22, gap: 6, borderRadius: 16 }}>
                <span className="ss-logo-text" style={{ fontSize: 24 }}>No reliable classification</span>
                <span style={{ fontSize: 15 }}>
                  The model’s top score is below the cutoff we chose on validation data, so it can’t tell these types
                  apart for this image. This can happen with blurry photos, unusual lighting, or spots unlike anything it
                  learned from.
                </span>
              </div>)}

            <div className="ss-stack" style={{ gap: 10 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Scores across all 7 types</span>
              {ranked.map(([code, score], i) => (<div key={code} className="ss-bar-row">
                  <span className="ss-bar-label">{LESION_BY_CODE[code].name}</span>
                  <div className="ss-bar-track">
                    <div className={`ss-bar-fill${i === 0 && confident ? " is-top" : ""}`} style={{ width: `${Math.max(score * 100, 1)}%` }}/>
                  </div>
                  <span className="ss-bar-value">{Math.round(score * 100)}%</span>
                </div>))}
              <span className="ss-small" style={{ fontSize: 12 }}>
                These are model scores, not medically validated confidence and not the chance that you have a condition.
              </span>
            </div>

            {confident && top && (<div className="ss-stack" style={{ border: "1px solid #DCE4E3", borderRadius: 14, padding: 18, gap: 8 }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>About {top.name}</span>
                <span className="ss-body" style={{ fontSize: 15 }}>{top.description}</span>
                <Link href="/#guide" style={{ fontSize: 14, fontWeight: 600 }}>Read more in the lesion guide →</Link>
              </div>)}

            <div className="ss-note">
              Whatever this shows, see a doctor about any spot that is new, changing, bleeding or worrying you. Not sure
              what to ask? <Link href="/#signs">See our question list</Link>.
            </div>

            <div className="ss-row" style={{ gap: 10 }}>
              <button type="button" className="ss-btn ss-btn-solid" onClick={reset}>Analyze another image</button>
              {result?.simulated && (<button type="button" className="ss-btn ss-btn-outline" onClick={() => setShowLowDemo((v) => !v)}>
                  {showLowDemo ? "Show a confident example" : "Show a low-confidence example"}
                </button>)}
            </div>
          </div>)}
      </section>
    </div>);
}
