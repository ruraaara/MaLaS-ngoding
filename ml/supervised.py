# supervised learning: klasifikasi & regresi
import time
from math import comb

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LinearRegression, LogisticRegression, Ridge
from sklearn.metrics import (accuracy_score, classification_report, confusion_matrix, f1_score,
                             mean_absolute_error, mean_squared_error, precision_score, r2_score,
                             recall_score, roc_auc_score, roc_curve)
from sklearn.model_selection import KFold, StratifiedKFold, train_test_split
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, PolynomialFeatures, SplineTransformer, StandardScaler
from sklearn.svm import SVC, SVR

CLASSIFICATION = "Klasifikasi"
REGRESSION = "Regresi"

ALGORITHMS = {
    CLASSIFICATION: ["Logistic Regression", "K-Nearest Neighbors", "SVM", "Random Forest"],
    REGRESSION: ["Regresi Linear", "Regresi Polinomial", "Regresi Spline", "K-Nearest Neighbors",
                 "SVM", "Random Forest"],
}


def detect_task(y: pd.Series) -> str:
    # tebak klasifikasi / regresi
    if not pd.api.types.is_numeric_dtype(y) or y.nunique() <= 10:
        return CLASSIFICATION
    return REGRESSION


def build_model(task: str, algo: str, p: dict, seed: int):
    # membuat model
    p = {**p}
    if "max_depth" in p:  # 0 = tanpa batas
        p["max_depth"] = int(p["max_depth"] or 0) or None
    if task == CLASSIFICATION:
        if algo == "Logistic Regression":
            return LogisticRegression(C=p["C"], max_iter=p["max_iter"])
        if algo == "K-Nearest Neighbors":
            return KNeighborsClassifier(n_neighbors=p["n_neighbors"], weights=p["weights"])
        if algo == "SVM":
            return SVC(C=float(p["C"]), kernel=p["kernel"], gamma=p["gamma"], random_state=seed)
        return RandomForestClassifier(n_estimators=p["n_estimators"], max_depth=p["max_depth"],
                                      random_state=seed, n_jobs=1)
    if algo == "Regresi Linear":
        return LinearRegression(fit_intercept=p["fit_intercept"])
    if algo == "Regresi Polinomial":
        return Pipeline([("poly", PolynomialFeatures(degree=int(p["degree"]), include_bias=False)),
                         ("lin", LinearRegression())])
    if algo == "Regresi Spline":
        # basis spline per fitur (aditif), Ridge sebagai penalti penghalusan
        return Pipeline([("spline", SplineTransformer(n_knots=int(p["n_knots"]), degree=int(p["degree"]))),
                         ("ridge", Ridge(alpha=float(p["alpha"])))])
    if algo == "K-Nearest Neighbors":
        return KNeighborsRegressor(n_neighbors=p["n_neighbors"], weights=p["weights"])
    if algo == "SVM":
        return SVR(C=float(p["C"]), kernel=p["kernel"], gamma=p["gamma"], epsilon=float(p.get("epsilon", 0.1)))
    return RandomForestRegressor(n_estimators=p["n_estimators"], max_depth=p["max_depth"],
                                 random_state=seed, n_jobs=1)


def build_preprocessor(X: pd.DataFrame) -> ColumnTransformer:
    # preprocessing numerik & kategorik
    num = [c for c in X.columns if pd.api.types.is_numeric_dtype(X[c])]
    cat = [c for c in X.columns if c not in num]
    return ColumnTransformer([
        ("num", Pipeline([("imputer", SimpleImputer(strategy="median")),
                          ("scaler", StandardScaler())]), num),
        ("cat", Pipeline([("imputer", SimpleImputer(strategy="most_frequent")),
                          ("onehot", OneHotEncoder(handle_unknown="ignore", max_categories=20,
                                                   sparse_output=False))]), cat),
    ])


def _importance(pipe: Pipeline) -> pd.DataFrame | None:
    # pentingnya fitur
    model = pipe.named_steps["model"]
    names = pipe.named_steps["prep"].get_feature_names_out()
    names = [n.split("__", 1)[-1] for n in names]
    if hasattr(model, "feature_importances_"):
        values, label = model.feature_importances_, "Feature importance"
    elif hasattr(model, "coef_"):
        coef = np.atleast_2d(model.coef_)
        values, label = np.abs(coef).mean(axis=0), "|Koefisien| (fitur terstandardisasi)"
    else:
        return None
    out = pd.DataFrame({"Fitur": names, "Nilai": values, "Jenis": label})
    return out.sort_values("Nilai", ascending=False).head(15)

