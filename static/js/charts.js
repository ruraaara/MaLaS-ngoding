// grafik Plotly.js
const COLORS = ["#7B5CFF", "#22B8A6", "#FF8FC7", "#E9B400", "#93A8FF", "#8BC34A", "#FF7A59", "#5B4B8A", "#00A3C4", "#C86BFA"];
const INK = "#2D2A5A";

function baseLayout(title, extra = {}) {
  return Object.assign({
    title: title ? { text: title, font: { family: "Fredoka", size: 18, color: INK }, x: 0.02 } : undefined,
    font: { family: "Nunito", color: INK, size: 13 },
    paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "#FBF9FF",
    colorway: COLORS, margin: { l: 55, r: 20, t: title ? 50 : 20, b: 50 },
    xaxis: { gridcolor: "#ECE6FF", zerolinecolor: "#D9CFFF" },
    yaxis: { gridcolor: "#ECE6FF", zerolinecolor: "#D9CFFF" },
    legend: { bgcolor: "rgba(0,0,0,0)" },
  }, extra);
}
const PLOT_CFG = { responsive: true, displaylogo: false, modeBarButtonsToRemove: ["lasso2d", "select2d"] };

// judul sumbu harus { text }
function fixTitles(layout) {
  ["xaxis", "yaxis", "yaxis2"].forEach(ax => {
    if (layout[ax] && typeof layout[ax].title === "string") layout[ax].title = { text: layout[ax].title };
  });
  return layout;
}

function plot(el, traces, layout) {
  layout = fixTitles(layout);
  if (!window.Plotly) { document.getElementById(el).innerHTML = "<p>Grafik gagal dimuat (cek koneksi internet).</p>"; return; }
  Plotly.newPlot(el, traces, layout, PLOT_CFG);
}

