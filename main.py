# MaLaS ngoding - backend FastAPI
import json
import math
from pathlib import Path

import numpy as np
import pandas as pd
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from ml import data as dataio
from ml import supervised as sup
from ml import unsupervised as uns

BASE = Path(__file__).resolve().parent
SAMPLES = {
    "klasifikasi": ("contoh_klasifikasi_wine.csv", "Wine (klasifikasi kultivar anggur)"),
    "regresi": ("contoh_regresi_harga_rumah.csv", "Harga rumah (regresi)"),
    "clustering": ("contoh_clustering_pelanggan.csv", "Segmentasi pelanggan (clustering)"),
}

app = FastAPI(title="MaLaS ngoding API")


# helper
def clean(obj):
    # ubah ke tipe JSON (NaN -> null)
    if isinstance(obj, dict):
        return {str(k): clean(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [clean(v) for v in obj]
    if isinstance(obj, np.ndarray):
        return clean(obj.tolist())
    if isinstance(obj, (np.integer,)):
        return int(obj)
    if isinstance(obj, (np.floating, float)):
        return None if math.isnan(obj) or math.isinf(obj) else float(obj)
    if isinstance(obj, np.bool_):
        return bool(obj)
    if isinstance(obj, pd.Series):
        return clean(obj.tolist())
    if isinstance(obj, pd.DataFrame):
        return clean(obj.to_dict(orient="records"))
    return obj


async def load_upload(file: UploadFile) -> pd.DataFrame:
    # membaca & validasi file upload
    raw = await file.read()
    errors = dataio.validate(raw)
    if errors:
        raise HTTPException(400, " ".join(errors))
    try:
        df = dataio.read_csv(raw)
    except Exception:
        raise HTTPException(400, "File tidak bisa dibaca sebagai CSV. Cek format & pemisah kolomnya.")
    errors = dataio.validate(raw, df)
    if errors:
        raise HTTPException(400, " ".join(errors))
    return df


def check_columns(df: pd.DataFrame, cols: list):
    missing = [c for c in cols if c not in df.columns]
    if missing:
        raise HTTPException(400, f"Kolom tidak ditemukan: {', '.join(missing)}")


# API
@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/limits")
def limits():
    return {"max_mb": dataio.MAX_MB, "max_rows": dataio.MAX_ROWS, "max_cols": dataio.MAX_COLS}


@app.get("/api/samples")
def samples():
    return [{"id": k, "file": f, "label": label} for k, (f, label) in SAMPLES.items()]


@app.get("/api/samples/{sample_id}")
def sample_file(sample_id: str):
    if sample_id not in SAMPLES:
        raise HTTPException(404, "Dataset contoh tidak ada.")
    fname = SAMPLES[sample_id][0]
    return FileResponse(BASE / "data" / fname, media_type="text/csv", filename=fname)


@app.post("/api/summary")
async def summary(file: UploadFile = File(...)):
    # ringkasan data + preview
    df = await load_upload(file)
    info = dataio.column_info(df)
    return clean({
        "rows": len(df),
        "cols": df.shape[1],
        "missing_total": int(df.isna().sum().sum()),
        "missing_rows": int(df.isna().any(axis=1).sum()),
        "duplicates": int(df.duplicated().sum()),
        "numeric_cols": dataio.numeric_columns(df),
        "columns": list(df.columns),
        "column_info": info,
        "preview": df.head(5).astype(object).where(df.head(5).notna(), None),
        "describe": df.describe().T.round(3).reset_index(names="Kolom"),
    })


def _sup_check(df, cfg):
    target, features = cfg["target"], cfg["features"]
    check_columns(df, features + [target])
    if not features:
        raise HTTPException(400, "Pilih minimal satu fitur.")
    if target in features:
        raise HTTPException(400, "Variabel target tidak boleh ikut jadi fitur.")
    task = cfg["task"]
    if task == sup.REGRESSION and not pd.api.types.is_numeric_dtype(df[target]):
        raise HTTPException(400, "Regresi butuh target numerik. Pilih Klasifikasi atau ganti target.")
    if task == sup.CLASSIFICATION and df[target].nunique() > 50:
        raise HTTPException(400, "Target punya > 50 kelas. Untuk target kontinu, pakai Regresi.")
    return target, features, task


@app.post("/api/supervised/tune")
async def supervised_tune(file: UploadFile = File(...), config: str = Form(...)):
    # cari parameter terbaik dengan cross-validation
    df = await load_upload(file)
    cfg = json.loads(config)
    target, features, task = _sup_check(df, cfg)
    try:
        res = sup.tune(df, target, features, task, cfg["algo"], cfg["params"],
                       cfg["test_size"], int(cfg.get("seed", 42)))
    except ValueError as e:
        raise HTTPException(400, f"Pencarian gagal: {e}")
    except Exception as e:
        raise HTTPException(500, f"Pencarian gagal ({type(e).__name__}): {e}")
    return clean(res)


@app.post("/api/supervised")
async def supervised(file: UploadFile = File(...), config: str = Form(...)):
    df = await load_upload(file)
    cfg = json.loads(config)
    target, features, task = _sup_check(df, cfg)
    try:
        res = sup.run(df, target, features, task, cfg["algo"], cfg["params"],
                      cfg["test_size"], int(cfg.get("seed", 42)))
    except ValueError as e:
        raise HTTPException(400, f"Model gagal dijalankan: {e}")
    pred = res.pop("predictions")
    res["predictions_preview"] = pred.head(100)
    res["predictions_csv"] = pred.to_csv(index=False)
    if task == sup.REGRESSION:
        actual, predicted = pred[f"{target}_aktual"], pred[f"{target}_prediksi"]
        res["scatter"] = {"actual": actual.tolist(), "predicted": predicted.tolist(),
                          "residual": pred["residual"].tolist()}
    if res.get("report") is not None:
        res["report"] = res["report"].reset_index(names="Kelas")
    return clean(res)


def _cluster_input(df, cfg):
    features = cfg["features"]
    check_columns(df, features)
    bad = [c for c in features if not pd.api.types.is_numeric_dtype(df[c])]
    if bad:
        raise HTTPException(400, f"Clustering hanya untuk fitur numerik. Kolom kategorik: {', '.join(bad)}")
    if not features:
        raise HTTPException(400, "Pilih minimal satu fitur numerik.")
    return uns.prepare(df, features, cfg.get("scale", True))


@app.post("/api/unsupervised")
async def unsupervised(file: UploadFile = File(...), config: str = Form(...)):
    df = await load_upload(file)
    cfg = json.loads(config)
    X = _cluster_input(df, cfg)
    algo, params, features = cfg["algo"], cfg["params"], cfg["features"]
    if algo != "DBSCAN" and params["k"] >= len(df):
        raise HTTPException(400, "Jumlah cluster harus lebih kecil dari jumlah baris.")
    fitted = uns.fit(X, algo, params)
    labels = fitted["labels"]
    metrics = uns.evaluate(X, labels)
    Z, var = uns.project_2d(X)

    names = np.where(labels == -1, "Noise", np.char.add("Cluster ", labels.astype(str)))
    out = df.copy()
    out["cluster"] = names
    if fitted["proba"] is not None:
        out["probabilitas_keanggotaan"] = np.round(fitted["proba"], 4)

    # profil cluster (rata-rata tiap fitur)
    profile = out.groupby("cluster")[features].mean().round(3)
    sizes = out["cluster"].value_counts().sort_index()

    res = {
        "algo": algo, "params": params, "features": features, "metrics": metrics,
        "bic": fitted["bic"], "aic": fitted["aic"],
        "pca": {"x": Z[:, 0], "y": Z[:, 1], "labels": names, "variance": var},
        "sizes": {"cluster": sizes.index.tolist(), "count": sizes.values},
        "profile": {"clusters": profile.index.tolist(), "features": features,
                    "values": profile.values,
                    "z": ((profile - df[features].mean()) / df[features].std(ddof=0).replace(0, 1)).round(3).values},
        "assignments_preview": out.head(100).astype(object).where(out.head(100).notna(), None),
        "assignments_csv": out.to_csv(index=False),
    }
    if algo == "Hierarchical (Agglomerative)":
        res["dendrogram"] = uns.dendrogram_data(X, params["linkage"])
    return clean(res)


@app.post("/api/k-scan")
async def k_scan(file: UploadFile = File(...), config: str = Form(...)):
    # silhouette untuk k = 2..10
    df = await load_upload(file)
    cfg = json.loads(config)
    X = _cluster_input(df, cfg)
    k_max = int(min(10, len(df) - 1))
    return clean(uns.k_scan(X, cfg["algo"], cfg["params"], k_max))


@app.post("/api/k-distance")
async def k_distance(file: UploadFile = File(...), config: str = Form(...)):
    # k-distance untuk pilih eps
    df = await load_upload(file)
    cfg = json.loads(config)
    X = _cluster_input(df, cfg)
    return clean({"distances": uns.k_distance(X, int(cfg["params"]["min_samples"]))})


# halaman web
app.mount("/static", StaticFiles(directory=BASE / "static"), name="static")


@app.get("/")
def index():
    return FileResponse(BASE / "static" / "index.html")
