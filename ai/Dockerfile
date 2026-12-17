# Deliberately explicit rather than letting `fly launch` guess a builder: the
# app uses flat imports (`from config import settings`), so the working
# directory has to be the one holding main.py.
FROM python:3.11-slim

# Prevents .pyc files in the image and makes logs appear immediately rather
# than sitting in a buffer, which matters when the only view of a crash is
# `fly logs`.
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Copied before the source so the dependency layer is cached across code-only
# changes.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Fly routes to 8080 internally by default.
ENV PORT=8080
EXPOSE 8080

CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8080}"]
