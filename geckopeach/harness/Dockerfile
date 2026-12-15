# Geckopeach tuning harness: node (render workers) + python (judges, search) + ffmpeg + espeak-ng.
# Build from the repository root (only geckopeach/ is sent: see Dockerfile.dockerignore, BuildKit):
#   DOCKER_BUILDKIT=1 docker build -f geckopeach/harness/Dockerfile -t geckopeach-harness .
#   docker build ... --build-arg MODELS="whisper-base.en whisper-small.en"   # models baked in at build time
# Run (one process, everything; the run directory and the caches on volumes so a run resumes):
#   docker run --rm -v $PWD/runs:/repo/geckopeach/harness/runs -v gp-cache:/cache geckopeach-harness \
#     run geckopeach/harness/examples/demo.yaml
# Shard I of N:  ... geckopeach-harness run /repo/geckopeach/harness/runs/demo --shard 0/4
# Guide: geckopeach/harness/README.md.
# trixie has Python 3.13: the pinned numpy 2.5.3 and scipy 1.18.1 install on no Python 3.11 (bookworm); checked with pip download, not yet built here (no Docker daemon)
FROM node:22-trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pip ffmpeg espeak-ng git \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /repo
COPY geckopeach/harness/requirements.txt /tmp/requirements.txt
RUN pip3 install --no-cache-dir --break-system-packages -r /tmp/requirements.txt
ENV HF_HOME=/cache/hf XDG_CACHE_HOME=/cache PYTHONUNBUFFERED=1
COPY geckopeach /repo/geckopeach
# Models: fetched here if named, else on first use into /cache (mount a volume to keep them).
ARG MODELS=""
RUN for m in $MODELS; do python3 -c "from geckopeach.harness import backends as b; b.judges().get('$m')" || exit 1; done
ENTRYPOINT ["python3", "-m", "geckopeach.harness"]
CMD ["--help"]
