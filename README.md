# MaLaS ngoding ✦

MaLaS ngoding merupakan aplikasi berbasis web yang dibuat untuk memenuhi tugas mata kuliah Machine Learning Statistics (Pembelajaran Mesin Statistika). Nama MaLaS diambil dari **Ma**chine **L**e**a**rning **S**tatistics. Aplikasi ini dirancang untuk membantu pengguna melakukan analisis machine learning tanpa harus menulis kode secara langsung.

Pengguna dapat mengunggah dataset dalam format CSV, memilih variabel yang digunakan, menentukan algoritma, serta mengatur parameter analisis. Hasilnya ditampilkan dalam bentuk metrik evaluasi, grafik, dan tabel yang dapat diunduh.

Aplikasi ini mencakup dua jenis pembelajaran mesin, yaitu supervised learning untuk klasifikasi dan regresi serta unsupervised learning untuk clustering.
- 🌐 **Aplikasi online:** https://ruraaara.pythonanywhere.com
- 📦 **Repository:** https://github.com/ruraaara/MaLaS-ngoding

---

## Fitur
Aplikasi ini memiliki beberapa halaman utama yang mendukung proses analisis, mulai dari memasukkan data hingga melihat hasilnya.
| Modul | Isi |
|---|---|
| **Home** | Halaman awal, informasi aplikasi, fitur utama, kartu anggota kelompok, dan tombol untuk memulai analisis. |
| **Upload Data** | Mengunggah file CSV, melihat preview data, jumlah baris dan kolom, missing values, informasi tipe data, serta statistik deskriptif. |
| **Supervised Learning** | Memilih variabel target dan prediktor, menentukan jenis analisis, memilih algoritma, serta mengatur parameter model. |
| **Unsupervised Learning** | Memilih variabel numerik, melakukan standardisasi, menentukan algoritma clustering, dan melihat hasil pengelompokan. |
| **Hasil & Download** | Melihat ringkasan analisis terakhir dan mengunduh hasil analisis dalam format CSV. |

Batasan file yang dapat diunggah:

-Ukuran file maksimal 5 MB.

-Jumlah baris maksimal 5.000.

-Jumlah kolom maksimal 30.

-Format file yang digunakan adalah CSV.

### Algoritma

**Supervised** (scikit-learn)
| Klasifikasi | Regresi | Parameter yang bisa diatur |
|---|---|---|
| Logistic Regression | Regresi Linear | C, max_iter / fit_intercept |
| - | Regresi Polinomial | degree |
| - | Regresi Spline | n_knots, degree, alpha (Ridge) |
| K-Nearest Neighbors | K-Nearest Neighbors | k, bobot (uniform/distance) |
| SVM (SVC) | SVM (SVR) | C, kernel, gamma / epsilon |
| Random Forest | Random Forest | n_estimators, max_depth |

- Metrik klasifikasi: akurasi, presisi, recall, F1 (weighted), confusion matrix, laporan per kelas, kurva ROC + AUC (khusus biner).
- Metrik regresi: R², MAE, RMSE, R² data train (untuk cek overfitting), plot aktual vs prediksi & residual.
- Pentingnya fitur: feature importance (Random Forest) atau |koefisien| (model linear, SVM kernel linear).
- Cari parameter terbaik: satu parameter utama tiap algoritma (C, k, degree, n_knots, max_depth) dicoba dengan cross-validation 3-fold **hanya di data train** (maks 1000 sampel agar cepat), lalu nilai terbaik dipasang otomatis.

**Unsupervised / clustering**
| Algoritma | Kategori | Parameter |
|---|---|---|
| K-Means | dasar | k, n_init |
| Hierarchical (Agglomerative) | **advanced** | k, linkage (ward/complete/average/single) + dendrogram |
| DBSCAN | **advanced** | eps, min_samples (+ grafik k-distance untuk memilih eps) |
| Gaussian Mixture Model | **advanced** | k, covariance_type (+ BIC/AIC, probabilitas keanggotaan) |

- Metrik: Silhouette, Davies-Bouldin, Calinski-Harabasz (titik noise DBSCAN dikecualikan), BIC/AIC untuk GMM.
- Visualisasi: sebaran cluster hasil PCA 2D, jumlah anggota per cluster, heatmap profil cluster, dendrogram.
- Bantu pilih k: silhouette untuk k = 2..10 (plus elbow/inertia untuk K-Means dan BIC untuk GMM).

