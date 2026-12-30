FROM python:3.12-slim
RUN pip install --no-cache-dir torch torchvision --index-url https://download.pytorch.org/whl/cpu \
 && pip install --no-cache-dir trustmark==0.9.2 pillow==12.3.0
WORKDIR /srv
COPY server.py .
# Fetch the model weights while building, so starting needs no network.
RUN python -c "import server"
CMD ["python", "server.py"]
