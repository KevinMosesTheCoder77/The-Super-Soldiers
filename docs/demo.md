# Demo runbook

## Live demo (hackathon)

Run the backend with the deployed model and uploads enabled:

```bash
SKINSIGHT_MODE=model SKINSIGHT_MODEL_DIR=artifacts/padufes20-from-ham10000-v1 SKINSIGHT_ALLOW_UPLOADS=true python -m uvicorn backend.app.main:app --port 8000 --no-access-log
```

Start the frontend with `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_ALLOW_UPLOADS=true`, and check `/api/v1/health` reports `padufes20-from-ham10000-v1` before presenting.

Use only PAD-UFES-20 **test-split** photos (check with `grep <image_id> artifacts/padufes20-from-ham10000-v1/split.csv`), so every result shown is on an image the model never saw. Show three moments:

1. A confident, correct result, with the heatmap example on the home page.
2. A "No reliable classification" result, showing the 0.85 cutoff at work.
3. A non-skin photo rejected by the skin check.

Keep a recorded backup of the demo in case the live setup fails.

## Shared or public deployment

Use approved samples for a public link. Configure `SKINSIGHT_SAMPLE_DIR` with a directory containing `manifest.json` and the matching image files. Each manifest entry includes id, name, filename, attribution, and dataset_label; the deployed model supports the labels `mel`, `nv`, `bcc`, `akiec`, and `bkl` (see the API contract). Use reviewed image derivatives without identifying metadata. Do not add sample files to Git without clear redistribution rights. With uploads disabled and no samples configured, the analyze page has nothing to analyze.

Build the API container from the root with `docker build -f backend/Dockerfile -t skinsight-api .`. Mount the approved artifact and sample directories read-only, set `SKINSIGHT_MODEL_DIR` and `SKINSIGHT_SAMPLE_DIR` to the mounted paths, and publish port 8000. Keep the real model and upload-disabled modes for public links. Set `SKINSIGHT_ALLOWED_ORIGINS` to the exact HTTPS origins of the frontend. Host Next.js separately, and set `NEXT_PUBLIC_API_BASE_URL` to the HTTPS API origin before its build. Keep `NEXT_PUBLIC_ALLOW_UPLOADS` disabled for public links.

Before sharing the link, verify that the artifact checksum and model version match the evaluation report, smoke-test the sample workflow, check the layout with keyboard and mobile input, and test failures. Confirm actual hosting limits and timeouts, enforce public access and rate controls on the hosting side, and review provider logging. Keep a local copy of the artifact and sample set for the event. Do not claim that the project has been clinically validated.

## Privacy

The API does not persist uploaded images. Multipart parsing may spool temporary files that are closed after each request. Keep body capture and request-file logging disabled at the host. Keep uploaded images out of analytics and backups.