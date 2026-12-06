// Talks to the SkinSight FastAPI backend (see docs/api.md).

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");

/** Uploads are off unless NEXT_PUBLIC_ALLOW_UPLOADS=true, matching the backend's default. */
export const UPLOADS_ENABLED = process.env.NEXT_PUBLIC_ALLOW_UPLOADS === "true";

/**
 * Below this top score, the page shows "No reliable classification" instead of a result.
 * TODO: replace 0.5 with the cutoff your team picks on the VALIDATION set, and write down how you chose it.
 */
export const UNCERTAINTY_THRESHOLD = 0.85;

async function request(path, options) {
  if (!API_BASE) {
    throw new Error("The website isn't set up to reach the model. Start it with NEXT_PUBLIC_API_BASE_URL set.");
  }
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, options);
  } catch {
    throw new Error("Can't reach the SkinSight server. Check that the backend is running.");
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    // Some errors have no JSON body.
  }
  if (!res.ok) {
    const message = data?.message || data?.error?.message || (typeof data?.detail === "string" ? data.detail : null);
    throw new Error(message || `The server couldn't analyze this image (error ${res.status}).`);
  }
  return data;
}

/**
 * Sends an uploaded file or a research sample to the model.
 * Returns { scores: [{ category, score }], simulated, modelVersion }.
 */
export async function classifyImage(input) {
  let data;
  if (input.kind === "file") {
    const body = new FormData();
    body.append("image", input.file); // the backend expects exactly one field named "image"
    data = await request("/api/v1/predict", { method: "POST", body });
  } else {
    data = await request("/api/v1/predict/sample", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sample_id: input.id }),
    });
  }
  return {
    scores: Array.isArray(data?.scores) ? data.scores : [],
    simulated: data?.mode === "mock",
    modelVersion: data?.model_version ?? null,
  };
}

/** Research samples from the backend's approved manifest. Empty if none are configured. */
export async function getSamples() {
  const data = await request("/api/v1/samples");
  return (data?.samples || []).map((s) => ({
    id: s.id,
    name: s.name,
    attribution: s.attribution,
    label: s.dataset_label,
    image: s.thumbnail_url ? new URL(s.thumbnail_url, `${API_BASE}/`).toString() : null,
  }));
}
