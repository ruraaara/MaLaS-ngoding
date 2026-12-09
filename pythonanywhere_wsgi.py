# salin isi file ini ke file WSGI di tab Web PythonAnywhere, lalu ganti USERNAME
import sys

PROJECT_DIR = "/home/USERNAME/malas-ngoding"
if PROJECT_DIR not in sys.path:
    sys.path.insert(0, PROJECT_DIR)

# FastAPI (ASGI) dijembatani ke WSGI pakai a2wsgi
from a2wsgi import ASGIMiddleware  # noqa: E402
from main import app  # noqa: E402

application = ASGIMiddleware(app)
