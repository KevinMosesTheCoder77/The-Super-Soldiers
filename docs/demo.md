# Demo runbook

Use approved dermoscopic samples for a shared demo. Configure SKINSIGHT_SAMPLE_DIR with a directory containing manifest.json and the matching image files. Each manifest entry includes id, name, filename, attribution, and dataset_label. See the API contract for supported labels. Use reviewed image derivatives without identifying metadata. Do not add sample files to Git without clear redistribution rights.

Build the API container from the root with `docker build -f backend/Dockerfile -t skinsight-api .`. Mount the approved artifact and sample directories read-only, set SKINSIGHT_MODEL_DIR and SKINSIGHT_SAMPLE_DIR to the mounted paths, and publish port 8000. Keep the default real model and upload-disabled modes. Set SKINSIGHT_ALLOWED_ORIGINS to the exact HTTPS origins of the frontend. Host Next.js separately, and set NEXT_PUBLIC_API_BASE_URL to the HTTPS API origin before its build. Keep NEXT_PUBLIC_ALLOW_UPLOADS disabled.

Before sharing the link, verify that the artifact checksum and model version match the evaluation report, smoke-test the sample workflow, check the layout with keyboard and mobile input, and test failures. Confirm actual hosting limits and timeouts, enforce public access and rate controls on the hosting side, and review provider logging. Keep a local copy of the artifact and sample set for the event. Do not claim that the project has been clinically validated.

The API does not persist uploaded images. Multipart parsing may spool temporary files that are closed after each request. Keep body capture and request-file logging disabled at the host. Keep uploaded images out of analytics and backups.
