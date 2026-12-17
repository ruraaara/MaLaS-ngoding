# unsupervised learning: clustering
import numpy as np
import pandas as pd
from sklearn.cluster import DBSCAN, AgglomerativeClustering, KMeans
from sklearn.decomposition import PCA
from sklearn.impute import SimpleImputer
from sklearn.metrics import calinski_harabasz_score, davies_bouldin_score, silhouette_score
from sklearn.mixture import GaussianMixture
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import StandardScaler

ALGORITHMS = {
    "K-Means": "Dasar · partisi berbasis centroid",
    "Hierarchical (Agglomerative)": "Advanced · menggabungkan cluster bertahap",  # ganti "Advanced" jadi "Dasar" kalau tidak ada di materi
    "DBSCAN": "Advanced · berbasis kepadatan, bisa deteksi noise",
    "Gaussian Mixture Model": "Advanced · model probabilistik (soft clustering)",
}

def prepare(df: pd.DataFrame, features: list, scale: bool) -> np.ndarray:
    # imputasi median + standardisasi
    X = SimpleImputer(strategy="median").fit_transform(df[features])
    return StandardScaler().fit_transform(X) if scale else X

def fit(X: np.ndarray, algo: str, p: dict, seed: int = 42) -> dict:
    out = {"proba": None, "bic": None, "aic": None}
    # BARU: k tidak boleh lebih besar dari jumlah data
    p = {**p}
    if "k" in p:
        p["k"] = int(max(2, min(p["k"], len(X) - 1)))
    if algo == "K-Means":
        model = KMeans(n_clusters=p["k"], n_init=p["n_init"], random_state=seed)
        out["labels"] = model.fit_predict(X)
        out["inertia"] = model.inertia_
    elif algo == "Hierarchical (Agglomerative)":
        model = AgglomerativeClustering(n_clusters=p["k"], linkage=p["linkage"])
        out["labels"] = model.fit_predict(X)
    elif algo == "DBSCAN":
        model = DBSCAN(eps=p["eps"], min_samples=p["min_samples"])
        out["labels"] = model.fit_predict(X)
    else:
        model = GaussianMixture(n_components=p["k"], covariance_type=p["covariance_type"], random_state=seed)
        model.fit(X)
        out["labels"] = model.predict(X)
        out["proba"] = model.predict_proba(X).max(axis=1)
        out["bic"], out["aic"] = model.bic(X), model.aic(X)
    return out

def evaluate(X: np.ndarray, labels: np.ndarray) -> dict:
    # metrik clustering (tanpa noise)
    mask = labels != -1
    n_clusters = len(set(labels[mask]))
    res = {"n_clusters": n_clusters, "n_noise": int((~mask).sum()),
           "silhouette": None, "davies_bouldin": None, "calinski_harabasz": None}
    if n_clusters >= 2 and mask.sum() > n_clusters:
        Xm, lm = X[mask], labels[mask]
        sample = min(len(Xm), 3000)
        res["silhouette"] = silhouette_score(Xm, lm, sample_size=sample, random_state=0)
        res["davies_bouldin"] = davies_bouldin_score(Xm, lm)
        res["calinski_harabasz"] = calinski_harabasz_score(Xm, lm)
    return res
    
def k_scan(X: np.ndarray, algo: str, p: dict, k_max: int = 10, max_rows: int = 2000) -> pd.DataFrame:
    # coba k = 2..k_max (data besar disampel supaya ringan di hosting gratis)
    if len(X) > max_rows:
        X = X[np.random.default_rng(0).choice(len(X), size=max_rows, replace=False)]
    rows = []
    for k in range(2, min(k_max, len(X) - 1) + 1):
        try:
            res = fit(X, algo, {**p, "k": k})
        except ValueError:
            continue  # lewati k yang gagal, scan tetap lanjut
        row = {"k": k, "Silhouette": evaluate(X, res["labels"])["silhouette"]}
        if algo == "K-Means":
            row["Inertia (WCSS)"] = res["inertia"]
        if algo == "Gaussian Mixture Model":
            row["BIC"] = res["bic"]
        rows.append(row)
    return pd.DataFrame(rows)


def k_distance(X: np.ndarray, k: int) -> np.ndarray:
    # k-distance untuk DBSCAN
    nn = NearestNeighbors(n_neighbors=k).fit(X)
    dist, _ = nn.kneighbors(X)
    return np.sort(dist[:, -1])


def project_2d(X: np.ndarray) -> tuple[np.ndarray, list]:
    # PCA 2D untuk visualisasi
    if X.shape[1] == 1:
        return np.column_stack([X[:, 0], np.zeros(len(X))]), [100.0, 0.0]
    pca = PCA(n_components=2, random_state=0)
    Z = pca.fit_transform(X)
    return Z, list(pca.explained_variance_ratio_ * 100)


def dendrogram_data(X: np.ndarray, linkage: str, max_points: int = 150) -> dict:
    # data dendrogram (sampel)
    from scipy.cluster.hierarchy import dendrogram, linkage as scipy_linkage

    rng = np.random.default_rng(0)
    idx = rng.choice(len(X), size=min(max_points, len(X)), replace=False)
    Z = scipy_linkage(X[idx], method=linkage)
    d = dendrogram(Z, no_plot=True)
    return {"icoord": d["icoord"], "dcoord": d["dcoord"], "n_sample": len(idx)}