def _label_key(s):
    # urutkan label numerik secara numerik (1, 2, 10), bukan teks
    try:
        return (0, float(s), s)
    except ValueError:
        return (1, 0.0, s)

def _split(df, target, features, task, test_size, seed):
    # buang target kosong lalu bagi train/test
    data = df[features + [target]].dropna(subset=[target])
    X, y = data[features], data[target]
    notes = []
    dropped = len(df) - len(data)
    if dropped:
        notes.append(f"{dropped} baris dengan target kosong dibuang.")
    if not features:
        raise ValueError("Pilih minimal satu fitur.")
    if target in features:
        raise ValueError("Variabel target tidak boleh ikut menjadi fitur.")
    stratify = None
    if task == CLASSIFICATION:
        y = y.astype(str)
        n_class = y.nunique()
        if n_class < 2:
            raise ValueError("Target hanya punya satu kelas, klasifikasi butuh minimal dua kelas.")
        n_test = int(np.ceil(test_size * len(y)))
        if y.value_counts().min() >= 2 and n_test >= n_class and len(y) - n_test >= n_class:
            stratify = y
        else:
            notes.append("Jumlah data per kelas terlalu sedikit, jadi split tidak di-stratify.")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=seed, stratify=stratify)
    return X, y, X_train, X_test, y_train, y_test, notes


def _poly_too_big(X, X_train, degree):
    n_in = build_preprocessor(X).fit_transform(X_train).shape[1]
    return comb(n_in + int(degree), int(degree)) > 5000


def run(df: pd.DataFrame, target: str, features: list, task: str, algo: str,
        params: dict, test_size: float, seed: int) -> dict:
    X, y, X_train, X_test, y_train, y_test, notes = _split(df, target, features, task, test_size, seed)

    params = {**params}
    if "n_neighbors" in params and params["n_neighbors"] > len(X_train):
        notes.append(f"k KNN diturunkan dari {params['n_neighbors']} menjadi {len(X_train)} "
                     f"karena data training hanya {len(X_train)} baris.")
        params["n_neighbors"] = len(X_train)
    pipe = Pipeline([("prep", build_preprocessor(X)),
                     ("model", build_model(task, algo, params, seed))])
    if algo == "Regresi Polinomial" and _poly_too_big(X, X_train, params["degree"]):
        raise ValueError("Fitur polinomial terlalu banyak. Kurangi degree atau jumlah fitur.")
    pipe.fit(X_train, y_train)
    y_pred = pipe.predict(X_test)

    result = {
        "task": task, "algo": algo, "params": params, "target": target, "features": features,
        "n_train": len(X_train), "n_test": len(X_test), "notes": notes,
        "importance": _importance(pipe),
    }
    pred = X_test.copy()
    pred[f"{target}_aktual"] = y_test.values
    pred[f"{target}_prediksi"] = y_pred

    if task == CLASSIFICATION:
        labels = sorted(y.unique())
        result["metrics"] = {
            "Akurasi": accuracy_score(y_test, y_pred),
            "Presisi (weighted)": precision_score(y_test, y_pred, average="weighted", zero_division=0),
            "Recall (weighted)": recall_score(y_test, y_pred, average="weighted", zero_division=0),
            "F1-score (weighted)": f1_score(y_test, y_pred, average="weighted", zero_division=0),
        }
        result["labels"] = labels
        result["confusion"] = confusion_matrix(y_test, y_pred, labels=labels)
        report = classification_report(y_test, y_pred, labels=labels, output_dict=True, zero_division=0)
        result["report"] = pd.DataFrame(report).T.round(3)
        pred["benar"] = (y_test.values == y_pred)
        if hasattr(pipe, "predict_proba"):
            proba = pipe.predict_proba(X_test)
            pred["probabilitas_prediksi"] = proba.max(axis=1).round(4)
            if len(labels) == 2:  # ROC khusus biner
                pos = pipe.classes_[1]
                fpr, tpr, _ = roc_curve(y_test, proba[:, 1], pos_label=pos)
                result["roc"] = {"fpr": fpr, "tpr": tpr, "auc": roc_auc_score(y_test == pos, proba[:, 1]),
                                 "positive": pos}
        elif len(labels) == 2 and hasattr(pipe, "decision_function"):
            # SVM: ROC dari skor decision_function
            score, pos = pipe.decision_function(X_test), pipe.classes_[1]
            fpr, tpr, _ = roc_curve(y_test, score, pos_label=pos)
            result["roc"] = {"fpr": fpr, "tpr": tpr, "auc": roc_auc_score(y_test == pos, score), "positive": pos}
    else:
        rmse = float(np.sqrt(mean_squared_error(y_test, y_pred)))
        result["metrics"] = {
            "R²": r2_score(y_test, y_pred),
            "MAE": mean_absolute_error(y_test, y_pred),
            "RMSE": rmse,
            "R² data train": r2_score(y_train, pipe.predict(X_train)),
        }
        pred[f"{target}_prediksi"] = np.round(y_pred, 4)
        pred["residual"] = np.round(y_test.values - y_pred, 4)

    result["predictions"] = pred.reset_index(names="indeks_baris")
    return result


