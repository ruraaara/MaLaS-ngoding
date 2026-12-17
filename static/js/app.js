// MaLaS ngoding - logika halaman

// state
const S = {
  limits: { max_mb: 5, max_rows: 5000, max_cols: 30 },
  file: null, fileName: null, summary: null, showMethods: false,
  sup: null, supResult: null,
  uns: null, unsResult: null,
};

// helper
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function fmt(v, d = 3) {
  if (v === null || v === undefined) return "–";
  if (typeof v !== "number") return esc(v);
  return Number.isInteger(v) ? v.toLocaleString("id-ID") : v.toLocaleString("id-ID", { maximumFractionDigits: d });
}
const loadingDots = '<span class="loading"><i></i><i></i><i></i></span>';

async function api(path, file, config) {
  const fd = new FormData();
  fd.append("file", file);
  if (config) fd.append("config", JSON.stringify(config));
  const res = await fetch(path, { method: "POST", body: fd });
  const data = await res.json().catch(() => ({ detail: `Server tidak merespons dengan benar (kode ${res.status}). Coba lagi sebentar lagi.` }));
  if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Terjadi kesalahan di server.");
  return data;
}

function downloadCSV(csv, name) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function table(rows, cols) {
  if (!rows || !rows.length) return "<p>Tidak ada data.</p>";
  cols = cols || Object.keys(rows[0]);
  const head = cols.map(c => `<th>${esc(c)}</th>`).join("");
  const body = rows.map(r => "<tr>" + cols.map(c => r[c] === null || r[c] === undefined
    ? '<td class="na">NaN</td>' : `<td>${fmt(r[c], 4)}</td>`).join("") + "</tr>").join("");
  return `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

const stats = items => `<div class="stats">${items.map(([label, value, hint]) =>
  `<div class="stat"><small>${esc(label)}</small><b>${value}</b><i>${esc(hint || "")}</i></div>`).join("")}</div>`;

const resHead = (badge, title, desc) =>
  `<div class="res-head"><span class="badge">${icon(badge, 28)}</span><div><h3>${title}</h3>${desc ? `<p>${desc}</p>` : ""}</div></div>`;

// navigasi & router (#home, #upload, ...)
const ROUTES = ["home", "upload", "supervised", "unsupervised", "results"];
let current = null;

function setNav(open) {
  document.body.classList.toggle("nav-open", open);
  $("#hamburger").setAttribute("aria-expanded", open);
}
$("#hamburger").addEventListener("click", () => setNav(!document.body.classList.contains("nav-open")));
$("#overlay").addEventListener("click", () => setNav(false));
document.addEventListener("keydown", e => { if (e.key === "Escape") setNav(false); });

// link #fitur cuma scroll
document.addEventListener("click", e => {
  const a = e.target.closest("a[data-scroll]");
  if (!a) return;
  e.preventDefault();
  document.querySelector(a.getAttribute("href")).scrollIntoView({ behavior: "smooth" });
});

function navigate(route, first = false) {
  setNav(false);
  if (route === current) return;
  const swap = () => {
    $$(".view").forEach(v => v.classList.toggle("active", v.dataset.view === route));
    $$(".sidebar a").forEach(a => a.classList.toggle("active", a.dataset.nav === route));
    current = route;
    const view = $(`.view[data-view="${route}"]`);
    if (route === "home") Anim.home();
    if (route === "upload") renderUpload();
    if (route === "supervised") renderSup();
    if (route === "unsupervised") renderUns();
    if (route === "results") renderResults();
    if (route !== "home") Anim.enterPage(view);
  };
  first ? swap() : Anim.transition(swap);
}
window.addEventListener("hashchange", () => {
  const r = location.hash.slice(1);
  if (ROUTES.includes(r)) navigate(r);
  else if (!r) navigate("home");
});

function renderSteppers() {
  const labels = ["1 · Upload data", "2 · Pilih metode", "3 · Analisis", "4 · Hasil"];
  $$(".stepper").forEach(el => {
    const active = +el.dataset.step;
    el.innerHTML = labels.map((l, i) => `<span class="${i + 1 === active ? "on" : i + 1 < active ? "done" : ""}">${l}</span>`).join("");
  });
}

function updateSideData() {
  $("#side-data").innerHTML = S.summary
    ? `<span class="inline-ico">${icon("file", 20)}<b>${esc(S.fileName)}</b></span><br>${fmt(S.summary.rows)} baris · ${S.summary.cols} kolom`
    : `<span class="inline-ico">${icon("moon", 20)}Belum ada dataset</span>`;
}

function needData(container) {
  if (S.summary) return true;
  container.innerHTML = `<div class="card empty"><div class="big-ico">${icon("paw", 64)}</div><h3>Belum ada dataset nih</h3>
    <p>Upload CSV dulu, baru kita mulai analisisnya.</p><a class="btn primary" href="#upload">Ke halaman Upload →</a></div>`;
  return false;
}

// home
function initHome() {
  const words = ["upload CSV", "klasifikasi", "regresi", "K-Means", "DBSCAN", "GMM", "hierarchical", "download hasil", "tanpa ngoding"];
  const items = words.map(w => `<span>✦ ${w}</span>`).join("");
  $("#marquee").innerHTML = items + items;

  Deck.init();
}

// upload data
function initUpload() {
  const L = S.limits;
  $("#limit-chips").innerHTML = `<span class="chip">Format <b>CSV</b></span><span class="chip">Maks <b>${L.max_mb} MB</b></span>
    <span class="chip">Maks <b>${L.max_rows.toLocaleString("id-ID")}</b> baris</span><span class="chip">Maks <b>${L.max_cols}</b> kolom</span>`;

  const dz = $("#dropzone"), input = $("#file-input");
  input.addEventListener("change", () => input.files[0] && handleFile(input.files[0]));
  ["dragenter", "dragover"].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add("over"); }));
  ["dragleave", "drop"].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove("over"); }));
  dz.addEventListener("drop", e => e.dataTransfer.files[0] && handleFile(e.dataTransfer.files[0]));

  fetch("/api/samples").then(r => r.json()).then(list => {
    $("#sample-buttons").innerHTML = list.map(s => `<button class="btn small" data-sample="${s.id}" data-file="${s.file}">${esc(s.label)}</button>`).join(" ");
  }).catch(() => {});
  $("#sample-buttons").addEventListener("click", async e => {
    const b = e.target.closest("[data-sample]");
    if (!b) return;
    const blob = await (await fetch(`/api/samples/${b.dataset.sample}`)).blob();
    handleFile(new File([blob], b.dataset.file, { type: "text/csv" }));
  });
}

async function handleFile(file) {
  const msg = $("#upload-msg");
  // cek cepat sebelum upload
  if (!file.name.toLowerCase().endsWith(".csv")) { msg.innerHTML = `<div class="alert">${icon("warn")}Format harus .csv ya.</div>`; return; }
  if (file.size > S.limits.max_mb * 1024 * 1024) {
    msg.innerHTML = `<div class="alert">${icon("warn")}File ${(file.size / 1048576).toFixed(2)} MB, maksimal ${S.limits.max_mb} MB.</div>`; return;
  }
  msg.innerHTML = `<div class="alert info">${icon("file")}Membaca ${esc(file.name)}… ${loadingDots}</div>`;
  try {
    const summary = await api("/api/summary", file);
    Object.assign(S, { file, fileName: file.name, summary, showMethods: false, sup: null, supResult: null, uns: null, unsResult: null });
    msg.innerHTML = `<div class="alert ok">${icon("check")}<span>Yay! <b>${esc(file.name)}</b> berhasil dibaca dan lolos validasi.</span></div>`;
    updateSideData();
    renderUpload();
    Anim.pop("#summary .stat, #summary .card");
  } catch (err) {
    msg.innerHTML = `<div class="alert">${icon("warn")}Upload gagal: ${esc(err.message)}</div>`;
  }
}

function renderUpload() {
  const box = $("#summary");
  const s = S.summary;
  if (!s) { box.innerHTML = ""; return; }
  const nNum = s.numeric_cols.length;
  box.innerHTML = `
    ${stats([
      ["Observasi", fmt(s.rows), "jumlah baris"],
      ["Variabel", fmt(s.cols), `${nNum} numerik · ${s.cols - nNum} kategorik`],
      ["Sel kosong", fmt(s.missing_total), "total sel tanpa isi"],
      ["Baris tidak lengkap", fmt(s.missing_rows), `${(s.missing_rows / s.rows * 100).toFixed(1)}% baris punya sel kosong`],
      ["Baris duplikat", fmt(s.duplicates), "baris yang isinya kembar"],
    ])}
    <div class="card"><h3 class="fredoka inline-ico">${icon("eye", 28)}Preview 5 baris pertama</h3><br>${table(s.preview, s.columns)}
      <details><summary>${icon("list")}Info tiap kolom</summary>
        <ul class="legend">
          <li><b>Tipe</b> Numerik = angka, Kategorik = teks/label.</li>
          <li><b>Variasi nilai</b> banyaknya nilai berbeda di kolom itu (mis. kolom jenis kelamin biasanya 2).</li>
          <li><b>Sel kosong</b> jumlah baris yang kolom ini tidak diisi, dan persentasenya dari seluruh baris.</li>
        </ul>${table(s.column_info)}</details>
      ${s.describe.length ? `<details><summary>${icon("table")}Statistik deskriptif kolom numerik</summary>${table(s.describe)}</details>` : ""}
    </div>
    <div class="next-row"><button class="btn purple big" id="btn-next">Pilih Metode / Lanjut →</button></div>
    <div id="methods" class="${S.showMethods ? "" : "hidden"}">
      <div class="stepper" data-step="2"></div>
      <div class="method-grid">
        <a class="method sup" href="#supervised">
          <div class="m-ico">${icon("target", 48)}</div><h3>Supervised Learning</h3>
          <p>Punya kolom target (label)? Latih model untuk memprediksinya, lalu ukur seberapa akurat.</p>
          <div class="tags"><span>Klasifikasi</span><span>Regresi</span><span>Logistic/Linear</span><span>Polinomial</span><span>Spline</span><span>KNN</span><span>SVM</span><span>Random Forest</span></div>
          <span class="go">Pilih ini →</span>
        </a>
        <a class="method uns" href="#unsupervised">
          <div class="m-ico">${icon("bubbles", 48)}</div><h3>Unsupervised Learning</h3>
          <p>Tanpa label? Biarkan algoritma menemukan kelompok-kelompok alami di datamu.</p>
          <div class="tags"><span>K-Means</span><span>Hierarchical</span><span>DBSCAN</span><span>GMM</span></div>
          <span class="go">Pilih ini →</span>
        </a>
      </div>
    </div>`;
  renderSteppers();
  $("#btn-next").onclick = () => {
    S.showMethods = true;
    const m = $("#methods");
    m.classList.remove("hidden");
    m.scrollIntoView({ behavior: "smooth", block: "start" });
    Anim.pop("#methods .method", { y: 80, rotate: i => (i ? 4 : -4), delay: .2 });
  };
}

// form parameter
function paramInput(def, value, scope) {
  const id = `${scope}-${def.key}`;
  const hint = def.hint ? `<span class="hint">${def.hint}</span>` : "";
  if (def.type === "range") {
    return `<div><label class="f" for="${id}">${def.label}</label>
      <input type="number" class="range-num" id="${id}-v" min="${def.min}" max="${def.max}" step="${typeStep(def)}" value="${value}" aria-label="Ketik ${def.label} (${def.min} sampai ${def.max})" title="Bisa diketik, ${def.min} sampai ${def.max}">
      <input type="range" id="${id}" data-param="${def.key}" min="${def.min}" max="${def.max}" step="${def.step}" value="${value}">${hint}</div>`;
  }
  if (def.type === "select") {
    return `<div><label class="f" for="${id}">${def.label}</label><select id="${id}" data-param="${def.key}">
      ${def.options.map(o => `<option value="${o}" ${String(o) === String(value) ? "selected" : ""}>${o}</option>`).join("")}</select>${hint}</div>`;
  }
  return `<div><label class="f">${def.label}</label><label class="switch"><input type="checkbox" data-param="${def.key}" ${value ? "checked" : ""}> Ya</label>${hint}</div>`;
}

// langkah untuk angka yang diketik: bebas tiap 1 (bilangan bulat) atau tiap 0,01 (desimal)
const typeStep = def => Number.isInteger(def.step) ? 1 : 0.01;

// kotak angka di atas slider: bisa diketik, nilainya dijaga di antara min dan max
function bindNumber(num, slider, def, onValue) {
  const step = Number(def.step) || 1;
  const precision = step.toString().includes(".")
    ? step.toString().split(".")[1].length
    : 0;

  const normalize = value => {
    let v = Number(value);
    v = Math.min(def.max, Math.max(def.min, v));
    v = Math.round((v - def.min) / step) * step + def.min;
    return Number(v.toFixed(precision));
  };

  num.addEventListener("change", () => {
    let v = num.valueAsNumber;
    if (Number.isNaN(v)) v = Number(slider.value);

    v = normalize(v);
    num.value = v;
    slider.value = v;
    onValue(v);
  });
}

function readParam(el, def) {
  if (def.type === "check") return el.checked;
  if (def.type === "range") return Number(el.value);
  return isNaN(Number(el.value)) ? el.value : Number(el.value);
}

const defaults = defs => Object.fromEntries(defs.map(d => [d.key, d.value]));

// supervised learning
const SUP_ALGOS = {
  Klasifikasi: [["Logistic Regression", "Model linear + fungsi logistik"], ["K-Nearest Neighbors", "Voting k tetangga terdekat"],
                ["SVM", "Garis pemisah margin maksimum + kernel"], ["Random Forest", "Gabungan banyak pohon (ensemble)"]],
  Regresi: [["Regresi Linear", "Garis/bidang terbaik (OLS)"], ["Regresi Polinomial", "Kurva pangkat x, x², x³ (nonlinear)"],
            ["Regresi Spline", "Kurva mulus per potongan (knot)"], ["K-Nearest Neighbors", "Rata-rata k tetangga terdekat"],
            ["SVM", "SVR: tabung ε di sekitar kurva + kernel"], ["Random Forest", "Gabungan banyak pohon (ensemble)"]],
};
const DEPTH = { key: "max_depth", label: "Kedalaman maksimum pohon", type: "range", min: 0, max: 30, step: 1, value: 5, hint: "0 = tanpa batas (rawan overfitting)." };
function supParams(algo, task) {
  return {
    "Logistic Regression": [
      { key: "C", label: "C (kebalikan kekuatan regularisasi)", type: "select", options: [0.01, 0.1, 1, 10, 100], value: 1, hint: "C kecil = regularisasi kuat, model lebih sederhana." },
      { key: "max_iter", label: "Iterasi maksimum", type: "range", min: 100, max: 2000, step: 100, value: 500 }],
    "Regresi Linear": [{ key: "fit_intercept", label: "Pakai intercept (β₀)", type: "check", value: true }],
    "Regresi Polinomial": [
      { key: "degree", label: "Derajat polinomial (degree)", type: "range", min: 2, max: 4, step: 1, value: 2, hint: "Degree tinggi = kurva makin lentur, rawan overfitting." }],
    "Regresi Spline": [
      { key: "n_knots", label: "Jumlah knot", type: "range", min: 3, max: 10, step: 1, value: 5, hint: "Knot = titik sambung antar potongan kurva." },
      { key: "degree", label: "Derajat spline", type: "range", min: 1, max: 3, step: 1, value: 3, hint: "3 = cubic spline." },
      { key: "alpha", label: "Alpha (penghalusan Ridge)", type: "select", options: [0.01, 0.1, 1, 10], value: 1, hint: "Alpha besar = kurva lebih halus." }],
    "K-Nearest Neighbors": [
      { key: "n_neighbors", label: "Jumlah tetangga (k)", type: "range", min: 1, max: 50, step: 1, value: 5, hint: "k kecil = sensitif noise, k besar = terlalu halus." },
      { key: "weights", label: "Bobot tetangga", type: "select", options: ["uniform", "distance"], value: "uniform", hint: "distance: tetangga yang lebih dekat lebih berpengaruh." }],
    "SVM": [
      { key: "C", label: "C (penalti kesalahan)", type: "select", options: [0.1, 1, 10, 100, 1000], value: 1, hint: "C besar = margin sempit, rawan overfitting." },
      { key: "kernel", label: "Kernel", type: "select", options: ["rbf", "linear", "poly"], value: "rbf", hint: "rbf/poly = batas nonlinear, linear = garis lurus." },
      { key: "gamma", label: "Gamma", type: "select", options: ["scale", "auto"], value: "scale", hint: "Seberapa jauh pengaruh satu titik data (rbf/poly)." },
      ...(task === "Regresi" ? [{ key: "epsilon", label: "Epsilon (lebar tabung ε)", type: "select", options: [0.01, 0.1, 0.5, 1], value: 0.1, hint: "Error di dalam tabung ε tidak dihitung." }] : [])],
    "Random Forest": [
      { key: "n_estimators", label: "Jumlah pohon", type: "range", min: 10, max: 300, step: 10, value: 100 },
      { ...DEPTH, value: 0 }],
  }[algo];
}

function guessTask(target) {
  const info = S.summary.column_info.find(c => c.Kolom === target);
  return info.Tipe === "Numerik" && info["Variasi nilai"] > 10 ? "Regresi" : "Klasifikasi";
}

function initSupCfg() {
  const cols = S.summary.columns;
  const target = cols[cols.length - 1];
  const task = guessTask(target);
  const algo = SUP_ALGOS[task][0][0];
  S.sup = { target, task, features: cols.filter(c => c !== target), algo, params: defaults(supParams(algo, task)), test_size: 0.2, seed: 42 };
}

const splitInfo = t => `${Math.round(t * 100)}% testing, ${Math.round((1 - t) * 100)}% training.`;

function renderSup() {
  const body = $("#sup-body");
  if (!needData(body)) return;
  if (!S.sup) initSupCfg();
  const c = S.sup, cols = S.summary.columns;
  const targetIsNum = S.summary.numeric_cols.includes(c.target);
  body.innerHTML = `
    <div class="card settings" id="sup-settings">
      <div class="block">
        <h3><span class="n">1</span>Variabel target & fitur</h3>
        <div class="row">
          <div><label class="f" for="sup-target">Variabel target (y)</label>
            <select id="sup-target">${cols.map(col => `<option ${col === c.target ? "selected" : ""}>${esc(col)}</option>`).join("")}</select>
            <span class="hint">Kolom yang ingin diprediksi.</span></div>
          <div><label class="f">Jenis kasus</label>
            <div class="seg" id="sup-task">${["Klasifikasi", "Regresi"].map(t => `<button data-task="${t}" class="${t === c.task ? "on" : ""}" ${t === "Regresi" && !targetIsNum ? "disabled title='Target harus numerik'" : ""}>${t}</button>`).join("")}</div>
            <span class="hint">Ditebak otomatis: target kategorik / ≤10 nilai unik → klasifikasi.</span></div>
        </div>
        <br><label class="f">Fitur (X) · <span id="sup-fcount">${c.features.length}</span> dipilih</label>
        <div class="mini-links"><button class="linkbtn" data-all="1">pilih semua</button><button class="linkbtn" data-all="0">kosongkan</button></div>
        <div class="pickers" id="sup-features">${cols.map(col => `<button class="pick ${c.features.includes(col) ? "on" : ""}" data-feat="${esc(col)}" ${col === c.target ? "disabled" : ""}>${esc(col)}</button>`).join("")}</div>
        <span class="hint">Kolom kategorik otomatis di-one-hot encode, kolom numerik distandardisasi.</span>
      </div>
      <div class="block">
        <h3><span class="n">2</span>Algoritma & parameter</h3>
        <div class="algos" id="sup-algos">${SUP_ALGOS[c.task].map(([a, d]) => `<button class="algo ${a === c.algo ? "on" : ""}" data-algo="${a}"><b>${a}</b><small>${d}</small></button>`).join("")}</div>
        <br><div class="row" id="sup-params">${supParams(c.algo, c.task).map(d => paramInput(d, c.params[d.key], "sup")).join("")}</div>
        ${c.algo !== "Regresi Linear" ? `<br><button class="btn small" id="sup-tune-btn">${icon("search", 20)} Cari parameter terbaik</button><div id="sup-tune"></div>` : ""}
      </div>
      <div class="block">
        <h3><span class="n">3</span>Pembagian data</h3>
        <div class="row">
          <div><label class="f" for="sup-test">Proporsi data testing (%)</label>
            <input type="number" class="range-num" id="sup-test-v" min="10" max="50" step="1" value="${Math.round(c.test_size * 100)}" aria-label="Ketik persen data testing (10 sampai 50)" title="Bisa diketik, 10 sampai 50">
            <input type="range" id="sup-test" min="10" max="50" step="5" value="${Math.round(c.test_size * 100)}">
            <span class="hint" id="sup-test-info">${splitInfo(c.test_size)}</span></div>
          <div><label class="f" for="sup-seed">Random state (seed)</label><input type="number" id="sup-seed" value="${c.seed}" min="0">
            <span class="hint">Seed sama = pembagian data & hasil sama setiap dijalankan.</span></div>
        </div>
      </div>
      <div class="run-row"><span class="status" id="sup-status"></span><button class="btn primary" id="sup-run">Jalankan ulang ✦</button></div>
    </div>
    <div class="results" id="sup-results"></div>`;
  bindSup();
  if (S.supResult) showSupResult(); else runSup();
}

function bindSup() {
  const c = S.sup;
  $("#sup-target").onchange = e => {
    c.target = e.target.value;
    c.task = guessTask(c.target);
    c.features = S.summary.columns.filter(col => col !== c.target);
    c.algo = SUP_ALGOS[c.task][0][0];
    c.params = defaults(supParams(c.algo, c.task));
    rerenderSup();
  };
  $("#sup-task").onclick = e => {
    const t = e.target.closest("[data-task]");
    if (!t || t.disabled || t.dataset.task === c.task) return;
    c.task = t.dataset.task;
    const sameName = SUP_ALGOS[c.task].find(([a]) => a === c.algo);
    c.algo = sameName ? c.algo : SUP_ALGOS[c.task][0][0];
    c.params = defaults(supParams(c.algo, c.task));
    rerenderSup();
  };
  $("#sup-features").onclick = e => {
    const b = e.target.closest("[data-feat]");
    if (!b || b.disabled) return;
    const f = b.dataset.feat;
    c.features = c.features.includes(f) ? c.features.filter(x => x !== f) : [...c.features, f];
    b.classList.toggle("on");
    $("#sup-fcount").textContent = c.features.length;
    scheduleSup();
  };
  $$("#sup-settings [data-all]").forEach(b => b.onclick = () => {
    c.features = b.dataset.all === "1" ? S.summary.columns.filter(col => col !== c.target) : [];
    rerenderSup();
  });
  $("#sup-algos").onclick = e => {
    const b = e.target.closest("[data-algo]");
    if (!b || b.dataset.algo === c.algo) return;
    c.algo = b.dataset.algo;
    c.params = defaults(supParams(c.algo, c.task));
    rerenderSup();
  };
  const defs = supParams(c.algo, c.task);
  $$("#sup-params [data-param]").forEach(el => el.addEventListener("input", () => {
    const def = defs.find(d => d.key === el.dataset.param);
    c.params[def.key] = readParam(el, def);
    const v = $(`#sup-${def.key}-v`);
    if (v) v.value = el.value;
    scheduleSup();
  }));
  defs.filter(d => d.type === "range").forEach(def =>
    bindNumber($(`#sup-${def.key}-v`), $(`#sup-${def.key}`), def, v => { c.params[def.key] = v; scheduleSup(); }));
  const setTest = pct => {
    c.test_size = pct / 100;
    $("#sup-test-info").textContent = splitInfo(c.test_size);
    scheduleSup();
  };
  $("#sup-test").oninput = e => { $("#sup-test-v").value = e.target.value; setTest(+e.target.value); };
  bindNumber($("#sup-test-v"), $("#sup-test"), { min: 10, max: 50, step: 1 }, setTest);
  $("#sup-seed").onchange = e => { c.seed = Math.max(0, parseInt(e.target.value) || 0); scheduleSup(); };
  $("#sup-run").onclick = runSup;
  if ($("#sup-tune-btn")) $("#sup-tune-btn").onclick = runTune;
}

