// data anggota kelompok (ganti nama, NIM, dan tugas dengan data asli)
// foto: isi path gambar, mis. "/static/img/anggota1.jpg", atau kosongkan
const TEAM = [
  {
    nama: "Anggota 1", nim: "NIM 0000000001", foto: "",
    arcana: "The Leader", angka: "I", emblem: "crown", warna: "lav",
    peran: "Ketua & Integrasi",
    deskripsi: "Mengatur pembagian kerja dan jadwal, menyatukan modul backend dengan halaman web, serta memastikan semua fitur wajib terpenuhi.",
    tugas: ["Koordinasi tim & timeline", "Integrasi API FastAPI (main.py)", "Review kode & pengujian akhir"],
  },
  {
    nama: "Anggota 2", nim: "NIM 0000000002", foto: "",
    arcana: "The Oracle", angka: "II", emblem: "orb", warna: "mint",
    peran: "Supervised Learning",
    deskripsi: "Membangun pipeline klasifikasi dan regresi, dari preprocessing sampai metrik evaluasi di data test.",
    tugas: ["Logistic/Linear Regression & KNN", "Decision Tree & Random Forest", "Metrik, confusion matrix, ROC"],
  },
  {
    nama: "Anggota 3", nim: "NIM 0000000003", foto: "",
    arcana: "The Stars", angka: "III", emblem: "stars", warna: "pink",
    peran: "Unsupervised Learning",
    deskripsi: "Mengimplementasikan algoritma clustering dasar dan advanced, lengkap dengan metrik dan visualisasi cluster.",
    tugas: ["K-Means & Hierarchical", "DBSCAN & Gaussian Mixture", "Silhouette, DBI, CH, dendrogram"],
  },
  {
    nama: "Anggota 4", nim: "NIM 0000000004", foto: "",
    arcana: "The Artist", angka: "IV", emblem: "palette", warna: "sun",
    peran: "UI/UX & Front-end",
    deskripsi: "Mendesain tampilan bertema vtuber-core, animasi GSAP, dan grafik interaktif supaya aplikasi enak dipakai.",
    tugas: ["Desain tema & ikon", "Animasi GSAP & transisi", "Grafik Plotly.js"],
  },
  {
    nama: "Anggota 5", nim: "NIM 0000000005", foto: "",
    arcana: "The Engineer", angka: "V", emblem: "rocket", warna: "peri",
    peran: "Data & Deployment",
    deskripsi: "Menyiapkan validasi upload dan dataset contoh, lalu men-deploy aplikasi supaya bisa diakses online.",
    tugas: ["Upload & validasi CSV", "Dataset contoh", "Deploy, README, repository"],
  },
];
