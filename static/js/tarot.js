// tumpukan kartu tarot anggota tim (geser / swipe)
const EMBLEMS = {
  crown: `<path d="M22 82 16 38l24 20 20-30 20 30 24-20-6 44Z" fill="#FFD86B"/><rect x="20" y="82" width="80" height="14" rx="5" fill="#FFD86B"/>
    <circle cx="60" cy="62" r="7" fill="#FF8FC7"/><circle cx="38" cy="70" r="5" fill="#7EE8D3"/><circle cx="82" cy="70" r="5" fill="#7EE8D3"/>
    <circle cx="16" cy="36" r="5" fill="#fff"/><circle cx="60" cy="25" r="5" fill="#fff"/><circle cx="104" cy="36" r="5" fill="#fff"/>`,
  orb: `<circle cx="60" cy="54" r="34" fill="#CDBDFF"/><path d="M38 100h44l-6-14H44Z" fill="#7B5CFF"/>
    <circle cx="60" cy="54" r="16" fill="#fff"/><circle cx="60" cy="54" r="8" fill="#FF8FC7"/>
    <path d="M42 40a20 20 0 0 1 12-10" stroke="#fff" stroke-width="5"/><path d="m86 24 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#C6F432"/>`,
  stars: `<path d="M30 40 48 30M48 30l12 22M78 76l18-8M78 76l-8 20M36 86l16-6" stroke-dasharray="4 5"/>
    <circle cx="30" cy="40" r="7" fill="#FF8FC7"/><circle cx="48" cy="30" r="9" fill="#FF8FC7"/><circle cx="60" cy="52" r="7" fill="#FF8FC7"/>
    <circle cx="78" cy="76" r="9" fill="#7EE8D3"/><circle cx="96" cy="68" r="6" fill="#7EE8D3"/><circle cx="70" cy="96" r="6" fill="#7EE8D3"/>
    <circle cx="36" cy="86" r="6" fill="#CDBDFF"/><circle cx="52" cy="80" r="8" fill="#CDBDFF"/>
    <path d="m92 22 4 9 9 4-9 4-4 9-4-9-9-4 9-4Z" fill="#C6F432"/>`,
  palette: `<path d="M60 18c-26 0-44 18-44 40 0 18 14 30 28 30 8 0 8-8 14-10 8-3 20 2 26-6 8-10 20-12 20-22 0-18-20-32-44-32Z" fill="#fff"/>
    <circle cx="40" cy="48" r="7" fill="#FF8FC7"/><circle cx="56" cy="34" r="7" fill="#7EE8D3"/><circle cx="76" cy="38" r="7" fill="#C6F432"/><circle cx="38" cy="68" r="7" fill="#7B5CFF"/>
    <path d="m70 96 34-40 6 5-34 40Z" fill="#FFD86B"/><path d="m70 96-6 10 10-4Z" fill="#2D2A5A"/>`,
  rocket: `<path d="M60 14c16 12 22 32 18 56H42c-4-24 2-44 18-56Z" fill="#fff"/><circle cx="60" cy="46" r="9" fill="#93A8FF"/>
    <path d="M42 70 28 84l16 2ZM78 70l14 14-16 2Z" fill="#FF8FC7"/><path d="M48 76c0 14 6 24 12 30 6-6 12-16 12-30Z" fill="#FFD86B"/>
    <path d="m96 24 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#C6F432"/>`,
};
const CARD_COLORS = {
  lav: ["#CDBDFF", "#93A8FF"], mint: ["#7EE8D3", "#BFF4EA"], pink: ["#FF8FC7", "#FFD1E8"],
  sun: ["#FFD86B", "#FFF0B8"], peri: ["#93A8FF", "#CDBDFF"],
};

// inisial nama, mis. "Andara Salbriya Utami" -> "AS"
const initials = nama => nama.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("");

function tarotCard(m, i) {
  const [c1, c2] = CARD_COLORS[m.warna] || CARD_COLORS.lav;
  const art = m.foto
    ? `<img src="${esc(m.foto)}" alt="Foto ${esc(m.nama)}">`
    : `<svg viewBox="0 0 120 120" fill="none" stroke="#2D2A5A" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${EMBLEMS[m.emblem] || ""}</svg>`;
  return `<article class="tarot" data-i="${i}" style="--c1:${c1};--c2:${c2}" tabindex="-1">
    <div class="tarot-inner">
      <span class="corner tl">✦</span><span class="corner tr">✦</span><span class="corner bl">✦</span><span class="corner br">✦</span>
      <div class="numeral">${esc(m.angka)}</div>
      <div class="arch-wrap"><div class="arch"><div class="rays"></div>${art}</div>${m.foto ? "" : `<span class="monogram">${esc(initials(m.nama))}</span>`}</div>
      <div class="ribbon">${esc(m.arcana)}</div>
      <div class="tarot-name">${esc(m.nama)}</div>
      <div class="tarot-role">${esc(m.peran)}</div>
    </div>
  </article>`;
}

