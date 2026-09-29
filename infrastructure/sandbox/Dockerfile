FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends nodejs g++ openjdk-17-jre-headless && rm -rf /var/lib/apt/lists/* \
    && groupadd --system runner && useradd --system --gid runner --home /work runner
WORKDIR /work
USER runner
COPY runner.py /runner.py
ENTRYPOINT ["python","-I","-S","/runner.py"]
