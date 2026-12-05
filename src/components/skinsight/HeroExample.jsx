"use client";
import { useState } from "react";
// Illustrative bars only. Replace the image with a real HAM10000 example when you have one.
const EXAMPLE_ROWS = [
    { name: "Melanoma", width: 70, top: true },
    { name: "Melanocytic nevus", width: 22, top: false },
    { name: "Benign keratosis", width: 8, top: false },
];
export default function HeroExample() {
    const [showHeatmap, setShowHeatmap] = useState(true);
    return (<div className="ss-hero-card">
      <div className="ss-row" style={{ justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <span className="ss-small" style={{ color: "#8FA6A4" }}>Example result</span>
        <div className="ss-toggle" role="group" aria-label="Image view">
          <button type="button" aria-pressed={!showHeatmap} onClick={() => setShowHeatmap(false)}>Original</button>
          <button type="button" aria-pressed={showHeatmap} onClick={() => setShowHeatmap(true)}>Where the AI looked</button>
        </div>
      </div>

      <div className="ss-hero-image">
        <div className="ss-hero-lesion"/>
        {showHeatmap && <div className="ss-hero-heat"/>}
        <div className="ss-hero-caption">Placeholder: replace with a real HAM10000 image</div>
      </div>

      <div className="ss-stack" style={{ gap: 10 }}>
        <span className="ss-small" style={{ color: "#8FA6A4" }}>Looks most similar to</span>
        {EXAMPLE_ROWS.map((row) => (<div className="ss-bar-row" key={row.name} style={{ fontSize: 15 }}>
            <span className="ss-bar-label" style={{ width: 150, color: "#E8F1F0" }}>{row.name}</span>
            <div className="ss-bar-track" style={{ height: 10 }}>
              <div className={`ss-bar-fill${row.top ? " is-top" : ""}`} style={{ width: `${row.width}%` }}/>
            </div>
            <span className="ss-bar-value">Example</span>
          </div>))}
        <span style={{ fontSize: 13, color: "#8FA6A4" }}>Scores are model outputs, not the chance of having a disease.</span>
      </div>

      <div className="ss-warn-dark">
        Whatever the result, have a doctor check any spot that is new, changing, bleeding or worrying you.
      </div>
    </div>);
}
