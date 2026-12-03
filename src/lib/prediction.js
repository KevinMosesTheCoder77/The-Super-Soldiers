const base = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export function sampleThumbnail(url) {
  return new URL(url, base).href;
}

async function request(path, options = {}) {
  const signal = options.signal
    ? AbortSignal.any([options.signal, AbortSignal.timeout(30000)])
    : AbortSignal.timeout(15000);
  try {
    const response = await fetch(`${base}/api/v1${path}`, { ...options, signal });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(body?.message || "The analysis service is unavailable. Try again.");
    if (!body) throw new Error("The analysis service returned an unreadable response.");
    return body;
  } catch (error) {
    if (error.name === "TimeoutError") throw new Error("The request timed out. Try again.");
    if (error instanceof TypeError) throw new Error("Could not reach the analysis service.");
    throw error;
  }
}

export const getSamples = () => request("/samples");

export function predict(selection, signal) {
  if (selection.sample) {
    return request("/predict/sample", {
      method: "POST", signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sample_id: selection.sample.id }),
    });
  }
  const body = new FormData();
  body.append("image", selection.file);
  return request("/predict", { method: "POST", body, signal });
}
