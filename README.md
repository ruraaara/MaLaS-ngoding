---
title: MaLaS ngoding
emoji: 🐾
colorFrom: purple
colorTo: green
sdk: docker
app_port: 7860
pinned: false
short_description: Analisis supervised & clustering tanpa ngoding
---

# MaLaS ngoding ✦

**MaLaS ngoding** adalah web app untuk mata kuliah **Pembelajaran Mesin Statistik**. Pengguna bisa mengunggah dataset CSV, memilih fitur & algoritma, mengatur parameter, lalu melihat hasil **supervised learning** dan **unsupervised learning (clustering)** secara interaktif tanpa menulis kode.

- 🌐 **Aplikasi online:** `https://huggingface.co/spaces/<akun-hf>/malas-ngoding` *(isi setelah deploy)*
- 📦 **Repository:** `https://github.com/<akun>/malas-ngoding` *(isi setelah push)*

---

## Fitur

| Modul | Isi |
|---|---|
| **Home** | Hero, fitur utama, carousel anggota tim, tombol "Mulai Analisis" |
| **Upload Data** | Drag & drop CSV, validasi batas (5 MB, 5.000 baris, 30 kolom), preview 5 baris, jumlah observasi/variabel, missing values, info kolom, statistik deskriptif |
| **Supervised Learning** | Pilih target & fitur, klasifikasi atau regresi, 4 algoritma, atur parameter, proporsi train/test, seed. Metrik, visualisasi, tabel prediksi |
| **Unsupervised Learning** | Pilih fitur numerik, standardisasi, 4 algoritma clustering, bantuan memilih k / eps, metrik, visualisasi, keanggotaan cluster |
| **Hasil & Download** | Rangkuman analisis terakhir + unduh CSV hasil prediksi / clustering |

### Algoritma

**Supervised** (scikit-learn)
| Klasifikasi | Regresi | Parameter yang bisa diatur |
|---|---|---|
| Logistic Regression | Regresi Linear | C, max_iter / fit_intercept |
| K-Nearest Neighbors | K-Nearest Neighbors | k, bobot (uniform/distance) |
| Decision Tree | Decision Tree | max_depth, min_samples_split, criterion |
| Random Forest | Random Forest | n_estimators, max_depth |

- Metrik klasifikasi: akurasi, presisi, recall, F1 (weighted), confusion matrix, laporan per kelas, kurva ROC + AUC (khusus biner).
- Metrik regresi: R², MAE, RMSE, R² data train (untuk cek overfitting), plot aktual vs prediksi & residual.
- Pentingnya fitur: feature importance (pohon) atau |koefisien| (model linear).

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
- **Hosting:** [Hugging Face Spaces](https://huggingface.co/spaces) (Docker, CPU basic gratis)

GSAP dan Plotly.js disimpan di `static/vendor/` sehingga aplikasi tidak bergantung pada CDN.

### Cara kerja
```
Browser (HTML + CSS + JS)  ── kirim file CSV + pengaturan ──▶  FastAPI (Python)
  tampilan, animasi, grafik ◀──── hasil analisis (JSON) ─────   scikit-learn
```
Server **tidak menyimpan data** (stateless). File CSV disimpan di memori browser dan dikirim ulang setiap kali analisis dijalankan, jadi tidak perlu database.

### Struktur folder
```
malas-ngoding/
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
│   ├── js/team.js           # data anggota kelompok
│   └── vendor/              # gsap, ScrollTrigger, plotly (minified)
├── data/                    # dataset contoh
├── scripts/make_samples.py  # pembuat dataset contoh
├── requirements.txt
├── Dockerfile               # deploy ke Hugging Face Spaces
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
git clone https://github.com/<akun>/malas-ngoding.git
cd malas-ngoding
python -m venv .venv
# Windows: .venv\Scripts\activate   |   Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```
Buka `http://localhost:8000`.

## Deploy ke Hugging Face Spaces (gratis, tanpa kartu)

Header YAML di paling atas README ini (`sdk: docker`, `app_port: 7860`) dibaca oleh Hugging Face, dan `Dockerfile` menjalankan aplikasinya.

1. Buat akun di [huggingface.co](https://huggingface.co/join), lalu **New → Space**.
2. Isi nama `malas-ngoding`, pilih **SDK: Docker** → template **Blank**, hardware **CPU basic (free)**, visibility **Public**.
3. Di tab **Files**, klik **Add file → Upload files**, lalu seret semua isi folder proyek ini (termasuk folder `ml/`, `static/`, `data/`, `Dockerfile`, `README.md`, `requirements.txt`). Klik **Commit**.
4. Tunggu status berubah dari *Building* menjadi *Running* (±3–5 menit). Aplikasi bisa dibuka di `https://<akun-hf>-malas-ngoding.hf.space`.

> Space gratis akan "tidur" kalau lama tidak dibuka. Buka link-nya beberapa menit sebelum penilaian/presentasi.

**Alternatif:** repo ini juga bisa di-deploy ke Render (`render.yaml`) atau host lain yang mendukung Docker/Python.

### Menjalankan dengan Docker (opsional)
```bash
docker build -t malas-ngoding .
docker run -p 7860:7860 malas-ngoding
```
Buka `http://localhost:7860`.

---

## Petunjuk penggunaan

1. Buka aplikasi, klik **Mulai Analisis**.
2. **Upload** file CSV (atau klik salah satu dataset contoh). Cek ringkasan & preview datanya.
3. Klik **Pilih Metode / Lanjut**, lalu pilih **Supervised** atau **Unsupervised**.
4. Atur variabel, algoritma, dan parameter. Hasil dihitung ulang otomatis setiap pengaturan berubah.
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

| Nama | NIM | Peran | Tugas |
|---|---|---|---|
| Anggota 1 | 0000000001 | Ketua, Supervised Learning | Koordinasi tim, `ml/supervised.py`, metrik evaluasi |
| Anggota 2 | 0000000002 | Unsupervised Learning | `ml/unsupervised.py`: K-Means, Hierarchical, DBSCAN, GMM, metrik clustering |
| Anggota 3 | 0000000003 | UI/UX & Front-end | `static/` (tema, animasi GSAP, grafik Plotly) |
| Anggota 4 | 0000000004 | Data & Deployment | `ml/data.py`, dataset contoh, `main.py`, deploy Hugging Face, README |

*(Ganti tabel ini dan `static/js/team.js` dengan data asli.)*