const Charts = {
  confusion(el, labels, matrix) {
    plot(el, [{
      type: "heatmap", z: matrix, x: labels, y: labels, colorscale: [[0, "#F4F0FF"], [0.5, "#CDBDFF"], [1, "#7B5CFF"]],
      text: matrix, texttemplate: "%{text}", textfont: { size: 15, family: "Fredoka" }, showscale: false,
      hovertemplate: "Aktual %{y}<br>Prediksi %{x}<br>Jumlah %{z}<extra></extra>",
    }], baseLayout("Confusion matrix", {
      xaxis: { title: "Prediksi", side: "bottom" }, yaxis: { title: "Aktual", autorange: "reversed", automargin: true },
      margin: { l: 110, r: 20, t: 50, b: 60 },
    }));
  },
  importance(el, rows) {
    const r = [...rows].reverse();
    plot(el, [{ type: "bar", orientation: "h", x: r.map(d => d.Nilai), y: r.map(d => d.Fitur),
      marker: { color: "#22B8A6", line: { color: INK, width: 2 } } }],
      baseLayout(rows[0].Jenis, { margin: { l: 150, r: 20, t: 50, b: 40 } }));
  },
  roc(el, roc) {
    plot(el, [
      { x: roc.fpr, y: roc.tpr, mode: "lines", name: `ROC (AUC = ${roc.auc.toFixed(3)})`, line: { width: 4, color: "#7B5CFF" }, fill: "tozeroy", fillcolor: "rgba(123,92,255,.12)" },
      { x: [0, 1], y: [0, 1], mode: "lines", name: "Tebak acak", line: { dash: "dash", color: "#999" } },
    ], baseLayout(`Kurva ROC (kelas positif: ${roc.positive})`, { xaxis: { title: "False positive rate" }, yaxis: { title: "True positive rate" } }));
  },
  actualVsPred(el, s, target) {
    const all = s.actual.concat(s.predicted);
    const lo = Math.min(...all), hi = Math.max(...all);
    plot(el, [
      { x: s.actual, y: s.predicted, mode: "markers", name: "Data test", marker: { size: 9, color: "#7B5CFF", opacity: .7, line: { color: INK, width: 1 } } },
      { x: [lo, hi], y: [lo, hi], mode: "lines", name: "Prediksi sempurna", line: { dash: "dash", color: "#FF8FC7", width: 3 } },
    ], baseLayout("Aktual vs prediksi", { xaxis: { title: `${target} aktual` }, yaxis: { title: `${target} prediksi` } }));
  },
  residual(el, s) {
    plot(el, [{ x: s.predicted, y: s.residual, mode: "markers", marker: { size: 8, color: "#22B8A6", opacity: .7, line: { color: INK, width: 1 } } }],
      baseLayout("Residual vs prediksi", { xaxis: { title: "Prediksi" }, yaxis: { title: "Residual (aktual − prediksi)" },
        shapes: [{ type: "line", xref: "paper", x0: 0, x1: 1, y0: 0, y1: 0, line: { color: "#FF8FC7", dash: "dash", width: 3 } }] }));
  },
  pcaScatter(el, pca) {
    const groups = [...new Set(pca.labels)].sort();
    const traces = groups.map((g, i) => {
      const idx = pca.labels.map((l, j) => l === g ? j : -1).filter(j => j >= 0);
      return { type: "scatter", mode: "markers", name: g, x: idx.map(j => pca.x[j]), y: idx.map(j => pca.y[j]),
        marker: { size: 9, opacity: .8, color: g === "Noise" ? "#B5B5C8" : COLORS[i % COLORS.length], line: { color: INK, width: 1 } } };
    });
    plot(el, traces, baseLayout("Sebaran cluster (proyeksi PCA 2D)", {
      xaxis: { title: `PC1 (${pca.variance[0].toFixed(1)}% varians)` }, yaxis: { title: `PC2 (${pca.variance[1].toFixed(1)}% varians)` } }));
  },
  sizes(el, sizes) {
    plot(el, [{ type: "bar", x: sizes.cluster, y: sizes.count, text: sizes.count, textposition: "outside",
      marker: { color: sizes.cluster.map((c, i) => c === "Noise" ? "#B5B5C8" : COLORS[i % COLORS.length]), line: { color: INK, width: 2 } } }],
      baseLayout("Jumlah anggota per cluster", { yaxis: { title: "Jumlah data" } }));
  },
  profile(el, p) {
    plot(el, [{ type: "heatmap", z: p.z, x: p.features, y: p.clusters, text: p.values, texttemplate: "%{text}",
      colorscale: [[0, "#7EE8D3"], [0.5, "#FFFFFF"], [1, "#FF8FC7"]], zmid: 0,
      colorbar: { title: { text: "z-score" } }, hovertemplate: "%{y}<br>%{x}: %{text}<extra></extra>" }],
      baseLayout("Profil cluster (rata-rata tiap fitur)", { margin: { l: 90, r: 20, t: 50, b: 90 } }));
  },
  dendrogram(el, d) {
    const traces = d.icoord.map((xs, i) => ({ x: xs, y: d.dcoord[i], mode: "lines", line: { color: "#7B5CFF", width: 2 }, hoverinfo: "skip", showlegend: false }));
    plot(el, traces, baseLayout(`Dendrogram (sampel ${d.n_sample} data)`, { xaxis: { showticklabels: false, title: "Observasi" }, yaxis: { title: "Jarak penggabungan" } }));
  },
  kScan(el, rows, algo) {
    const traces = [{ x: rows.map(r => r.k), y: rows.map(r => r.Silhouette), name: "Silhouette (↑ lebih baik)", mode: "lines+markers", line: { width: 4, color: "#7B5CFF" }, marker: { size: 10 } }];
    const second = algo === "K-Means" ? "Inertia (WCSS)" : algo === "Gaussian Mixture Model" ? "BIC" : null;
    if (second) traces.push({ x: rows.map(r => r.k), y: rows.map(r => r[second]), name: second + " (cari siku / terendah)", yaxis: "y2", mode: "lines+markers", line: { width: 3, dash: "dot", color: "#22B8A6" } });
    plot(el, traces, baseLayout("Bantu pilih jumlah cluster (k)", { xaxis: { title: "k", dtick: 1 }, yaxis: { title: "Silhouette" },
      yaxis2: second ? { title: second, overlaying: "y", side: "right", showgrid: false } : undefined, legend: { orientation: "h", y: -0.25 } }));
  },
  tune(el, r, lbl) {
    const x = r.rows.map(d => lbl(d.nilai));
    plot(el, [
      { x, y: r.rows.map(d => d.cv), error_y: { type: "data", array: r.rows.map(d => d.cv_std), visible: true, color: "#7B5CFF" },
        name: `${r.metric} cross-validation (↑ lebih baik)`, mode: "lines+markers", line: { width: 4, color: "#7B5CFF" }, marker: { size: 10 } },
      { x, y: r.rows.map(d => d.train), name: `${r.metric} train`, mode: "lines+markers", line: { width: 3, dash: "dot", color: "#22B8A6" } }],
      baseLayout(`Mencari ${r.param} terbaik`, { xaxis: { title: r.param, type: "category" }, yaxis: { title: r.metric },
        margin: { l: 55, r: 20, t: 50, b: 125 }, legend: { orientation: "h", y: -0.3, yanchor: "top" } }));
  },
  kDistance(el, dist, k) {
    plot(el, [{ y: dist, mode: "lines", line: { width: 4, color: "#FF8FC7" } }],
      baseLayout(`Grafik k-distance (k = ${k})`, { xaxis: { title: "Data (diurutkan)" }, yaxis: { title: `Jarak ke tetangga ke-${k}` } }));
  },
};
