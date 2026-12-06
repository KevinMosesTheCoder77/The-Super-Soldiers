import { BASELINE, CLASS_ORDER, MODEL, MODEL_VERSION, SHORT_NAMES, SUPPORT, TEST_IMAGES, pct } from "./results";

const METRICS = [
  { label: "Balanced accuracy", key: "balancedAccuracy", format: pct },
  { label: "Macro F1", key: "macroF1", format: (x) => x.toFixed(3), scale: 1 },
  { label: "Melanoma recall", get: (r) => r.recall.mel, format: pct },
];

function CompareBars() {
  return (
    <div className="ss-stack" style={{ gap: 22 }}>
      {METRICS.map((m) => {
        const base = m.get ? m.get(BASELINE) : BASELINE[m.key];
        const ours = m.get ? m.get(MODEL) : MODEL[m.key];
        return (
          <div key={m.label} className="ss-stack" style={{ gap: 8 }}>
            <span style={{ fontSize: 15, fontWeight: 600 }}>{m.label}</span>
            <div className="ss-bar-row">
              <span className="ss-bar-label" style={{ width: 150 }}>Baseline</span>
              <div className="ss-bar-track"><div className="ss-bar-fill" style={{ width: `${Math.max(base * 100, 1)}%` }} /></div>
              <span className="ss-bar-value">{m.format(base)}</span>
            </div>
            <div className="ss-bar-row" style={{ fontWeight: 600 }}>
              <span className="ss-bar-label" style={{ width: 150 }}>SkinSight model</span>
              <div className="ss-bar-track"><div className="ss-bar-fill is-top" style={{ width: `${Math.max(ours * 100, 1)}%` }} /></div>
              <span className="ss-bar-value" style={{ color: "#0E7C70" }}>{m.format(ours)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ConfusionMatrix() {
  const cell = { padding: "10px 6px", textAlign: "center", fontSize: 14, fontVariantNumeric: "tabular-nums", borderRadius: 6 };
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ borderCollapse: "separate", borderSpacing: 4, minWidth: 460 }}>
        <caption style={{ captionSide: "bottom", fontSize: 13, color: "#4A5B5D", paddingTop: 8, textAlign: "left" }}>
          Rows are the true type, columns are the model’s prediction. Darker means a larger share of that row.
        </caption>
        <thead>
          <tr>
            <th style={{ ...cell, fontSize: 12, color: "#4A5B5D", textAlign: "left" }}>True ↓ / Predicted →</th>
            {CLASS_ORDER.map((c) => (
              <th key={c} scope="col" style={{ ...cell, fontSize: 12, fontWeight: 600 }}>{SHORT_NAMES[c]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MODEL.confusion.map((row, i) => {
            const total = row.reduce((a, b) => a + b, 0);
            return (
              <tr key={CLASS_ORDER[i]}>
                <th scope="row" style={{ ...cell, fontSize: 12, fontWeight: 600, textAlign: "left" }}>{SHORT_NAMES[CLASS_ORDER[i]]}</th>
                {row.map((n, j) => {
                  const share = total ? n / total : 0;
                  return (
                    <td
                      key={j}
                      style={{
                        ...cell,
                        background: `rgba(14, 124, 112, ${0.08 + share * 0.92})`,
                        color: share > 0.45 ? "#FFFFFF" : "#142022",
                        fontWeight: i === j ? 700 : 400,
                      }}
                    >
                      {n}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function RecallBars() {
  return (
    <div className="ss-stack" style={{ gap: 10 }}>
      {CLASS_ORDER.map((c) => (
        <div key={c} className="ss-bar-row">
          <span className="ss-bar-label" style={{ width: 170 }}>
            {SHORT_NAMES[c]} <span style={{ color: "#4A5B5D", fontSize: 12 }}>({SUPPORT[c]} images)</span>
          </span>
          <div className="ss-bar-track"><div className="ss-bar-fill is-top" style={{ width: `${Math.max(MODEL.recall[c] * 100, 1)}%` }} /></div>
          <span className="ss-bar-value">{pct(MODEL.recall[c])}</span>
        </div>
      ))}
    </div>
  );
}

export default function ResultsSection() {
  return (
    <div className="ss-stack" style={{ gap: 24 }}>
      <div className="ss-card ss-panel ss-row" style={{ gap: 40 }}>
        <div className="ss-stack" style={{ flex: "1 1 300px", minWidth: 0 }}>
          <h3 style={{ fontSize: 26 }}>Our model vs. the baseline</h3>
          <p className="ss-body" style={{ fontSize: 15 }}>
            Tested on {TEST_IMAGES} smartphone photos from PAD-UFES-20 that the model never saw during training. The
            baseline always guesses the most common type (basal cell carcinoma), which gets {pct(BASELINE.accuracy)}{" "}
            plain accuracy without learning anything. That’s why we judge the model by balanced accuracy and macro F1.
          </p>
          <span className="ss-tag" style={{ alignSelf: "flex-start" }}>Model: {MODEL_VERSION}</span>
        </div>
        <div style={{ flex: "1.3 1 420px", minWidth: 0 }}>
          <CompareBars />
        </div>
      </div>

      <div className="ss-row" style={{ gap: 24 }}>
        <div className="ss-card ss-panel ss-stack" style={{ flex: "1.3 1 480px", minWidth: 0, gap: 16 }}>
          <h3 style={{ fontSize: 22 }}>Confusion matrix</h3>
          <ConfusionMatrix />
          <p className="ss-body" style={{ fontSize: 15 }}>
            The most common mistake is mixing up basal cell carcinoma and actinic keratosis, which often look alike in
            photos.
          </p>
        </div>
        <div className="ss-card ss-panel ss-stack" style={{ flex: "1 1 360px", minWidth: 0, gap: 16 }}>
          <h3 style={{ fontSize: 22 }}>Recall by type</h3>
          <RecallBars />
          <div className="ss-warn">
            <b>Our weakest result:</b> the model caught {MODEL.confusion[0][0]} of the {SUPPORT.mel} melanomas in the test
            set ({pct(MODEL.recall.mel)}). That’s too few test images to be sure, but it’s a clear reason SkinSight never
            tells anyone a spot is safe.
          </div>
        </div>
      </div>
    </div>
  );
}
