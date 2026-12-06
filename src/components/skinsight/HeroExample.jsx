"use client";

import { useState } from "react";
import example from "./heroExample.json";
import { NAMES } from "./lesions";

// heroExample.json is written by scripts/make_hero_example.py from a real test photo and the real model.
// Until that script has been run, this box shows a clearly labelled placeholder.

const PLACEHOLDER_ROWS = [
  { name: "Melanoma", width: 70, top: true },
  { name: "Melanocytic nevus", width: 22, top: false },
  { name: "Benign keratosis", width: 8, top: false },
];

export default function HeroExample() {
  const [showHeatmap, setShowHeatmap] = useState(true);
  const real = example.ready === true;
  const rows = real
    ? example.scores.slice(0, 3).map((s, i) => ({
        name: NAMES[s.category] || s.category,
        width: Math.max(s.score * 100, 1),
        top: i === 0,
        value: `${Math.round(s.score * 100)}%`,
      }))
    : PLACEHOLDER_ROWS.map((r) => ({ ...r, value: "Example" }));

  return (
    <div className="ss-hero-card">
      <div className="ss-row" style={{ justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <span className="ss-small" style={{ color: "#8FA6A4" }}>{real ? "Real result on a test photo" : "Example result"}</span>
        <div className="ss-toggle" role="group" aria-label="Image view">
          <button type="button" aria-pressed={!showHeatmap} onClick={() => setShowHeatmap(false)}>Original</button>
          <button type="button" aria-pressed={showHeatmap} onClick={() => setShowHeatmap(true)}>Where the AI looked</button>
        </div>
      </div>

      {real ? (
        <div className="ss-hero-image" style={{ background: "#0B1517" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={showHeatmap ? example.heatmap : example.original}
            alt={showHeatmap ? "Test photo with a heatmap of where the model looked" : "Test photo of a skin lesion"}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
          {(example.trueLabel || example.credit) && (
            <div className="ss-hero-caption">
              {example.trueLabel ? `True diagnosis: ${example.trueLabel}` : ""}
              {example.trueLabel && example.credit ? " · " : ""}
              {example.credit}
            </div>
          )}
        </div>
      ) : (
        <div className="ss-hero-image">
          <div className="ss-hero-lesion" />
          {showHeatmap && <div className="ss-hero-heat" />}
          <div className="ss-hero-caption">Placeholder: run scripts/make_hero_example.py</div>
        </div>
      )}

      <div className="ss-stack" style={{ gap: 10 }}>
        <span className="ss-small" style={{ color: "#8FA6A4" }}>Looks most similar to</span>
        {rows.map((row) => (
          <div className="ss-bar-row" key={row.name} style={{ fontSize: 15 }}>
            <span className="ss-bar-label" style={{ width: 150, color: "#E8F1F0" }}>{row.name}</span>
            <div className="ss-bar-track" style={{ height: 10 }}>
              <div className={`ss-bar-fill${row.top ? " is-top" : ""}`} style={{ width: `${row.width}%` }} />
            </div>
            <span className="ss-bar-value">{row.value}</span>
          </div>
        ))}
        <span style={{ fontSize: 13, color: "#8FA6A4" }}>Scores are model outputs, not the chance of having a disease.</span>
      </div>

      <div className="ss-warn-dark">
        Whatever the result, have a doctor check any spot that is new, changing, bleeding or worrying you.
      </div>
    </div>
  );
}
