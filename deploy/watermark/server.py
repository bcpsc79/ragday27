"""Puts an invisible per-viewer code into a photo, and reads it back.

Adobe's TrustMark does the marking. POST /mark?code=N returns the photo marked,
POST /read returns the code found in one. Listens for the app only.
"""

import hashlib
import io
import json
import os
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

import torch
from PIL import Image
from trustmark import TrustMark

BITS = 40
# Marked copies are kept, so a photo is only marked once for each viewer.
CACHE = os.environ.get("CACHE", "/tmp")
torch.set_num_threads(1)
tm = TrustMark(verbose=False, model_type="Q", encoding_type=TrustMark.Encoding.BCH_SUPER)
# One core each. More at once would only take longer and use more memory.
lock = threading.Semaphore(2)


def mark(data: bytes, code: int) -> bytes:
    path = os.path.join(CACHE, f"{hashlib.sha256(data).hexdigest()}-{code}.avif")
    # A couple at a time: many are asked for at once and memory is shared.
    with lock:
        if os.path.exists(path):
            with open(path, "rb") as kept:
                return kept.read()
        image = Image.open(io.BytesIO(data)).convert("RGB")
        marked = tm.encode(image, format(code, f"0{BITS}b"), MODE="binary")
        out = io.BytesIO()
        marked.save(out, "AVIF", quality=70, speed=8)
        part = f"{path}.{threading.get_ident()}.part"
        with open(part, "wb") as kept:
            kept.write(out.getvalue())
        os.replace(part, path)
    return out.getvalue()


def read(data: bytes):
    image = Image.open(io.BytesIO(data)).convert("RGB")
    with lock:
        secret, present, _ = tm.decode(image, MODE="binary")
    return int(secret[:BITS], 2) if present else None


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        url = urlparse(self.path)
        data = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        if url.path == "/mark":
            body = mark(data, int(parse_qs(url.query)["code"][0]))
            kind = "image/avif"
        elif url.path == "/read":
            body = json.dumps({"code": read(data)}).encode()
            kind = "application/json"
        else:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 8000), Handler).serve_forever()