// cari parameter terbaik (cross-validation di data train)
async function runTune() {
  const c = S.sup, box = $("#sup-tune");
  if (!c.features.length) return;
  box.innerHTML = `<p>Mencoba beberapa nilai dengan cross-validation ${loadingDots}</p>`;
  try {
    const r = await api("/api/supervised/tune", S.file, c);
    if (r.algo !== c.algo) return;
    const old = S.supResult;
    const before = { value: c.params[r.param], score: old && old.algo === r.algo && old.task === c.task ? old.metrics[r.metric] : null };
    c.params[r.param] = r.best;
    const y = window.scrollY;
    renderSup();
    window.scrollTo(0, y);
    showTune(r, before);
    await runSup();
    const res = S.supResult;
    if (res && res.algo === r.algo && $("#sup-tune-score"))
      $("#sup-tune-score").innerHTML = before.score == null ? `<b>${fmt(res.metrics[r.metric])}</b>` : `${fmt(before.score)} → <b>${fmt(res.metrics[r.metric])}</b>`;
  } catch (err) { box.innerHTML = `<div class="alert">${icon("warn")}${esc(err.message)}</div>`; }
}

function showTune(r, before) {
  const lbl = v => r.param === "max_depth" && v === 0 ? "tanpa batas" : String(v);
  const best = r.rows.find(x => x.nilai === r.best);
  const field = $(`#sup-${r.param}`);
  if (field) field.closest("div").classList.add("tuned");
  $("#sup-tune").innerHTML = `<br><div class="chart" id="sup-tune-chart"></div>
    <div class="tune-note">
      <p><b>${esc(r.param)}: ${lbl(before.value)} → ${lbl(r.best)}</b> · ${r.metric} test: <span id="sup-tune-score">${loadingDots}</span></p>
      <p class="hint">Skor CV ${fmt(best.cv)} dihitung di data train (${r.folds}-fold), skor test biasanya sedikit lebih rendah.</p>
      ${r.notes.map(n => `<p class="hint">${esc(n)}</p>`).join("")}
    </div>`;
  Charts.tune("sup-tune-chart", r, lbl);
  Anim.pop("#sup-tune .chart");
}