# parameter yang dicari dan kandidat nilainya
TUNE = {
    "Logistic Regression": ("C", [0.01, 0.1, 1, 10, 100]),
    "Regresi Polinomial": ("degree", [2, 3, 4]),
    "Regresi Spline": ("n_knots", [3, 4, 5, 6, 7, 8, 9, 10]),
    "K-Nearest Neighbors": ("n_neighbors", [1, 3, 5, 7, 9, 11, 15, 21, 31]),
    "SVM": ("C", [0.1, 1, 10, 100, 1000]),
    "Random Forest": ("max_depth", [2, 4, 6, 8, 12, 0]),
}


def tune(df: pd.DataFrame, target: str, features: list, task: str, algo: str,
         params: dict, test_size: float, seed: int, max_rows: int = 1000, budget: float = 8) -> dict:
    # cross-validation hanya di data train
    if algo not in TUNE:
        raise ValueError(f"{algo} tidak punya parameter yang perlu dicari.")
    X, y, X_train, _, y_train, _, notes = _split(df, target, features, task, test_size, seed)
    notes = []
    if len(X_train) > max_rows:
        idx = np.random.RandomState(seed).permutation(len(X_train))[:max_rows]
        X_train, y_train = X_train.iloc[idx], y_train.iloc[idx]
        notes.append(f"Supaya cepat, pencarian memakai {max_rows} sampel acak dari data train.")
    if task == CLASSIFICATION:
        folds = int(min(3, y_train.value_counts().min()))
        if folds < 2:
            raise ValueError("Ada kelas dengan data terlalu sedikit untuk cross-validation.")
        cv, score, metric = StratifiedKFold(folds, shuffle=True, random_state=seed), accuracy_score, "Akurasi"
    else:
        folds = 3
        cv, score, metric = KFold(folds, shuffle=True, random_state=seed), r2_score, "R²"
    key, values = TUNE[algo]
    if key == "n_neighbors":
        values = [v for v in values if v <= len(X_train) * (folds - 1) // folds]
    rows, start = [], time.time()
    for v in values:
        p = {**params, key: v}
        if algo == "Random Forest":
            p["n_estimators"] = min(int(p["n_estimators"]), 30)
        if algo == "Regresi Polinomial" and _poly_too_big(X, X_train, v):
            notes.append(f"degree {v} dilewati karena fiturnya terlalu banyak.")
            continue
        cv_sc, tr_sc = [], []
        for tr, va in cv.split(X_train, y_train):  # loop manual, tanpa joblib
            pipe = Pipeline([("prep", build_preprocessor(X)), ("model", build_model(task, algo, p, seed))])
            pipe.fit(X_train.iloc[tr], y_train.iloc[tr])
            cv_sc.append(score(y_train.iloc[va], pipe.predict(X_train.iloc[va])))
            tr_sc.append(score(y_train.iloc[tr], pipe.predict(X_train.iloc[tr])))
        rows.append({"nilai": v, "cv": float(np.mean(cv_sc)), "cv_std": float(np.std(cv_sc)),
                     "train": float(np.mean(tr_sc))})
        if time.time() - start > budget:
            notes.append("Pencarian dihentikan lebih awal karena batas waktu.")
            break
    if not rows:
        raise ValueError("Tidak ada nilai parameter yang bisa dicoba.")
    best = max(rows, key=lambda r: r["cv"])
    return {"algo": algo, "param": key, "rows": rows, "best": best["nilai"], "metric": metric,
            "folds": folds, "n_rows": len(X_train), "notes": notes}