### Ketepatan metodologi
- Preprocessing supervised ada di dalam `Pipeline` + `ColumnTransformer`: numerik → imputasi median + `StandardScaler`, kategorik → imputasi modus + one-hot. Pipeline di-*fit* **hanya pada data train**, jadi tidak ada data leakage.
- Split klasifikasi memakai `stratify` agar proporsi kelas di train & test sama.
- Semua metrik supervised dihitung di **data test**.
- Clustering memakai fitur numerik yang distandardisasi (opsional) karena algoritmanya berbasis jarak.

---

## Teknologi

- **Backend:** Python, [FastAPI](https://fastapi.tiangolo.com/), pandas, scikit-learn, SciPy
- **Frontend:** HTML, CSS, JavaScript biasa (tanpa build step)
- **Animasi:** [GSAP](https://gsap.com/) + ScrollTrigger
- **Grafik:** [Plotly.js](https://plotly.com/javascript/)
- **Hosting:** [PythonAnywhere](https://www.pythonanywhere.com/) 

GSAP dan Plotly.js disimpan di `static/vendor/` sehingga aplikasi tidak bergantung pada CDN.

### Cara kerja
```
Browser (HTML + CSS + JS)  ── kirim file CSV + pengaturan ──▶  FastAPI (Python)
  tampilan, animasi, grafik ◀──── hasil analisis (JSON) ─────   scikit-learn
```
Server **tidak menyimpan data** (stateless). File CSV disimpan di memori browser dan dikirim ulang setiap kali analisis dijalankan, jadi tidak perlu database.

### Struktur folder
```
MaLaS-ngoding/
├── main.py                  # FastAPI: endpoint API + menyajikan halaman
├── ml/
│   ├── data.py              # baca & validasi CSV (batas 5 MB / 5.000 baris / 30 kolom)
│   ├── supervised.py        # pipeline klasifikasi & regresi + metrik
│   └── unsupervised.py      # K-Means, Hierarchical, DBSCAN, GMM + metrik
├── static/
│   ├── index.html           # semua halaman (SPA, navigasi pakai #hash)
│   ├── css/style.css        # tema "vtuber-core"
│   ├── js/app.js            # logika halaman & pemanggilan API
│   ├── js/charts.js         # grafik Plotly.js
│   ├── js/anim.js           # animasi GSAP (aplikasi tetap jalan tanpa ini)
│   ├── js/icons.js          # ikon SVG
│   ├── js/tarot.js          # kartu tarot anggota tim
│   ├── js/team.js           # data anggota kelompok
│   └── vendor/              # gsap, ScrollTrigger, plotly (minified)
├── data/                    # dataset contoh
├── scripts/make_samples.py  # pembuat dataset contoh
├── requirements.txt
├── pythonanywhere_wsgi.py   # isi file WSGI untuk deploy di PythonAnywhere
├── requirements-pythonanywhere.txt
├── Dockerfile               # (alternatif) deploy berbasis Docker
├── render.yaml              # (alternatif) deploy Render
└── .python-version
```

### Endpoint API
| Method | Path | Fungsi |
|---|---|---|
| GET | `/api/health` | cek server hidup |
| GET | `/api/limits` | batas upload |
| GET | `/api/samples`, `/api/samples/{id}` | daftar & unduh dataset contoh |
| POST | `/api/summary` | statistik ringkas + preview |
| POST | `/api/supervised` | latih & evaluasi model supervised |
| POST | `/api/unsupervised` | jalankan clustering |
| POST | `/api/k-scan` | silhouette/inertia/BIC untuk k = 2..10 |
| POST | `/api/k-distance` | grafik k-distance untuk DBSCAN |

Dokumentasi interaktif otomatis tersedia di `/docs` setelah server jalan.

---

## Menjalankan di komputer sendiri

```bash
git clone https://github.com/ruraaara/MaLaS-ngoding.git
cd MaLaS-ngoding
python -m venv .venv
# Windows: .venv\Scripts\activate   |   Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```
Buka `http://localhost:8000`.

## Deploy ke PythonAnywhere (gratis)
PythonAnywhere menjalankan aplikasi WSGI, sedangkan FastAPI adalah ASGI. File `pythonanywhere_wsgi.py` memakai [a2wsgi](https://pypi.org/project/a2wsgi/) sebagai jembatan, jadi `main.py` tidak perlu diubah. pandas, numpy, scikit-learn, dan SciPy sudah terpasang bawaan di PythonAnywhere.

1. Daftar akun **Beginner (gratis)** di [pythonanywhere.com](https://www.pythonanywhere.com/).
2. Buka tab **Consoles → Bash**, lalu jalankan:
   ```bash
   git clone https://github.com/ruraaara/MaLaS-ngoding.git
   cd MaLaS-ngoding
   python3.13 -m pip install --user -r requirements-pythonanywhere.txt
   ```
3. Buka tab **Web → Add a new web app → Next → Manual configuration → Python 3.13 → Next**.
4. Masih di tab **Web**, klik link **WSGI configuration file**, hapus semua isinya, tempel isi `pythonanywhere_wsgi.py`, ganti `USERNAME` dengan username kamu, lalu **Save**.
5. Di bagian **Static files** tambahkan: URL `/static/` → Directory `/home/<username>/MaLaS-ngoding/static` (supaya file CSS/JS/grafik disajikan langsung, lebih cepat).
6. Klik tombol hijau **Reload**, lalu buka `https://<username>.pythonanywhere.com`.

> ⚠️ Web app akun gratis mati otomatis kalau tidak diperpanjang. Login sebulan sekali dan klik **"Run until 1 month from today"** di tab Web, terutama selama periode penilaian.
>
> Kalau mengubah kode: `git pull` di Bash console, lalu klik **Reload** di tab Web.

**Alternatif:** repo ini juga punya `Dockerfile` (untuk host berbasis Docker) dan `render.yaml` (untuk Render).

---

## Petunjuk penggunaan

1. Buka aplikasi, klik **Mulai Analisis**.
2. **Upload** file CSV (atau klik salah satu dataset contoh). Cek ringkasan & preview datanya.
3. Klik **Pilih Metode / Lanjut**, lalu pilih **Supervised** atau **Unsupervised**.
4. Atur variabel, algoritma, dan parameter. Nilai parameter bisa digeser lewat slider atau diketik di kotak angkanya. Hasil dihitung ulang otomatis setiap pengaturan berubah. Di supervised, klik **Cari parameter terbaik** untuk mencari nilai parameter dengan cross-validation, nilainya langsung dipasang.
5. Scroll ke bawah untuk melihat metrik, grafik, dan tabel, lalu klik **Download CSV**.
6. Menu ☰ di kiri atas → **Hasil & Download** untuk melihat rangkuman analisis terakhir.

### Dataset contoh (`data/`)
| File | Kegunaan | Ukuran |
|---|---|---|
| `contoh_klasifikasi_wine.csv` | Klasifikasi kultivar anggur (UCI Wine), target `kultivar` | 178 × 14 |
| `contoh_regresi_harga_rumah.csv` | Regresi harga rumah (sintetis, ada kolom kategorik & missing value), target `harga_juta` | 800 × 7 |
| `contoh_clustering_pelanggan.csv` | Segmentasi pelanggan (sintetis, 5 kelompok) | 400 × 5 |

---

## Anggota & pembagian tugas

| Nama | NIM | Kartu | Peran | Tugas |
|---|---|---|---|---|
| Andara Salbriya Utami | 24031030024 | I · The Leader | Ketua & Integrasi | Koordinasi tim, integrasi API (`main.py`), pengujian akhir |
| Kaffah Inaiyah Eltrisa | 24031030038 | II · The Oracle | Supervised Learning | `ml/supervised.py`: 4 algoritma klasifikasi & 6 algoritma regresi (Logistic/Linear, Polinomial, Spline, KNN, SVM, Random Forest), metrik, confusion matrix, ROC, cari parameter terbaik (cross-validation) |
| Naura Nadhifa Qurratuain | 24031030031 | III · The Stars | Unsupervised Learning | `ml/unsupervised.py`: K-Means, Hierarchical, DBSCAN, GMM, metrik |
| Ghailan Maulana Handayani | 24031030040 | IV · The Artist | UI/UX & Front-end | `static/`: tema, ikon, animasi GSAP, grafik Plotly |
| Rafly Asta Nurdian | 24031030030 | V · The Engineer | Data & Deployment | `ml/data.py`, dataset contoh, deploy PythonAnywhere, README |