function rerenderSup() {
  const y = window.scrollY;
  renderSup();
  window.scrollTo(0, y);
  scheduleSup();
}

let supTimer = null, supReq = 0;
function scheduleSup() { clearTimeout(supTimer); supTimer = setTimeout(runSup, 550); }

async function runSup() {
  const c = S.sup, status = $("#sup-status");
  if (!c.features.length) { status.innerHTML = `<span class="inline-ico">${icon("warn", 20)}Pilih minimal satu fitur dulu.</span>`; return; }
  const req = ++supReq;
  status.innerHTML = `Melatih model ${loadingDots}`;
  try {
    const res = await api("/api/supervised", S.file, c);
    if (req !== supReq) return; // abaikan hasil lama
    S.supResult = res;
    status.innerHTML = `<span class="inline-ico">${icon("check", 20)}Hasil diperbarui</span>`;
    showSupResult(true);
  } catch (err) {
    if (req !== supReq) return;
    status.innerHTML = "";
    $("#sup-results").innerHTML = `<div class="alert">${icon("warn")}${esc(err.message)}</div>`;
  }
}

function showSupResult(animate) {
  renderSupResult($("#sup-results"), S.supResult, "sp");
  if (animate) Anim.pop("#sup-results .stat, #sup-results .chart", { y: 24 });
}

