// ikon SVG gaya stiker (garis tebal + isi pastel)
const ICON_PATHS = {
  home: '<path d="M5 15 16 6l11 9v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z" fill="#CDBDFF"/><rect x="13" y="18" width="6" height="9" rx="1.5" fill="#fff"/>',
  folder: '<path d="M4 9a2 2 0 0 1 2-2h6l3 3h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" fill="#FFD86B"/><path d="M4 14h24"/>',
  target: '<circle cx="15" cy="17" r="11" fill="#FF8FC7"/><circle cx="15" cy="17" r="7" fill="#fff"/><circle cx="15" cy="17" r="3" fill="#FF8FC7"/><path d="m15 17 12-12M22 5h5v5"/>',
  bubbles: '<circle cx="12" cy="19" r="8" fill="#7EE8D3"/><circle cx="23" cy="10" r="5" fill="#CDBDFF"/><circle cx="25" cy="23" r="3.5" fill="#FF8FC7"/><path d="M8 16a4 4 0 0 1 3-3" stroke="#fff"/>',
  chart: '<rect x="4" y="5" width="24" height="22" rx="4" fill="#fff"/><rect x="9" y="16" width="4" height="7" rx="1" fill="#7EE8D3"/><rect x="14.5" y="10" width="4" height="13" rx="1" fill="#CDBDFF"/><rect x="20" y="13" width="4" height="10" rx="1" fill="#FF8FC7"/>',
  save: '<path d="M7 5h15l5 5v15a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" fill="#C6F432"/><path d="M10 5v6h10V5" fill="#fff"/><rect x="9" y="17" width="14" height="10" rx="1.5" fill="#fff"/>',
  cloud: '<path d="M9 25a6 6 0 0 1-.6-12A8 8 0 0 1 24 12a6.5 6.5 0 0 1 0 13Z" fill="#fff"/><path d="M16 22v-8m-4 4 4-4 4 4" stroke="#7B5CFF"/>',
  search: '<circle cx="13" cy="13" r="8" fill="#7EE8D3"/><path d="m19 19 8 8"/><path d="M9.5 11a4 4 0 0 1 3-3" stroke="#fff"/>',
  note: '<path d="M8 4h12l6 6v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" fill="#FFF6D6"/><path d="M20 4v6h6M11 16h10M11 21h7"/>',
  bulb: '<path d="M16 4a8 8 0 0 0-5 14.3c1 .8 1.5 2 1.5 3.2h7c0-1.2.5-2.4 1.5-3.2A8 8 0 0 0 16 4Z" fill="#FFD86B"/><path d="M13 25h6M14 28h4"/>',
  warn: '<path d="M16 4 29 27H3Z" fill="#FFD86B"/><path d="M16 12v7M16 23v.5"/>',
  eye: '<path d="M3 16s5-8 13-8 13 8 13 8-5 8-13 8S3 16 3 16Z" fill="#fff"/><circle cx="16" cy="16" r="4.5" fill="#7B5CFF"/>',
  list: '<rect x="4" y="5" width="24" height="22" rx="4" fill="#fff"/><path d="M10 11h12M10 16h12M10 21h8"/>',
  table: '<rect x="4" y="6" width="24" height="20" rx="3" fill="#fff"/><path d="M4 12h24M13 12v14M4 19h24" /><path d="M5 7h22v4H5z" fill="#CDBDFF" stroke="none"/>',
  tag: '<path d="M4 6v9l13 13 11-11L15 4H6a2 2 0 0 0-2 2Z" fill="#7EE8D3"/><circle cx="10" cy="10" r="2" fill="#fff"/>',
  orb: '<circle cx="16" cy="14" r="10" fill="#CDBDFF"/><path d="M10 26h12l-2-4h-8Z" fill="#7B5CFF"/><path d="M11 11a6 6 0 0 1 4-4" stroke="#fff"/>',
  paw: '<ellipse cx="16" cy="21" rx="7" ry="6" fill="#FF8FC7"/><circle cx="8" cy="13" r="3" fill="#FF8FC7"/><circle cx="13" cy="8" r="3" fill="#FF8FC7"/><circle cx="19" cy="8" r="3" fill="#FF8FC7"/><circle cx="24" cy="13" r="3" fill="#FF8FC7"/>',
  file: '<path d="M8 4h11l7 7v15a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" fill="#fff"/><path d="M19 4v7h7"/><rect x="10" y="17" width="12" height="6" rx="1.5" fill="#C6F432"/>',
  moon: '<path d="M21 4a12 12 0 1 0 7 17A10 10 0 0 1 21 4Z" fill="#FFD86B"/>',
  check: '<circle cx="16" cy="16" r="12" fill="#7EE8D3"/><path d="m10 16 4 4 8-8"/>',
  download: '<path d="M16 4v15m-6-6 6 6 6-6"/><path d="M5 20v5a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2v-5"/>',
  sparkle: '<path d="M16 3c1.5 7 4 9.5 11 13-7 3.5-9.5 6-11 13-1.5-7-4-9.5-11-13 7-3.5 9.5-6 11-13Z" fill="#C6F432"/>',
  arrowL: '<path d="M26 16H7m7-7-7 7 7 7"/>',
  arrowR: '<path d="M6 16h19m-7-7 7 7-7 7"/>',
  hand: '<path d="M12 17V7a2 2 0 0 1 4 0v8-2a2 2 0 0 1 4 0v3-1a2 2 0 0 1 4 0v5c0 5-3 8-8 8-3 0-5-1.5-6.5-4L7 19a2 2 0 0 1 3.2-2.3Z" fill="#FFD1E8"/><path d="M3 8h5M5 6 3 8l2 2M24 6h5M27 4l2 2-2 2"/>',
  ghost: '<path d="M7 27V14a9 9 0 0 1 18 0v13l-3-2-3 2-3-2-3 2-3-2Z" fill="#fff"/><circle cx="13" cy="14" r="1.6" fill="#2D2A5A"/><circle cx="19" cy="14" r="1.6" fill="#2D2A5A"/>',
};

function icon(name, size = 24, cls = "") {
  return `<svg class="ico-svg ${cls}" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" stroke="#2D2A5A" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ""}</svg>`;
}

// ganti semua <i data-icon="..."> di HTML statis
function hydrateIcons(root = document) {
  root.querySelectorAll("i[data-icon]").forEach(el => {
    el.outerHTML = icon(el.dataset.icon, +(el.dataset.size || 24), el.className);
  });
}
