# ShaftScope backend image. Build context is the REPO ROOT:
#   docker build -f backend/Dockerfile -t shaftscope-api .
FROM python:3.11-slim

# Gmsh binary (the solver shells out to it) from Debian repos
RUN apt-get update \
 && apt-get install -y --no-install-recommends gmsh \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY solver ./solver
COPY mesh ./mesh
COPY backend ./backend
RUN mkdir -p output

EXPOSE 8000
# Render injects $PORT; default 8000 for local runs
CMD ["sh", "-c", "uvicorn backend.app:app --host 0.0.0.0 --port ${PORT:-8000}"]
