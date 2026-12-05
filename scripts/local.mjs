import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const root = fileURLToPath(new URL("../", import.meta.url));
const localConfig = join(root, ".env.skinsight-local");
if (existsSync(localConfig)) process.loadEnvFile(localConfig);
const venv = resolve(root, process.env.SKINSIGHT_VENV_DIR || ".venv");
const python = process.platform === "win32"
  ? join(venv, "Scripts", "python.exe")
  : join(venv, "bin", "python");
const defaultBundle = "artifacts/inference/ham10000-b0-dec05-local";
const [action, mode = "model", ...extra] = process.argv.slice(2);
const children = new Set();
let stopping = false;

function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill();
}

process.once("SIGINT", () => stop(130));
process.once("SIGTERM", () => stop(143));

function launch(command, args, env = process.env) {
  const child = spawn(command, args, { cwd: root, env, stdio: "inherit" });
  children.add(child);
  const finished = new Promise((resolveExit, reject) => {
    child.once("error", reject);
    child.once("close", (code) => resolveExit(code ?? 1));
  }).finally(() => children.delete(child));
  return { child, finished };
}

async function run(command, args) {
  if (stopping) return;
  const code = await launch(command, args).finished;
  if (code !== 0 && !stopping) throw new Error(`${command} exited with status ${code}.`);
}

async function setup() {
  if (!existsSync(python)) {
    const systemPython = process.env.SKINSIGHT_PYTHON || (process.platform === "win32" ? "python" : "python3");
    await run(systemPython, ["-m", "venv", venv]);
  }
  const requirements = mode === "mock" ? "requirements-api.txt" : "requirements.txt";
  await run(python, ["-m", "pip", "install", "--no-cache-dir", "-r", `backend/${requirements}`]);
  await run(process.execPath, [process.env.npm_execpath, "ci", "--no-audit", "--no-fund"]);
  if (!stopping) console.log(`Setup complete. Run npm run dev:local${mode === "mock" ? " -- mock" : ""}.`);
}

function port(name, fallback) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isInteger(value) || value < 1024 || value > 65535) {
    throw new Error(`${name} must be a port between 1024 and 65535.`);
  }
  return value;
}

async function checkPort(value) {
  await new Promise((resolveCheck, reject) => {
    const server = createServer();
    server.once("error", (error) => reject(new Error(
      error.code === "EADDRINUSE" ? `Port ${value} is already in use. Stop the old server or choose another port.` : error.message,
    )));
    server.listen(value, "127.0.0.1", () => server.close(resolveCheck));
  });
}

async function waitForApi(url, api) {
  const deadline = Date.now() + 90000;
  while (Date.now() < deadline && !stopping) {
    if (api.child.exitCode !== null || api.child.signalCode) return;
    let response;
    try {
      response = await fetch(`${url}/api/v1/health`, { signal: AbortSignal.timeout(750) });
    } catch {
      await delay(250);
      continue;
    }
    if (!response.ok) throw new Error("The API started but the predictor is unavailable. Check the FastAPI log above.");
    const health = await response.json();
    if (health.mode !== mode) throw new Error("The API responded in a different mode than requested.");
    return health;
  }
  if (!stopping) throw new Error("Timed out waiting for FastAPI. Check the backend log above.");
}

async function start() {
  const next = join(root, "node_modules", "next", "dist", "bin", "next");
  if (!existsSync(python) || !existsSync(next)) {
    throw new Error(`Run npm run setup:local${mode === "mock" ? " -- mock" : ""} before starting.`);
  }
  const bundle = resolve(root, process.env.SKINSIGHT_MODEL_DIR || defaultBundle);
  if (mode === "model") {
    for (const name of ["manifest.json", "weights.pt", "classes.json", "preprocessing.json"]) {
      if (!existsSync(join(bundle, name))) {
        throw new Error(`Missing ${name} in ${bundle}. Install the team model bundle or explicitly run npm run dev:local -- mock.`);
      }
    }
  }

  const apiPort = port("SKINSIGHT_API_PORT", 8000);
  const webPort = port("SKINSIGHT_WEB_PORT", 3000);
  if (apiPort === webPort) throw new Error("The frontend and API must use different ports.");
  await Promise.all([checkPort(apiPort), checkPort(webPort)]);
  if (stopping) return;
  const apiUrl = `http://127.0.0.1:${apiPort}`;
  const webUrl = `http://localhost:${webPort}`;
  const localSamples = join(root, "artifacts", "demo-samples");
  const sampleDir = process.env.SKINSIGHT_SAMPLE_DIR
    || (existsSync(join(localSamples, "manifest.json")) ? localSamples : join(root, "backend", "samples"));
  const uploads = process.env.SKINSIGHT_ALLOW_UPLOADS || "true";

  const api = launch(python, [
    "-B", "-m", "uvicorn", "backend.app.main:app", "--host", "127.0.0.1", "--port", String(apiPort), "--no-access-log",
  ], {
    ...process.env,
    SKINSIGHT_MODE: mode,
    SKINSIGHT_MODEL_DIR: bundle,
    SKINSIGHT_SAMPLE_DIR: resolve(root, sampleDir),
    SKINSIGHT_ALLOWED_ORIGINS: `${webUrl},http://127.0.0.1:${webPort}`,
    SKINSIGHT_ALLOW_UPLOADS: uploads,
  });
  const health = await Promise.race([
    waitForApi(apiUrl, api),
    api.finished.then(() => undefined),
  ]);
  if (!health || stopping) {
    if (!stopping) throw new Error("FastAPI exited during startup. Check for a port conflict or a backend error above.");
    return;
  }
  console.log(`SkinSight ${mode} mode${health.model_version ? ` (${health.model_version})` : ""} at ${webUrl}/analyze`);
  const web = launch(process.execPath, [next, "dev", "--hostname", "127.0.0.1", "--port", String(webPort)], {
    ...process.env,
    NEXT_PUBLIC_API_BASE_URL: apiUrl,
    NEXT_PUBLIC_ALLOW_UPLOADS: uploads,
  });
  await Promise.race([api.finished, web.finished]);
  if (!stopping) throw new Error("A local SkinSight server stopped. Check the output above.");
}

try {
  if (extra.length || !["setup", "start"].includes(action) || !["model", "mock"].includes(mode)) {
    throw new Error("Use npm run setup:local or npm run dev:local, optionally followed by -- mock.");
  }
  if (action === "setup") await setup();
  else await start();
} catch (error) {
  if (!stopping) console.error(error.message);
  stop(1);
}