// dipakai juga di halaman hasil
function renderSupResult(box, r, px) {
  const isClf = r.task === "Klasifikasi";
  const M = r.metrics;
  const metricCards = isClf ? [
    ["Akurasi", fmt(M["Akurasi"]), "proporsi prediksi benar"],
    ["Presisi", fmt(M["Presisi (weighted)"]), "weighted: dari yang diprediksi kelas X, berapa yang benar"],
    ["Recall", fmt(M["Recall (weighted)"]), "weighted: dari kelas X asli, berapa yang tertangkap"],
    ["F1-score", fmt(M["F1-score (weighted)"]), "rata-rata harmonik presisi & recall"],
    ["Data train / test", `${r.n_train}/${r.n_test}`, "jumlah baris"],
  ] : [
    ["R²", fmt(M["R²"]), "proporsi variasi y yang dijelaskan (1 = sempurna)"],
    ["MAE", fmt(M["MAE"]), "rata-rata |aktual − prediksi|"],
    ["RMSE", fmt(M["RMSE"]), "akar rata-rata kuadrat error"],
    ["R² data train", fmt(M["R² data train"]), "bandingkan dengan R² test"],
    ["Data train / test", `${r.n_train}/${r.n_test}`, "jumlah baris"],
  ];
  const warnings = [...r.notes];
  if (!isClf && M["R² data train"] - M["R²"] > 0.15) warnings.push("R² train jauh di atas R² test: indikasi overfitting. Coba kurangi kedalaman pohon, naikkan k, atau turunkan degree.");
  if (isClf && M["Akurasi"] === 1) warnings.push("Akurasi 100%: pastikan tidak ada fitur yang 'membocorkan' target (mis. ID atau turunan target).");

  const charts = isClf ? [`${px}-cm`, r.roc ? `${px}-roc` : null, r.importance ? `${px}-imp` : null] : [`${px}-avp`, `${px}-res`, r.importance ? `${px}-imp` : null];
  const ids = charts.filter(Boolean);

  box.innerHTML = `
    ${resHead("sparkle", `${esc(r.algo)} · ${r.task}`, `Target: <b>${esc(r.target)}</b> · ${r.features.length} fitur · metrik dihitung pada data test`)}
    ${stats(metricCards)}
    ${warnings.map(w => `<div class="alert info">${icon("bulb")}${esc(w)}</div>`).join("")}
    ${resHead("chart", "Visualisasi")}
    <div class="grid-2">${ids.map((id, i) => `<div class="chart" id="${id}" ${ids.length % 2 && i === ids.length - 1 ? 'style="grid-column:1/-1"' : ""}></div>`).join("")}</div>
    ${!r.importance ? `<p class="hint">${esc(r.algo)} tidak punya koefisien / feature importance per fitur asli, jadi grafik pentingnya fitur tidak ditampilkan.</p>` : ""}
    ${isClf ? `${resHead("list", "Laporan per kelas", "precision, recall, f1-score, dan support (jumlah data) tiap kelas")}${table(r.report)}` : ""}
    ${resHead("orb", "Hasil prediksi (data test)", `Menampilkan ${Math.min(100, r.n_test)} dari ${r.n_test} baris. File CSV berisi semuanya.`)}
    ${table(r.predictions_preview)}
    <div class="download-bar"><div><h3 class="inline-ico">${icon("save", 30)}Unduh hasil prediksi</h3><span>CSV berisi fitur, nilai aktual, dan prediksi untuk seluruh data test.</span></div>
      <button class="btn purple" id="${px}-dl">Download CSV ↓</button></div>
    <br><div class="note"><b class="inline-ico">${icon("note")}Catatan metodologi</b><ul>
      <li>Data dibagi menjadi train & test${isClf ? " secara <i>stratified</i> (proporsi kelas dijaga)" : ""} dengan seed tetap.</li>
      <li>Preprocessing dalam <i>pipeline</i>: missing numerik diisi median lalu distandardisasi, kategorik diisi modus lalu one-hot. Semua di-<i>fit</i> hanya di data train agar tidak terjadi data leakage.</li>
      <li>Model dilatih di data train, semua metrik di atas dihitung di data test yang belum pernah dilihat model.</li></ul></div>`;

  if (isClf) {
    Charts.confusion(`${px}-cm`, r.labels, r.confusion);
    if (r.roc) Charts.roc(`${px}-roc`, r.roc);
  } else {
    Charts.actualVsPred(`${px}-avp`, r.scatter, r.target);
    Charts.residual(`${px}-res`, r.scatter);
  }
  if (r.importance) Charts.importance(`${px}-imp`, r.importance);
  $(`#${px}-dl`).onclick = () => downloadCSV(r.predictions_csv, `prediksi_${r.algo.replace(/\W+/g, "_").toLowerCase()}.csv`);
}

