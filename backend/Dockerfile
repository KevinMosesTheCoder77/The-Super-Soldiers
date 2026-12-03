FROM python:3.12-slim
WORKDIR /app
COPY backend/requirements*.txt backend/
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend/app backend/app
COPY backend/samples backend/samples
COPY ml/model.py ml/preprocess.py ml/
RUN useradd --system --uid 10001 skinsight
USER 10001
ENV PYTHONDONTWRITEBYTECODE=1 SKINSIGHT_MODE=model
EXPOSE 8000
CMD ["python", "-m", "uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "8000", "--no-access-log"]
