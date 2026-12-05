/**
 * Below this top score, the page shows "No reliable classification" instead of a result.
 * TODO: replace 0.5 with the cutoff your team picks on the VALIDATION set, and write down how you chose it.
 */
export const UNCERTAINTY_THRESHOLD = 0.5;
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;
/**
 * Sends the image to the backend and returns the model's scores.
 *
 * TODO: connect this to your FastAPI backend. Your current /analyze page already calls the API,
 * so copy its request code (endpoint path, form field name, response shape; see docs/api.md) into
 * the block below, convert the response into { scores, simulated: false }, and delete the fake data.
 */
export async function classifyImage(input) {
    if (API_BASE && input.kind === "file") {
        // Example shape only. Match it to docs/api.md before using:
        // const body = new FormData();
        // body.append("file", input.file);
        // const res = await fetch(`${API_BASE}/api/v1/<your-predict-endpoint>`, { method: "POST", body });
        // if (!res.ok) throw new Error("The server could not analyze this image.");
        // const data = await res.json();
        // return { scores: data.<scores-field>, simulated: false };
    }
    // Simulated output, for designing the page before the model is connected.
    await new Promise((resolve) => setTimeout(resolve, 1200));
    return {
        simulated: true,
        scores: { mel: 0.58, nv: 0.24, bkl: 0.09, bcc: 0.04, akiec: 0.03, df: 0.01, vasc: 0.01 },
    };
}