// unsupervised learning
const UNS_ALGOS = [
  ["K-Means", "Dasar", "Partisi berbasis centroid, cluster cenderung bulat"],
  ["Hierarchical (Agglomerative)", "Advanced", "Gabungkan data bertahap jadi pohon (dendrogram)"],
  ["DBSCAN", "Advanced", "Berbasis kepadatan, bentuk bebas, deteksi noise"],
  ["Gaussian Mixture Model", "Advanced", "Model probabilistik, soft clustering"],
];
const K = { key: "k", label: "Jumlah cluster (k)", type: "range", min: 2, max: 50, step: 1, value: 3 };
const UNS_PARAMS = {
  "K-Means": [K, { key: "n_init", label: "Jumlah inisialisasi (n_init)", type: "range", min: 1, max: 50, step: 1, value: 10, hint: "K-Means diulang dengan centroid awal berbeda, diambil hasil terbaik." }],
  "Hierarchical (Agglomerative)": [K, { key: "linkage", label: "Metode linkage", type: "select", options: ["ward", "complete", "average", "single"], value: "ward",
    hint: "ward: minimkan varians dalam cluster · complete: jarak terjauh · average: rata-rata · single: jarak terdekat." }],
  "DBSCAN": [
    { key: "eps", label: "Radius tetangga (eps)", type: "range", min: 0.05, max: 5, step: 0.05, value: 0.5, hint: "Pakai tombol 'Bantu pilih eps' untuk melihat grafik k-distance." },
    { key: "min_samples", label: "Minimal titik (min_samples)", type: "range", min: 2, max: 50, step: 1, value: 5, hint: "Jumlah tetangga minimum agar sebuah titik jadi core point." }],
  "Gaussian Mixture Model": [{ ...K, label: "Jumlah komponen (k)" }, { key: "covariance_type", label: "Tipe kovarians", type: "select", options: ["full", "tied", "diag", "spherical"], value: "full",
    hint: "full = tiap cluster boleh punya bentuk & orientasi elips sendiri." }],
};

