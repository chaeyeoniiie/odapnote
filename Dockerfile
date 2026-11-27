FROM python:3.13-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
COPY requirements-gateway.txt ./
RUN pip install --no-cache-dir -r requirements-gateway.txt
COPY server/gateway.py server/gateway.py
COPY server/static server/static
COPY run_gateway.py ./
EXPOSE 8002
# Railway hosts the UI and proxy. Model inference runs on the local RTX 5080.
CMD ["python", "run_gateway.py", "--host", "0.0.0.0"]
