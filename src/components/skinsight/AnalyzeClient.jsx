"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChartIcon, ImageIcon, UploadIcon } from "./Icons";
import { LESION_BY_CODE, NAMES } from "./lesions";
import { classifyImage, getSamples, UNCERTAINTY_THRESHOLD, UPLOADS_ENABLED } from "../../lib/classify";
import { ACCEPTED_IMAGE_FILE_TYPES, normalizeImageFile } from "../../lib/imageTypes.mjs";
import { SKIN_MIN_FRACTION, skinFraction } from "../../lib/skinCheck";

const ACCEPTED_TYPES = ACCEPTED_IMAGE_FILE_TYPES;
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB, same limit as the backend

export default function AnalyzeClient() {
  const [selected, setSelected] = useState(null);
  const [samples, setSamples] = useState([]);
  const [samplesStatus, setSamplesStatus] = useState("loading"); // loading | ready | error
  const [acknowledged, setAcknowledged] = useState(false);
  const [phase, setPhase] = useState("idle"); // idle | checking | notskin | loading | done | error
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef(null);

  // Load research samples from the backend once.
  useEffect(() => {
    let active = true;
    getSamples()
      .then((list) => {
        if (active) {
          setSamples(list);
          setSamplesStatus("ready");
        }
      })
      .catch(() => active && setSamplesStatus("error"));
    return () => {
      active = false;
    };
  }, []);

  // Free the preview URL when the image changes or the page closes.
  useEffect(() => {
    return () => {
      if (selected?.kind === "file") URL.revokeObjectURL(selected.previewUrl);
    };
  }, [selected]);

  function clearResults() {
    setPhase("idle");
    setResult(null);
  }

  function loadFile(file) {
    if (!file) return;
    const normalizedFile = normalizeImageFile(file);
    if (!normalizedFile) {
      setError("Please choose a JPEG, PNG or WebP image.");
      return;
    }
    if (normalizedFile.size > MAX_BYTES) {
      setError("That file is larger than 10 MB. Please choose a smaller image.");
      return;
    }
    setError("");
    setSelected({ kind: "file", file: normalizedFile, previewUrl: URL.createObjectURL(normalizedFile), name: normalizedFile.name });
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
    setSelected({ kind: "sample", id: sample.id, name: sample.name, image: sample.image, attribution: sample.attribution });
    clearResults();
  }

  function removeImage() {
    setSelected(null);
    setError("");
    clearResults();
  }

  // Clears the image and result, keeps the checkbox ticked, and opens the file picker if uploads are on.
  function analyzeAnother() {
    removeImage();
    if (UPLOADS_ENABLED) fileInput.current?.click();
  }

  async function run(skipSkinCheck = false) {
    if (!selected || !acknowledged || phase === "loading" || phase === "checking") return;
    // Uploads get a quick "is this skin?" check first. Research samples are already known to be skin photos.
    if (selected.kind === "file" && !skipSkinCheck) {
      setPhase("checking");
      setError("");
      const fraction = await skinFraction(selected.file);
      if (fraction !== null && fraction < SKIN_MIN_FRACTION) {
        setPhase("notskin");
        return;
      }
    }
    const input = selected.kind === "file" ? { kind: "file", file: selected.file } : { kind: "sample", id: selected.id };
    setPhase("loading");
    setError("");
    try {
      setResult(await classifyImage(input));
      setPhase("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setPhase("error");
    }
  }

  const ranked = result ? [...result.scores].sort((a, b) => b.score - a.score) : [];
  const top = ranked[0];
  const confident = !!top && top.score >= UNCERTAINTY_THRESHOLD;
  const topInfo = top ? LESION_BY_CODE[top.category] : null;
  const topName = top ? NAMES[top.category] || top.category : "";
  const ready = !!selected && acknowledged && phase !== "loading" && phase !== "checking";

  return (
    <div className="ss-container ss-row" style={{ paddingBottom: 80, alignItems: "flex-start" }}>
      {/* Left panel: choose an image */}
      <section className="ss-card ss-col-wide ss-stack" style={{ gap: 20, borderRadius: 20 }} aria-labelledby="choose-heading">
        <h2 id="choose-heading" style={{ fontSize: 22 }}>1. Choose an image</h2>

        {UPLOADS_ENABLED && (
          <input
            ref={fileInput}
            id="ss-file-input"
            type="file"
            accept={ACCEPTED_TYPES.join(",")}
            onChange={onPick}
            className="ss-visually-hidden"
            aria-label="Upload a photo"
          />
        )}

        {!selected && UPLOADS_ENABLED && (
          <label
            htmlFor="ss-file-input"
            className={`ss-drop${dragging ? " is-dragging" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            <UploadIcon size={40} />
            <span style={{ fontSize: 17, fontWeight: 600 }}>Drag and drop a photo here</span>
            <span className="ss-small">or</span>
            <span className="ss-btn ss-btn-solid" style={{ fontSize: 15, padding: "12px 20px" }}>Browse files</span>
            <span className="ss-small" style={{ fontSize: 13 }}>JPEG, PNG or WebP · up to 10 MB</span>
          </label>
        )}

        {!selected && !UPLOADS_ENABLED && (
          <div className="ss-note">Uploads are turned off in this demo. Choose one of the research samples below.</div>
        )}

        {selected && (
          <div className="ss-stack">
            <div className="ss-preview">
              {selected.kind === "file" || selected.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={selected.kind === "file" ? selected.previewUrl : selected.image} alt={selected.kind === "file" ? "Your uploaded photo" : selected.name} />
              ) : (
                <div className="ss-stack ss-small" style={{ alignItems: "center", textAlign: "center", padding: 16 }}>
                  <ImageIcon size={32} />
                  {selected.name}
                </div>
              )}
            </div>
            <div className="ss-row" style={{ justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <span className="ss-small" style={{ overflowWrap: "anywhere" }}>
                {selected.name}
                {selected.attribution ? ` · ${selected.attribution}` : ""}
              </span>
              {phase !== "done" && (
              <div className="ss-row" style={{ gap: 8 }}>
                {UPLOADS_ENABLED && (
                  <button type="button" className="ss-btn ss-btn-outline" onClick={() => fileInput.current?.click()}>Replace</button>
                )}
                <button type="button" className="ss-btn ss-btn-outline" onClick={removeImage}>Remove</button>
              </div>
              )}
            </div>
          </div>
        )}

        {error && <div role="alert" className="ss-warn">{error}</div>}

        {(samples.length > 0 || !UPLOADS_ENABLED) && (
        <div className="ss-stack" style={{ gap: 10 }}>
          <span style={{ fontSize: 14, fontWeight: 600 }}>{UPLOADS_ENABLED ? "Or try a research sample" : "Research samples"}</span>
          {samplesStatus === "loading" && <span className="ss-small">Loading samples…</span>}
          {samplesStatus === "error" && <span className="ss-small">Couldn’t load samples. Check that the backend is running.</span>}
          {samplesStatus === "ready" && samples.length === 0 && (
            <span className="ss-small">No research samples are set up on the server yet.</span>
          )}
          {samples.length > 0 && (
            <div className="ss-row" style={{ gap: 10 }}>
              {samples.map((sample) => (
                <button key={sample.id} type="button" className="ss-sample" onClick={() => pickSample(sample)}>
                  <span className="ss-sample-thumb">
                    {sample.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={sample.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 8 }} />
                    ) : (
                      <ImageIcon size={20} />
                    )}
                  </span>
                  {sample.name}
                </button>
              ))}
            </div>
          )}
        </div>
        )}

        <div className="ss-note" style={{ fontSize: 14 }}>
          Our model was trained on dermatoscope images and then fine-tuned on smartphone photos. For the best results, get
          close, use daylight, and hold the phone steady.
        </div>

        <label className="ss-check">
          <input type="checkbox" checked={acknowledged} onChange={(e) => setAcknowledged(e.target.checked)} />
          <span>
            I understand this is an educational research tool. It does not diagnose anything, and I should see a doctor
            about any spot I’m worried about.
          </span>
        </label>

        <button type="button" className="ss-btn ss-btn-primary" disabled={!ready} onClick={() => run()} style={{ width: "100%" }}>
          {phase === "loading" || phase === "checking" ? "Analyzing…" : "Run Classification"}
        </button>
      </section>

      {/* Right panel: results */}
      <section className="ss-card ss-col-wide ss-stack" style={{ gap: 20, borderRadius: 20, minHeight: 560 }} aria-live="polite" aria-labelledby="results-heading">
        <div className="ss-row" style={{ justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <h2 id="results-heading" style={{ fontSize: 22 }}>2. Results</h2>
          {result?.simulated && <span className="ss-pill-warn">Simulated output · backend in mock mode</span>}
          {result && !result.simulated && result.modelVersion && (
            <span className="ss-tag">Model: {result.modelVersion}</span>
          )}
        </div>

        {(phase === "idle" || phase === "error") && (
          <div className="ss-empty">
            <ChartIcon size={44} color="#6F8789" />
            <span style={{ fontSize: 18, fontWeight: 600 }}>No results yet</span>
            <span className="ss-body" style={{ fontSize: 15, maxWidth: 320 }}>
              Choose a photo or a research sample, tick the box, then run the classification.
            </span>
          </div>
        )}

        {phase === "notskin" && (
          <div className="ss-empty" style={{ alignItems: "stretch", textAlign: "left", gap: 14 }}>
            <span className="ss-logo-text" style={{ fontSize: 24 }}>This doesn’t look like a photo of skin</span>
            <span className="ss-body" style={{ fontSize: 15 }}>
              SkinSight only knows five types of skin lesions, so it would still pick one of them for any picture, even
              one with no skin in it. To avoid a misleading result, we didn’t analyze this image. Try a close, well-lit
              photo of the spot.
            </span>
            <span className="ss-small">
              Our check looks at colors, so unusual lighting can fool it. If this really is a photo of skin, you can
              analyze it anyway.
            </span>
            <div className="ss-row" style={{ gap: 10 }}>
              <button type="button" className="ss-btn ss-btn-solid" onClick={removeImage}>Choose another photo</button>
              <button type="button" className="ss-btn ss-btn-outline" onClick={() => run(true)}>It’s skin, analyze anyway</button>
            </div>
          </div>
        )}

        {(phase === "loading" || phase === "checking") && (
          <div className="ss-empty" style={{ border: 0 }}>
            <div className="ss-spinner" aria-hidden="true" />
            <span style={{ fontSize: 17, fontWeight: 600 }}>Analyzing your image…</span>
            <span className="ss-small">Checking the image and running the model</span>
          </div>
        )}

        {phase === "done" && top && (
          <div className="ss-stack" style={{ gap: 20 }}>
            {confident ? (
              <div className="ss-dark ss-stack" style={{ borderRadius: 16, padding: 22, gap: 6 }}>
                <span style={{ fontSize: 13, color: "#8FA6A4" }}>Highest model score</span>
                <span className="ss-logo-text" style={{ fontSize: 28, color: "#fff" }}>{topName}</span>
                <span className="ss-small">This means the image looks most like this type to our model. It is not a diagnosis.</span>
              </div>
            ) : (
              <div className="ss-warn ss-stack" style={{ padding: 22, gap: 6, borderRadius: 16 }}>
                <span className="ss-logo-text" style={{ fontSize: 24 }}>No reliable classification</span>
                <span style={{ fontSize: 15 }}>
                  The model’s top score is below our {Math.round(UNCERTAINTY_THRESHOLD * 100)}% cutoff, so it can’t tell
                  these types apart for this image. This can happen with blurry photos, unusual lighting, or spots unlike
                  anything it learned from.
                </span>
              </div>
            )}

            <div className="ss-stack" style={{ gap: 10 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Scores across all {ranked.length} types</span>
              {ranked.map((s, i) => (
                <div key={s.category} className="ss-bar-row">
                  <span className="ss-bar-label">{NAMES[s.category] || s.category}</span>
                  <div className="ss-bar-track">
                    <div className={`ss-bar-fill${i === 0 && confident ? " is-top" : ""}`} style={{ width: `${Math.max(s.score * 100, 1)}%` }} />
                  </div>
                  <span className="ss-bar-value">{Math.round(s.score * 100)}%</span>
                </div>
              ))}
              <span className="ss-small" style={{ fontSize: 12 }}>
                These are model scores, not medically validated confidence and not the chance that you have a condition.
              </span>
            </div>

            {confident && topInfo && (
              <div className="ss-stack" style={{ border: "1px solid #DCE4E3", borderRadius: 14, padding: 18, gap: 8 }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>About {topInfo.name.toLowerCase()}</span>
                <span className="ss-body" style={{ fontSize: 15 }}>{topInfo.description}</span>
                <span style={{ fontSize: 14, fontWeight: 600, paddingTop: 4 }}>What it often looks like</span>
                <span className="ss-body" style={{ fontSize: 15 }}>{topInfo.details}</span>
                <span className="ss-small" style={{ fontSize: 12 }}>General information, not advice about your photo.</span>
              </div>
            )}

            <div className="ss-note">
              Whatever this shows, see a doctor about any spot that is new, changing, bleeding or worrying you. Not sure
              what to ask? <Link href="/#signs">See our question list</Link>.
            </div>

            <div className="ss-row" style={{ gap: 10 }}>
              <button type="button" className="ss-btn ss-btn-solid" onClick={analyzeAnother}>Analyze another image</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
