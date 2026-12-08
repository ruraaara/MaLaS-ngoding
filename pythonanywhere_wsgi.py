# ==========================================================
# Isi file WSGI untuk PythonAnywhere.
# Salin seluruh isi file ini ke file WSGI di tab "Web" PythonAnywhere
# (contoh: /var/www/USERNAME_pythonanywhere_com_wsgi.py), lalu ganti USERNAME.
#
# PythonAnywhere menjalankan aplikasi WSGI, sedangkan FastAPI adalah ASGI.
# a2wsgi menjembatani keduanya, jadi kode main.py tidak perlu diubah.
# ==========================================================
import sys

PROJECT_DIR = "/home/USERNAME/malas-ngoding"  # <- ganti USERNAME dengan username PythonAnywhere kamu
if PROJECT_DIR not in sys.path:
    sys.path.insert(0, PROJECT_DIR)

from a2wsgi import ASGIMiddleware  # noqa: E402
from main import app  # noqa: E402

application = ASGIMiddleware(app)
