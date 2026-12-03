import { sampleThumbnail } from "@/lib/prediction";

export default function SamplePicker({ samples, active, onSelect }) {
  if (!samples.length) return null;
  return (
    <section aria-label="Dermoscopic samples">
      <h2 className="mb-3 font-semibold">Dermoscopic samples</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {samples.map((sample) => (
          <button key={sample.id} type="button" aria-pressed={active === sample.id} onClick={() => onSelect(sample)}
            className="overflow-hidden rounded-2xl border border-purple-200 bg-white text-left hover:border-purple-600 aria-pressed:ring-2 aria-pressed:ring-purple-700">
            {/* eslint-disable-next-line @next/next/no-img-element -- API-served sample URL */}
            <img src={sampleThumbnail(sample.thumbnail_url)} alt="" className="aspect-video w-full object-cover" />
            <span className="block p-3 text-sm font-medium">{sample.name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