function initUnsCfg() {
  const algo = "K-Means";
  S.uns = { features: [...S.summary.numeric_cols], scale: true, algo, params: defaults(UNS_PARAMS[algo]) };
}

function renderUns() {
  const body = $("#uns-body");
  if (!needData(body)) return;
  if (!S.summary.numeric_cols.length) { body.innerHTML = `<div class="alert">${icon("warn")}Dataset ini tidak punya kolom numerik, jadi tidak bisa di-clustering.</div>`; return; }
  if (!S.uns) initUnsCfg();
  const c = S.uns;
  body.innerHTML = `
    <div class="card settings" id="uns-settings">
      <div class="block">
        <h3><span class="n">1</span>Fitur untuk clustering</h3>
        <div class="mini-links"><button class="linkbtn" data-all="1">pilih semua</button><button class="linkbtn" data-all="0">kosongkan</button></div>
        <div class="pickers" id="uns-features">${S.summary.columns.map(col => {
          const num = S.summary.numeric_cols.includes(col);
          return `<button class="pick ${c.features.includes(col) ? "on" : ""}" data-feat="${esc(col)}" ${num ? "" : "disabled title='Bukan numerik'"}>${esc(col)}</button>`;
        }).join("")}</div>
        <span class="hint">Hanya kolom numerik (clustering di sini memakai jarak Euclidean). Missing value diisi median.</span><br>
        <label class="switch"><input type="checkbox" id="uns-scale" ${c.scale ? "checked" : ""}> Standardisasi fitur (z-score), disarankan agar fitur bersatuan besar tidak mendominasi jarak</label>
      </div>
      <div class="block">
        <h3><span class="n">2</span>Algoritma & parameter</h3>
        <div class="algos" id="uns-algos">${UNS_ALGOS.map(([a, lvl, d]) => `<button class="algo ${a === c.algo ? "on" : ""}" data-algo="${a}"><b>${a}</b><small>${lvl} · ${d}</small></button>`).join("")}</div>
        <br><div class="row" id="uns-params">${UNS_PARAMS[c.algo].map(d => paramInput(d, c.params[d.key], "uns")).join("")}</div>
        <br><button class="btn small" id="uns-helper-btn">${icon("search", 20)} ${c.algo === "DBSCAN" ? "Bantu pilih eps (k-distance)" : "Bantu pilih k (silhouette" + (c.algo === "K-Means" ? " & elbow)" : c.algo === "Gaussian Mixture Model" ? " & BIC)" : ")")}</button>
        <div id="uns-helper"></div>
      </div>
      <div class="run-row"><span class="status" id="uns-status"></span><button class="btn primary" id="uns-run">Jalankan ulang ✦</button></div>
    </div>
    <div class="results" id="uns-results"></div>`;
  bindUns();
  if (S.unsResult) showUnsResult(); else runUns();
}

