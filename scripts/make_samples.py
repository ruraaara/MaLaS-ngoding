"""Membuat dataset contoh di folder data/.

Jalankan: python scripts/make_samples.py
Semua data dibuat ulang dengan seed tetap, jadi hasilnya selalu sama.
"""
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.datasets import load_wine

OUT = Path(__file__).resolve().parent.parent / "data"
OUT.mkdir(exist_ok=True)
rng = np.random.default_rng(42)

# 1) Klasifikasi: dataset Wine (UCI), 178 baris, target = kultivar anggur
wine = load_wine(as_frame=True)
df_wine = wine.frame.rename(columns={"target": "kultivar"})
df_wine["kultivar"] = df_wine["kultivar"].map({0: "kultivar_A", 1: "kultivar_B", 2: "kultivar_C"})
df_wine.to_csv(OUT / "contoh_klasifikasi_wine.csv", index=False)

# 2) Regresi: harga rumah sintetis (ada kolom kategorik + sedikit missing value)
n = 800
kota = rng.choice(["Jakarta", "Bandung", "Surabaya", "Yogyakarta"], size=n, p=[0.35, 0.25, 0.25, 0.15])
luas_bangunan = rng.normal(110, 40, n).clip(30, 300).round()
luas_tanah = (luas_bangunan * rng.uniform(1.0, 1.8, n)).round()
kamar_tidur = np.clip((luas_bangunan / 35 + rng.normal(0, 0.7, n)).round(), 1, 7)
umur_bangunan = rng.integers(0, 35, n)
jarak_pusat_km = rng.gamma(2.5, 4, n).round(1)
faktor_kota = pd.Series(kota).map({"Jakarta": 1.6, "Bandung": 1.1, "Surabaya": 1.2, "Yogyakarta": 0.95}).to_numpy()
harga_juta = (
    faktor_kota * (9.5 * luas_bangunan + 3.2 * luas_tanah + 60 * kamar_tidur)
    - 6 * umur_bangunan - 14 * jarak_pusat_km + rng.normal(0, 120, n)
).clip(150).round()
df_rumah = pd.DataFrame({
    "kota": kota, "luas_bangunan_m2": luas_bangunan, "luas_tanah_m2": luas_tanah,
    "kamar_tidur": kamar_tidur, "umur_bangunan_th": umur_bangunan,
    "jarak_pusat_kota_km": jarak_pusat_km, "harga_juta": harga_juta,
})
for col in ["luas_tanah_m2", "jarak_pusat_kota_km"]:
    df_rumah.loc[rng.choice(n, 20, replace=False), col] = np.nan
df_rumah.to_csv(OUT / "contoh_regresi_harga_rumah.csv", index=False)

# 3) Clustering: segmentasi pelanggan sintetis, 5 kelompok laten
centers = np.array([
    # umur, pendapatan (juta/bln), skor belanja (1-100), kunjungan per bulan
    [22, 4, 80, 9], [45, 25, 20, 2], [35, 15, 55, 5], [55, 8, 30, 3], [30, 28, 85, 8],
])
spread = np.array([3, 2.5, 8, 1.5])
rows = []
for c in centers:
    rows.append(rng.normal(c, spread, size=(80, 4)))
X = np.vstack(rows)
df_pel = pd.DataFrame(X, columns=["umur", "pendapatan_juta", "skor_belanja", "kunjungan_per_bulan"])
df_pel["umur"] = df_pel["umur"].clip(17, 75).round()
df_pel["pendapatan_juta"] = df_pel["pendapatan_juta"].clip(1).round(1)
df_pel["skor_belanja"] = df_pel["skor_belanja"].clip(1, 100).round()
df_pel["kunjungan_per_bulan"] = df_pel["kunjungan_per_bulan"].clip(0).round()
df_pel.insert(0, "id_pelanggan", [f"P{i:03d}" for i in range(1, len(df_pel) + 1)])
df_pel = df_pel.sample(frac=1, random_state=1).reset_index(drop=True)
df_pel.to_csv(OUT / "contoh_clustering_pelanggan.csv", index=False)

print("Dataset contoh dibuat di", OUT)