const Deck = (() => {
  let order = [], cards = [], busy = false;
  const deck = () => document.getElementById("deck");
  // posisi kartu: 0 = depan, 1 & 2 = siluet kiri-kanan, sisanya tersembunyi di belakang
  const SLOTS = [
    { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1 },
    { x: -95, y: 18, rotation: -11, scale: .88, opacity: 1 },
    { x: 95, y: 18, rotation: 11, scale: .88, opacity: 1 },
    { x: -40, y: 28, rotation: -5, scale: .8, opacity: 0 },
    { x: 40, y: 28, rotation: 5, scale: .8, opacity: 0 },
  ];

  function slot(d) {
    const s = SLOTS[Math.min(d, SLOTS.length - 1)];
    const narrow = window.innerWidth < 600;
    return { ...s, x: narrow ? s.x * .55 : s.x };
  }

  function place(animate) {
    order.forEach((idx, d) => {
      const el = cards[idx];
      el.style.zIndex = 10 - d;
      el.classList.toggle("front", d === 0);
      el.classList.toggle("behind", d > 0);
      const s = slot(d);
      if (Anim.ok) {
        gsap.to(el, { ...s, duration: animate ? .55 : 0, ease: "back.out(1.4)" });
      } else {
        el.style.transform = `translate(${s.x}px, ${s.y}px) rotate(${s.rotation}deg) scale(${s.scale})`;
        el.style.opacity = s.opacity;
      }
    });
    showInfo(order[0], animate);
  }

  function showInfo(i, animate) {
    const m = TEAM[i];
    const box = document.getElementById("member-info");
    box.innerHTML = `<div class="mi-head"><span class="mi-num">${esc(m.angka)}</span><div><h3>${esc(m.nama)}</h3><span class="nim">${esc(m.nim)}</span></div>
      <span class="role">${esc(m.arcana)} · ${esc(m.peran)}</span></div>
      <p>${esc(m.deskripsi)}</p><ul>${m.tugas.map(t => `<li>${icon("check", 18)}${esc(t)}</li>`).join("")}</ul>`;
    document.querySelectorAll("#deck-dots button").forEach((b, j) => b.classList.toggle("on", j === i));
    if (animate) Anim.pop("#member-info > *", { y: 16, duration: .45, stagger: .05 });
  }

  // dir 1 = kartu depan dibuang ke kanan, -1 = ke kiri
  function next(dir = 1) {
    if (busy) return;
    busy = true;
    const front = cards[order[0]];
    const finish = () => { order.push(order.shift()); place(true); busy = false; };
    if (Anim.ok) gsap.to(front, { x: dir * 360, y: -30, rotation: dir * 24, opacity: 0, duration: .3, ease: "power2.in", onComplete: finish });
    else finish();
  }

  function prev() {
    if (busy) return;
    order.unshift(order.pop());
    const el = cards[order[0]];
    if (Anim.ok) gsap.set(el, { x: -360, rotation: -24, opacity: 0 });
    place(true);
  }

  function goTo(i) {
    if (busy || order[0] === i) return;
    while (order[0] !== i) order.push(order.shift());
    place(true);
  }

  function enableDrag() {
    let startX = 0, dx = 0, dragging = false;
    const el = deck();
    el.addEventListener("pointerdown", e => {
      if (!e.target.closest(".tarot.front") || busy) return;
      e.preventDefault();
      dragging = true; startX = e.clientX; dx = 0;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener("pointermove", e => {
      if (!dragging) return;
      dx = e.clientX - startX;
      const front = cards[order[0]];
      if (Anim.ok) gsap.set(front, { x: dx, y: -Math.min(Math.abs(dx) / 8, 14), rotation: dx / 14 });
      else front.style.transform = `translate(${dx}px, 0) rotate(${dx / 14}deg)`;
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      if (Math.abs(dx) > 70) next(Math.sign(dx));
      else place(true);
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  }

  function init() {
    deck().innerHTML = TEAM.map(tarotCard).join("");
    cards = [...deck().querySelectorAll(".tarot")];
    order = TEAM.map((_, i) => i);
    document.getElementById("deck-dots").innerHTML =
      TEAM.map((m, i) => `<button aria-label="Kartu ${esc(m.nama)}">${esc(m.angka)}</button>`).join("");
    document.querySelectorAll("#deck-dots button").forEach((b, i) => b.onclick = () => goTo(i));
    document.getElementById("deck-prev").onclick = prev;
    document.getElementById("deck-next").onclick = () => next(1);
    deck().addEventListener("keydown", e => {
      if (e.key === "ArrowRight") next(1);
      if (e.key === "ArrowLeft") prev();
    });
    enableDrag();
    place(false);
    window.addEventListener("resize", () => place(false));
  }

  return { init };
})();