function bindUns() {
  const c = S.uns;
  $("#uns-features").onclick = e => {
    const b = e.target.closest("[data-feat]");
    if (!b || b.disabled) return;
    const f = b.dataset.feat;
    c.features = c.features.includes(f) ? c.features.filter(x => x !== f) : [...c.features, f];
    b.classList.toggle("on");
    scheduleUns();
  };
  $$("#uns-settings [data-all]").forEach(b => b.onclick = () => {
    c.features = b.dataset.all === "1" ? [...S.summary.numeric_cols] : [];
    rerenderUns();
  });
  $("#uns-scale").onchange = e => { c.scale = e.target.checked; scheduleUns(); };
  $("#uns-algos").onclick = e => {
    const b = e.target.closest("[data-algo]");
    if (!b || b.dataset.algo === c.algo) return;
    const oldK = c.params.k;
    c.algo = b.dataset.algo;
    c.params = defaults(UNS_PARAMS[c.algo]);
    if (oldK && "k" in c.params) c.params.k = oldK;
    rerenderUns();
  };
  const defs = UNS_PARAMS[c.algo];
  $$("#uns-params [data-param]").forEach(el => el.addEventListener("input", () => {
    const def = defs.find(d => d.key === el.dataset.param);
    c.params[def.key] = readParam(el, def);
    const v = $(`#uns-${def.key}-v`);
    if (v) v.value = el.value;
    scheduleUns();
  }));
  defs.filter(d => d.type === "range").forEach(def =>
    bindNumber($(`#uns-${def.key}-v`), $(`#uns-${def.key}`), def, v => { c.params[def.key] = v; scheduleUns(); }));
  $("#uns-run").onclick = runUns;
  $("#uns-helper-btn").onclick = runHelper;
}

function rerenderUns() {
  const y = window.scrollY;
  renderUns();
  window.scrollTo(0, y);
  scheduleUns();
}

async function runHelper() {
  const c = S.uns, box = $("#uns-helper");
  if (!c.features.length) return;
  box.innerHTML = `<p>Menghitung ${loadingDots}</p>`;
  try {
    if (c.algo === "DBSCAN") {
      const r = await api("/api/k-distance", S.file, c);
      box.innerHTML = `<br><div class="chart" id="uns-helper-chart"></div><p class="hint">Cari titik "siku" (kurva mulai naik tajam). Nilai jarak di titik itu adalah kandidat eps yang bagus.</p>`;
      Charts.kDistance("uns-helper-chart", r.distances, c.params.min_samples);
    } else {
      const rows = await api("/api/k-scan", S.file, c);
      const best = rows.reduce((a, b) => (b.Silhouette ?? -1) > (a.Silhouette ?? -1) ? b : a);
      box.innerHTML = `<br><div class="chart" id="uns-helper-chart"></div><p class="hint">Silhouette tertinggi di <b>k = ${best.k}</b> (${fmt(best.Silhouette)}). ${c.algo === "K-Means" ? "Bandingkan juga dengan 'siku' pada inertia." : c.algo === "Gaussian Mixture Model" ? "BIC terendah juga menandakan k yang baik." : ""}</p>`;
      Charts.kScan("uns-helper-chart", rows, c.algo);
    }
    Anim.pop("#uns-helper .chart");
  } catch (err) { box.innerHTML = `<div class="alert">${icon("warn")}${esc(err.message)}</div>`; }
}

let unsTimer = null, unsReq = 0;
function scheduleUns() { clearTimeout(unsTimer); unsTimer = setTimeout(runUns, 550); }

async function runUns() {
  const c = S.uns, status = $("#uns-status");
  if (!c.features.length) { status.innerHTML = `<span class="inline-ico">${icon("warn", 20)}Pilih minimal satu fitur dulu.</span>`; return; }
  const req = ++unsReq;
  status.innerHTML = `Mengelompokkan data ${loadingDots}`;
  try {
    const res = await api("/api/unsupervised", S.file, c);
    if (req !== unsReq) return;
    S.unsResult = res;
    status.innerHTML = `<span class="inline-ico">${icon("check", 20)}Hasil diperbarui</span>`;
    showUnsResult(true);
  } catch (err) {
    if (req !== unsReq) return;
    status.innerHTML = "";
    $("#uns-results").innerHTML = `<div class="alert">${icon("warn")}${esc(err.message)}</div>`;
  }
}

