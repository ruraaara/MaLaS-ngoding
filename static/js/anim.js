// ==========================================================
// Lapisan animasi (GSAP + ScrollTrigger).
// Semua fungsi aman dipanggil walau GSAP gagal dimuat:
// aplikasi tetap jalan, hanya tanpa animasi.
// ==========================================================
const Anim = (() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ok = !!window.gsap && !reduced;
  if (ok && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  let homeDone = false;

  // Pecah judul hero jadi per huruf supaya bisa dianimasikan satu-satu
  function splitTitle() {
    document.querySelectorAll("#hero-title span").forEach(line => {
      line.innerHTML = [...line.textContent].map(c => `<span class="char">${c}</span>`).join("");
    });
  }

  function intro() {
    if (!ok) return;
    const tl = gsap.timeline({ defaults: { ease: "back.out(2)" } });
    tl.from("#hero-title .char", { y: 90, rotate: () => gsap.utils.random(-25, 25), opacity: 0, duration: .7, stagger: .045 })
      .from(".hero-pop", { y: 30, opacity: 0, duration: .5, stagger: .1 }, "-=.5")
      .from(".hero-visual .blob", { scale: 0, rotate: -40, duration: .9 }, 0.2)
      .from("#mascot", { y: 120, scale: .6, opacity: 0, duration: .9, ease: "elastic.out(1, .55)" }, 0.5)
      .from(".hero-visual .sticker", { scale: 0, opacity: 0, duration: .5, stagger: .12 }, 0.9)
      .from(".hero-visual .sparkle", { scale: 0, rotate: 180, duration: .6, stagger: .1 }, 1);

    // gerakan "idle" yang terus berulang
    gsap.to("#mascot", { y: -14, duration: 2.2, yoyo: true, repeat: -1, ease: "sine.inOut" });
    gsap.to(".hero-visual .blob", { rotate: 8, borderRadius: "55% 45% 48% 52% / 45% 55% 45% 55%", duration: 5, yoyo: true, repeat: -1, ease: "sine.inOut" });
    gsap.to(".hero-visual .ring", { rotate: 360, duration: 40, repeat: -1, ease: "none" });
    gsap.to(".hero-visual .sparkle", { rotate: 360, duration: 6, repeat: -1, ease: "none" });
    gsap.utils.toArray(".hero-visual .sticker").forEach((s, i) =>
      gsap.to(s, { y: i % 2 ? 10 : -10, duration: 1.6 + i * .3, yoyo: true, repeat: -1, ease: "sine.inOut" }));
    gsap.to("#ear-l", { rotate: -8, transformOrigin: "60% 100%", duration: .25, yoyo: true, repeat: 1, repeatDelay: 0, delay: 2.5, repeatRefresh: true,
      onComplete() { gsap.delayedCall(3, () => this.restart(true)); } });
    gsap.to(".mascot .eye", { scaleY: .1, transformOrigin: "50% 50%", duration: .09, yoyo: true, repeat: 1, repeatDelay: .05, delay: 2,
      onComplete() { gsap.delayedCall(gsap.utils.random(2, 4), () => this.restart(true)); } });
    gsap.from("#laptop .bar", { scaleY: 0, transformOrigin: "50% 100%", duration: .6, stagger: .12, repeat: -1, repeatDelay: 2.5, yoyo: true, ease: "back.out(2)" });

    // parallax kecil mengikuti mouse
    const hv = document.getElementById("hero-visual");
    window.addEventListener("mousemove", e => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      gsap.to(hv.querySelectorAll(".sticker"), { x: x * 30, duration: .8, ease: "power2.out" });
      gsap.to("#mascot svg", { x: x * 14, y: y * 10, rotate: x * 4, duration: .8, ease: "power2.out" });
    });
  }

  function scrollReveals() {
    if (!ok || !window.ScrollTrigger) return;
    gsap.from(".feat", { scrollTrigger: { trigger: ".feat-grid", start: "top 80%" },
      y: 100, rotate: () => gsap.utils.random(-8, 8), opacity: 0, duration: .8, stagger: .12, ease: "back.out(1.6)" });
    gsap.utils.toArray(".reveal").forEach(el => gsap.from(el, {
      scrollTrigger: { trigger: el, start: "top 85%" }, y: 50, opacity: 0, duration: .7, ease: "power3.out" }));
    gsap.from(".member", { scrollTrigger: { trigger: "#carousel", start: "top 80%" },
      x: 160, opacity: 0, rotate: 6, duration: .8, stagger: .1, ease: "back.out(1.4)" });
    gsap.from("#cta", { scrollTrigger: { trigger: "#cta", start: "top 85%" }, scale: .85, rotate: -2, opacity: 0, duration: .9, ease: "elastic.out(1, .6)" });
    gsap.to(".scroll-cue", { scrollTrigger: { trigger: ".hero", start: "top top", end: "20% top", scrub: true }, opacity: 0 });
    gsap.to(".marquee", { scrollTrigger: { trigger: ".marquee", scrub: true }, rotate: 1.5 });
  }

  function home() {
    if (homeDone) { if (ok && window.ScrollTrigger) ScrollTrigger.refresh(); return; }
    homeDone = true;
    splitTitle();
    intro();
    scrollReveals();
  }

  // Transisi tirai saat pindah halaman
  function transition(swap) {
    if (!ok) { swap(); return; }
    const tl = gsap.timeline();
    tl.set("#curtain", { transformOrigin: "bottom" })
      .to("#curtain", { scaleY: 1, duration: .38, ease: "power3.in" })
      .to("#curtain span", { opacity: 1, rotate: 180, scale: 1.4, duration: .25 }, "-=.1")
      .add(() => { swap(); window.scrollTo(0, 0); })
      .set("#curtain", { transformOrigin: "top" })
      .to("#curtain span", { opacity: 0, duration: .15 })
      .to("#curtain", { scaleY: 0, duration: .45, ease: "power3.out" });
  }

  // Munculkan elemen baru (kartu hasil, grafik, dll) dengan efek "pop"
  function pop(targets, opts = {}) {
    if (!ok) return;
    gsap.from(targets, Object.assign({ y: 40, opacity: 0, scale: .96, duration: .6, stagger: .08, ease: "back.out(1.7)", clearProps: "transform,opacity" }, opts));
  }

  function enterPage(view) {
    if (!ok) return;
    gsap.from(view.querySelectorAll(".stepper, .page-title, .page-desc, .chips, .dropzone, .samples, .card"),
      { y: 40, opacity: 0, duration: .6, stagger: .07, ease: "back.out(1.6)", clearProps: "transform,opacity", delay: .25 });
  }

  return { ok, home, transition, pop, enterPage };
})();
