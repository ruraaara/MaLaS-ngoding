"""Membaca & memvalidasi CSV sesuai batasan tugas."""
import io

import pandas as pd

MAX_MB = 5
MAX_ROWS = 5000
MAX_COLS = 30


def read_csv(raw: bytes) -> pd.DataFrame:
    """Baca CSV. Kalau hasilnya cuma 1 kolom, coba pemisah ';' (CSV dari Excel Indonesia)."""
    df = pd.read_csv(io.BytesIO(raw))
    if df.shape[1] == 1:
        alt = pd.read_csv(io.BytesIO(raw), sep=";", decimal=",")
        if alt.shape[1] > 1:
            df = alt
    return df


def validate(raw: bytes, df: pd.DataFrame | None = None) -> list[str]:
    """Kembalikan daftar pesan error. List kosong = data valid."""
    errors = []
    size_mb = len(raw) / (1024 * 1024)
    if size_mb > MAX_MB:
        errors.append(f"Ukuran file {size_mb:.2f} MB, maksimal {MAX_MB} MB.")
        return errors
    if df is None:
        return errors
    if df.empty:
        errors.append("File tidak berisi data.")
    if len(df) > MAX_ROWS:
        errors.append(f"Jumlah baris {len(df):,}, maksimal {MAX_ROWS:,} baris.")
    if df.shape[1] > MAX_COLS:
        errors.append(f"Jumlah kolom {df.shape[1]}, maksimal {MAX_COLS} variabel.")
    return errors


def column_info(df: pd.DataFrame) -> pd.DataFrame:
    """Ringkasan per kolom: tipe, jumlah unik, missing value."""
    return pd.DataFrame({
        "Kolom": df.columns,
        "Tipe": ["Numerik" if pd.api.types.is_numeric_dtype(df[c]) else "Kategorik" for c in df.columns],
        "Nilai unik": [df[c].nunique() for c in df.columns],
        "Missing": [int(df[c].isna().sum()) for c in df.columns],
        "Missing (%)": [round(df[c].isna().mean() * 100, 1) for c in df.columns],
    })


def numeric_columns(df: pd.DataFrame) -> list[str]:
    return [c for c in df.columns if pd.api.types.is_numeric_dtype(df[c])]
