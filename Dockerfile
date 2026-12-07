FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 GOGLOBAL_V1_DB=/var/lib/goglobal/state.sqlite
WORKDIR /app
COPY requirements.txt /build/requirements.txt
RUN pip install --no-cache-dir -r /build/requirements.txt \
    && groupadd -g 10001 goglobal && useradd -u 10001 -g goglobal -M goglobal \
    && install -d -m 0700 -o goglobal -g goglobal /var/lib/goglobal
COPY ["release.py", "runtime.zip", "GoGlobal V5.html", "campaign.css", "campaign-world.css", "campaign-ui.js", "campaign-scene.mjs", "goglobal-mark.png", "campaign-coach.py", "zhihu_login.py", "market-trends.json", "refresh_trends.py", "/build/"]
RUN python /build/release.py engine /app && rm -rf /build
USER goglobal
EXPOSE 8420
HEALTHCHECK --interval=20s --timeout=4s CMD ["python", "-c", "from urllib.request import urlopen; urlopen('http://127.0.0.1:8420/healthz', timeout=3).close()"]
CMD ["python", "outputs/GoGlobal V5/campaign-coach.py"]