function showUnsResult(animate) {
  renderUnsResult($("#uns-results"), S.unsResult, "us");
  if (animate) Anim.pop("#uns-results .stat, #uns-results .chart", { y: 24 });
}

function renderUnsResult(box, r, px) {
  const m = r.metrics;
  const cards = [
    ["Jumlah cluster", fmt(m.n_clusters), r.algo === "DBSCAN" ? "ditemukan otomatis" : "sesuai parameter"],
    ["Silhouette", fmt(m.silhouette), "−1 s.d. 1, makin tinggi makin baik"],
    ["Davies-Bouldin", fmt(m.davies_bouldin), "≥ 0, makin rendah makin baik"],
    ["Calinski-Harabasz", fmt(m.calinski_harabasz, 1), "makin tinggi makin baik"],
  ];
  if (r.algo === "DBSCAN") cards.push(["Noise", fmt(m.n_noise), "titik yang tidak masuk cluster mana pun"]);
  if (r.bic !== null) cards.push(["BIC / AIC", `${fmt(r.bic, 0)}`, `AIC ${fmt(r.aic, 0)} · makin rendah makin baik`]);
  const warn = m.silhouette === null
    ? `<div class="alert info">${icon("bulb")}Metrik butuh minimal 2 cluster (tanpa noise). ${r.algo === "DBSCAN" ? "Coba ubah eps atau min_samples." : ""}</div>` : "";

  box.innerHTML = `
    ${resHead("sparkle", esc(r.algo), `${r.features.length} fitur: ${r.features.map(esc).join(", ")}`)}
    ${stats(cards)}${warn}
    ${resHead("chart", "Visualisasi clustering")}
    <div class="grid-2">
      <div class="chart" id="${px}-pca"></div>
      <div class="chart" id="${px}-size"></div>
      <div class="chart" id="${px}-prof" style="grid-column:1/-1"></div>
      ${r.dendrogram ? `<div class="chart" id="${px}-dendro" style="grid-column:1/-1"></div>` : ""}
    </div>
    <p class="hint">Profil cluster: angka = rata-rata asli tiap fitur, warna = z-score (merah muda di atas rata-rata keseluruhan, hijau di bawah).</p>
    ${resHead("tag", "Keanggotaan cluster", `Menampilkan 100 baris pertama. File CSV berisi seluruh data + kolom cluster${r.algo === "Gaussian Mixture Model" ? " + probabilitas keanggotaan" : ""}.`)}
    ${table(r.assignments_preview)}
    <div class="download-bar"><div><h3 class="inline-ico">${icon("save", 30)}Unduh hasil clustering</h3><span>CSV berisi dataset asli ditambah label cluster tiap baris.</span></div>
      <button class="btn purple" id="${px}-dl">Download CSV ↓</button></div>
    <br><div class="note"><b class="inline-ico">${icon("note")}Cara membaca metrik</b><ul>
      <li><b>Silhouette</b>: seberapa dekat tiap titik dengan cluster-nya dibanding cluster tetangga.</li>
      <li><b>Davies-Bouldin</b>: rasio sebaran dalam cluster terhadap jarak antar-cluster.</li>
      <li><b>Calinski-Harabasz</b>: rasio varians antar-cluster terhadap varians dalam cluster.</li>
      ${r.algo === "DBSCAN" ? "<li>Titik <b>noise</b> DBSCAN tidak ikut dihitung dalam metrik.</li>" : ""}
      ${r.bic !== null ? "<li><b>BIC/AIC</b> (khusus GMM): keseimbangan kecocokan model vs jumlah parameter.</li>" : ""}
      <li>Grafik sebaran memakai PCA (2 komponen utama) hanya untuk visualisasi; clustering dilakukan di semua fitur terpilih.</li></ul></div>`;

  Charts.pcaScatter(`${px}-pca`, r.pca);
  Charts.sizes(`${px}-size`, r.sizes);
  Charts.profile(`${px}-prof`, r.profile);
  if (r.dendrogram) Charts.dendrogram(`${px}-dendro`, r.dendrogram);
  $(`#${px}-dl`).onclick = () => downloadCSV(r.assignments_csv, `cluster_${r.algo.split(" ")[0].toLowerCase()}.csv`);
}

// halaman hasil
function renderResults() {
  const body = $("#results-body");
  if (!needData(body)) return;
  if (!S.supResult && !S.unsResult) {
    body.innerHTML = `<div class="card empty"><div class="big-ico">${icon("ghost", 64)}</div><h3>Belum ada analisis yang dijalankan</h3>
      <p>Jalankan supervised atau unsupervised learning dulu, hasilnya akan terkumpul di sini.</p>
      <a class="btn" href="#supervised">${icon("target")} Supervised</a> <a class="btn" href="#unsupervised">${icon("bubbles")} Unsupervised</a></div>`;
    return;
  }
  body.innerHTML = `<div id="r-sup"></div><div id="r-uns"></div>`;
  if (S.supResult) renderSupResult($("#r-sup"), S.supResult, "rs");
  else $("#r-sup").innerHTML = `<div class="alert info">${icon("bulb")}Belum ada hasil supervised. <a href="#supervised">Jalankan sekarang →</a></div>`;
  if (S.unsResult) { $("#r-uns").innerHTML = "<br><br>"; const d = document.createElement("div"); $("#r-uns").appendChild(d); renderUnsResult(d, S.unsResult, "ru"); }
  else $("#r-uns").innerHTML = `<br><div class="alert info">${icon("bulb")}Belum ada hasil clustering. <a href="#unsupervised">Jalankan sekarang →</a></div>`;
}

// mulai
async function boot() {
  try { S.limits = await (await fetch("/api/limits")).json(); } catch { /* pakai nilai default */ }
  hydrateIcons();
  renderSteppers();
  updateSideData();
  initHome();
  initUpload();
  const start = location.hash.slice(1);
  navigate(ROUTES.includes(start) ? start : "home", true);
}
boot();
