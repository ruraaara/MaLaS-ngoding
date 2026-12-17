// animasi GSAP; kalau GSAP gagal dimuat, aplikasi tetap jalan tanpa animasi
const Anim = (() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ok = !!window.gsap && !reduced;
  if (ok && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  let homeDone = false;

  function splitTitle() {
    document.querySelectorAll("#hero-title span").forEach(line => {
      line.innerHTML = [...line.textContent].map(c => `<span class="char">${c}</span>`).join("");
    });
  }

  function loop(fn, min, max) {
    const run = () => { fn(); gsap.delayedCall(gsap.utils.random(min, max), run); };
    gsap.delayedCall(gsap.utils.random(min, max), run);
  }

  function intro() {
    if (!ok) return;
    // animasi pembuka hero
    const tl = gsap.timeline({ defaults: { ease: "back.out(2)" } });
    tl.from("#hero-title .char", { y: 90, rotate: () => gsap.utils.random(-25, 25), opacity: 0, duration: .7, stagger: .045 })
      .from(".hero-pop", { y: 30, opacity: 0, duration: .5, stagger: .1 }, "-=.5")
      .from(".hero-visual .blob", { scale: 0, rotate: -40, duration: .9 }, .2)
      .from("#mascot", { y: 60, scale: .7, opacity: 0, duration: .9, ease: "elastic.out(1, .6)" }, .5)
      .from(".hero-visual .kpi", { scale: 0, opacity: 0, duration: .5, stagger: .12 }, .9)
      .from(".hero-visual .sparkle", { scale: 0, rotate: 180, duration: .6, stagger: .1 }, 1);

    // gerak santai yang berulang (wrapper terpisah supaya tidak bentrok dengan intro)
    gsap.to("#mascot-float", { y: -8, duration: 2, yoyo: true, repeat: -1, ease: "sine.inOut" });
    gsap.to(".hero-visual .blob", { rotate: 8, duration: 5, yoyo: true, repeat: -1, ease: "sine.inOut" });
    gsap.to(".hero-visual .ring", { rotate: 360, duration: 40, repeat: -1, ease: "none" });
    gsap.to(".hero-visual .sparkle", { rotate: 360, duration: 6, repeat: -1, ease: "none" });
    gsap.utils.toArray(".hero-visual .kpi").forEach((k, i) =>
      gsap.to(k, { y: i % 2 ? 5 : -5, duration: 1.8 + i * .25, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 1.5 }));
    gsap.from("#laptop .bar", { scaleY: 0, transformOrigin: "50% 100%", duration: .6, stagger: .12, repeat: -1, repeatDelay: 2.5, yoyo: true, ease: "back.out(2)" });

    // kedip & telinga goyang
    loop(() => gsap.to(".mascot .eye", { scaleY: .1, transformOrigin: "50% 50%", duration: .08, yoyo: true, repeat: 1 }), 2, 4.5);
    loop(() => gsap.to("#ear-l", { rotate: -8, transformOrigin: "60% 100%", duration: .15, yoyo: true, repeat: 3 }), 3, 6);

    // parallax kecil ikut mouse
    window.addEventListener("mousemove", e => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      gsap.to(".hero-visual .kpi", { x: x * 16, duration: .8, ease: "power2.out" });
      gsap.to("#mascot svg", { x: x * 10, y: y * 6, rotate: x * 3, duration: .8, ease: "power2.out" });
    });
  }

  function scrollReveals() {
    if (!ok || !window.ScrollTrigger) return;
    gsap.from(".feat", { scrollTrigger: { trigger: ".feat-grid", start: "top 85%" },
      y: 60, rotate: () => gsap.utils.random(-6, 6), opacity: 0, duration: .7, stagger: .1, ease: "back.out(1.6)" });
    gsap.utils.toArray(".reveal").forEach(el => gsap.from(el, {
      scrollTrigger: { trigger: el, start: "top 88%" }, y: 40, opacity: 0, duration: .6, ease: "power3.out" }));
    gsap.from("#deck", { scrollTrigger: { trigger: "#deck", start: "top 85%" }, y: 80, scale: .85, opacity: 0, duration: .9, ease: "back.out(1.5)" });
    gsap.from("#cta", { scrollTrigger: { trigger: "#cta", start: "top 88%" }, scale: .88, rotate: -2, opacity: 0, duration: .9, ease: "elastic.out(1, .6)" });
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

  // transisi tirai antarhalaman
  let curtainTl = null;
  function transition(swap) {
    if (!ok) { swap(); return; }
    // kalau transisi lama belum selesai (mis. tab ditinggal), tuntaskan dulu
    if (curtainTl && curtainTl.isActive()) curtainTl.progress(1);
    curtainTl = gsap.timeline()
      .set("#curtain", { transformOrigin: "bottom" })
      .to("#curtain", { scaleY: 1, duration: .38, ease: "power3.in" })
      .fromTo("#curtain span", { opacity: 0, rotate: 0, scale: .6 }, { opacity: 1, rotate: 180, scale: 1.4, duration: .35, ease: "back.out(2)" }, "-=.1")
      .add(() => { swap(); window.scrollTo(0, 0); })
      .set("#curtain", { transformOrigin: "top" })
      .to("#curtain span", { opacity: 0, rotate: 270, scale: .6, duration: .2 })
      .to("#curtain", { scaleY: 0, duration: .45, ease: "power3.out" });
  }

  // balik ke tab: tuntaskan transisi yang tertahan & hitung ulang posisi scroll
  if (ok) document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    if (curtainTl && curtainTl.isActive()) curtainTl.progress(1);
    if (window.ScrollTrigger) requestAnimationFrame(() => ScrollTrigger.refresh());
  });

  function pop(targets, opts = {}) {
    if (!ok) return;
    gsap.from(targets, { y: 40, opacity: 0, scale: .96, duration: .6, stagger: .08, ease: "back.out(1.7)", clearProps: "transform,opacity", ...opts });
  }

  function enterPage(view) {
    if (!ok) return;
    gsap.from(view.querySelectorAll(".stepper, .page-title, .page-desc, .chips, .dropzone, .samples, .card"),
      { y: 40, opacity: 0, duration: .6, stagger: .07, ease: "back.out(1.6)", clearProps: "transform,opacity", delay: .25 });
  }

  return { ok, home, transition, pop, enterPage };
})();
