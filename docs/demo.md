# Demo runbook

Use approved dermoscopic samples for a shared demo. Configure SKINSIGHT_SAMPLE_DIR with a directory containing manifest.json and the matching image files. Each manifest entry includes id, name, filename, attribution, and dataset_label. See the API contract for supported labels. Use reviewed image derivatives without identifying metadata. Do not add sample files to Git without clear redistribution rights.

Build the API container from the root with `docker build -f backend/Dockerfile -t skinsight-api .`. Mount the approved artifact and sample directories read-only, set SKINSIGHT_MODEL_DIR and SKINSIGHT_SAMPLE_DIR to the mounted paths, and publish port 8000. Keep the default real model and upload-disabled modes. Set SKINSIGHT_ALLOWED_ORIGINS to the exact HTTPS origins of the frontend. Host Next.js separately, and set NEXT_PUBLIC_API_BASE_URL to the HTTPS API origin before its build. Keep NEXT_PUBLIC_ALLOW_UPLOADS disabled.

Before sharing the link, verify that the artifact checksum and model version match the evaluation report, smoke-test the sample workflow, check the layout with keyboard and mobile input, and test failures. Confirm actual hosting limits and timeouts, enforce public access and rate controls on the hosting side, and review provider logging. Keep a local copy of the artifact and sample set for the event. Do not claim that the project has been clinically validated.

The API does not persist uploaded images. Multipart parsing may spool temporary files that are closed after each request. Keep body capture and request-file logging disabled at the host. Keep uploaded images out of analytics and backups.

## Hosted setup

A small Node service for Next.js and a separate single-worker CPU container for FastAPI keep training off the web servers. Render can host both service types. Size the API service using measured memory and peak request latency from a release-candidate container, and check the current plan terms before provisioning. The local sample-only demo remains available as a rehearsal and event fallback.

1. In a team-authorized hosting account, allow access to the repository or private image registry. Build the backend with the existing Dockerfile. Supply only the reviewed bundle and sample directory as runtime files. An authorized private artifact store or registry can distribute those files. Keep the dataset and training checkpoints outside the service image.
2. Configure the backend to run in model mode with uploads disabled, set the model and sample directory paths, and use `/api/v1/health` as the readiness check.
3. Configure the frontend build with the API's HTTPS URL and `NEXT_PUBLIC_ALLOW_UPLOADS=false`. Set the backend's `SKINSIGHT_ALLOWED_ORIGINS` to the actual frontend HTTPS origin, without a trailing slash.
4. Verify the model version, run an approved sample end to end, and check the public service's access controls, rate limits and logging before sharing it.

[Render web services](https://render.com/docs/web-services) · [Render compute plans](https://render.com/docs/compute-plans)
