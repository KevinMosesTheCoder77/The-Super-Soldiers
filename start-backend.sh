#!/bin/bash

source .venv/bin/activate

SKINSIGHT_MODE=mock SKINSIGHT_ALLOW_UPLOADS=true python -m uvicorn backend.app.main:app --port 8000 --no-access-log