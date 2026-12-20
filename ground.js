// The page's ground (two of them: the hero's down to the ticker, and the rest's below it, its floor at the closing
// strip), as the game's Beranda draws it on a match day (game/world/home_screen.gd draw_comp): a
// competition's colour in bands lit from above, two stepped bands of light leaning across, a darker floor with the
// accent's line, and the accent's stepped lines at both sides, in one competition's colours (game/world/comp_look.gd),
// one pixel of the drawing being PX pixels of the page.
(() => {
  const LOOKS = [
    ["Premier League", "37003c", "00ff85"], ["Liga Champions", "0a1aa8", "00d4ff"], ["BRI Liga 1", "0066cc", "7fd4ff"],
    ["Serie A", "0032a0", "00e5c0"], ["Ligue 1", "091c3e", "cdfb0a"],
    ["Saudi Pro League", "0a5c36", "ffffff"], ["Eredivisie", "1c2c5b", "e30613"], ["Libertadores", "101014", "f3e7c4"],
    ["Liga Portugal", "001e50", "00b4e6"],
  ];
  const PX = 2;
  const canvas = document.querySelector(".page-ground");
  const until = document.querySelector(".ticker");
  const closing = document.querySelector(".closing-strip");
  if (!canvas || !until || !closing) return;
  const ctx = canvas.getContext("2d");

  const rgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const dark = (c, t) => mix(c, [0, 0, 0], t);
  const light = (c, t) => mix(c, [255, 255, 255], t);
  const css = (c, a = 1) => `rgba(${c.map(Math.round).join(",")},${a})`;

  // Contrast (WCAG 2): the words that stand on the ground straight away (the user, 2026-12-20: "textnya susah dibaca
  // karna kontras komponen dan bg"). The ground is veiled in the page's dark until, on its brightest spot (the top band
  // under a beam), the small grey words (DIM) read at MIN_SMALL and the title's pink at MIN_TITLE.
  const MIN_SMALL = 7;
  const MIN_TITLE = 3.6;
  const VEIL = [12, 14, 20];
  const DIM = [192, 205, 225];
  const PINK = [232, 70, 110];
  const lum = (c) => {
    const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => { const x = lum(a); const y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  function veilFor(base) {
    const lit = mix(mix(dark(base, 0.22), light(base, 0.18), 0.55), light(base, 0.45), 0.22);
    for (let a = 0; a < 0.95; a += 0.02) {
      const c = mix(lit, VEIL, a);
      if (contrast(DIM, c) >= MIN_SMALL && contrast(PINK, c) >= MIN_TITLE) return a;
    }
    return 0.95;
  }

  function draw(base, accent, w, h, floor) {
    ctx.fillStyle = css(dark(base, 0.22));
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = css(light(base, 0.18), 0.55 * (1 - i / 12));
      ctx.fillRect(0, Math.floor(h * 0.05 * i), w, Math.ceil(h * 0.05));
    }
    const px = 6;
    for (let y = 0; y < h; y += px) {
      ctx.fillStyle = css(light(base, 0.45), 0.22);
      ctx.fillRect(Math.round(w * 0.78 - y * 0.55), y, Math.round(w * 0.2), px);
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fillRect(Math.round(w * 1.02 - y * 0.55), y, Math.round(w * 0.07), px);
    }
    ctx.fillStyle = css(VEIL, veilFor(base));
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.fillRect(0, floor, w, h - floor);
    ctx.fillStyle = css(accent, 0.7);
    ctx.fillRect(0, floor, w, 2);
    for (const side of [-1, 1]) {
      for (let b = 0; b < 2; b++) {
        const room = Math.floor((w * 0.045) / (b === 0 ? 2.2 : 3)); // (they stay at the page's edge, clear of the words)
        for (let s = 0; s < Math.min(b === 0 ? 34 : 12, room); s++) {
          const yy = b === 0 ? floor - s * 4 : floor * 0.18 + s * 4;
          if (yy < 0 || yy > floor) break;
          const xx = Math.round(w * 0.012 + s * (b === 0 ? 2.2 : 3));
          ctx.fillStyle = css(accent, 0.85 - 0.2 * b);
          ctx.fillRect(side < 0 ? xx : w - xx - 3, yy, 3, 4);
        }
      }
    }
  }

  // both grounds, one under the other (the ticker hides where they meet)
  function drawAll(base, accent) {
    ctx.save();
    draw(base, accent, w, h1, h1 - Math.round(34 / PX)); // (just above the ticker: clear of the words)
    ctx.translate(0, h1);
    draw(base, accent, w, h - h1, floor2 - h1);
    ctx.restore();
  }

  // one competition a visit: the next one in the list each time the page is opened (the user, 2026-12-20: "refresh
  // ganti refresh ganti")
  let k = 0;
  try {
    k = (Number(localStorage.getItem("fic-ground")) + 1) % LOOKS.length || 0;
    localStorage.setItem("fic-ground", String(k));
  } catch { k = Math.floor(Math.random() * LOOKS.length); }
  let w = 0;
  let h = 0;
  let h1 = 0; // the hero's ground's height
  let floor2 = 0; // the lower ground's floor

  function size() {
    const top = canvas.parentElement.getBoundingClientRect().top;
    const r = until.getBoundingClientRect();
    const tall = canvas.parentElement.scrollHeight;
    canvas.style.height = `${tall}px`;
    w = Math.ceil(canvas.clientWidth / PX);
    h = Math.ceil(tall / PX);
    h1 = Math.round((r.top - top + r.height / 2) / PX);
    floor2 = Math.round((closing.getBoundingClientRect().top - top) / PX);
    canvas.width = w;
    canvas.height = h;
  }

  function frame() {
    const accent = rgb(LOOKS[k][2]);
    drawAll(rgb(LOOKS[k][1]), accent);
    document.documentElement.style.setProperty("--accent", css(accent));
  }

  size();
  frame();
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { size(); frame(); }, 120);
  });
  document.fonts?.ready.then(() => { size(); frame(); });
})();
