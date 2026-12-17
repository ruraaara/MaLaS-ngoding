# membaca & validasi CSV
import io

import pandas as pd

MAX_MB = 5
MAX_ROWS = 5000
MAX_COLS = 30


def read_csv(raw: bytes) -> pd.DataFrame:
    # membaca CSV (UTF-8 atau latin-1; fallback pemisah ;)
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("latin-1")
    df = pd.read_csv(io.StringIO(text))
    if df.shape[1] == 1:
        alt = pd.read_csv(io.StringIO(text), sep=";", decimal=",")
        if alt.shape[1] > 1:
            df = alt
    return df


def validate(raw: bytes, df: pd.DataFrame | None = None) -> list[str]:
    # cek batas ukuran, baris, kolom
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
    # info tiap kolom
    return pd.DataFrame({
        "Kolom": df.columns,
        "Tipe": ["Numerik" if pd.api.types.is_numeric_dtype(df[c]) else "Kategorik" for c in df.columns],
        "Variasi nilai": [df[c].nunique() for c in df.columns],
        "Sel kosong": [int(df[c].isna().sum()) for c in df.columns],
        "Sel kosong (%)": [round(df[c].isna().mean() * 100, 1) for c in df.columns],
    })


def numeric_columns(df: pd.DataFrame) -> list[str]:
    return [c for c in df.columns if pd.api.types.is_numeric_dtype(df[c])]
