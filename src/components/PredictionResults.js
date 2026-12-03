import { categories } from "@/lib/lesionCategories";

export default function PredictionResults({ result, sample }) {
  const [name, description] = categories[result.predicted_category];
  const simulated = result.mode === "mock";
  return (
    <section aria-label="Analysis results" className="space-y-6 rounded-3xl border border-purple-100 bg-white p-6 shadow-sm sm:p-8">
      {simulated && <p className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">Simulated output for interface testing</p>}
      <div>
        {simulated ? (
          <h2 className="text-2xl font-bold">Example category scores</h2>
        ) : (
          <>
            <p className="text-sm font-semibold text-purple-700">Model’s top category</p>
            <h2 className="mt-2 text-2xl font-bold">{name}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
          </>
        )}
        {sample && <p className="mt-3 text-sm text-slate-700">Dataset label · {categories[sample.dataset_label]?.[0]}</p>}
      </div>
      <div>
        <h3 className="font-semibold">Model category scores</h3>
        <p className="mb-4 mt-1 text-sm text-slate-600">Scores compare the seven supported categories on a 0–100 scale. They do not measure medical risk.</p>
        <ul className="space-y-3">
          {result.scores.map(({ category, score }) => (
            <li key={category}>
              <div className="mb-1 flex justify-between gap-3 text-sm">
                <span>{categories[category][0]}</span>
                <span className="tabular-nums">{(score * 100).toFixed(1)}</span>
              </div>
              <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-purple-100">
                <div className="h-full rounded-full bg-gradient-to-r from-violet-700 to-purple-500" style={{ width: `${score * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </div>
      {result.model_version && <p className="text-xs text-slate-600">Model version · {result.model_version}</p>}
    </section>
  );
}
