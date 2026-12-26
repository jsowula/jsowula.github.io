/* The start page: three big headings, each with its keywords below, in black and white.
   The topic under the pointer gets its colour and the others are shaded out. After a click the words move to the side,
   the chosen topic stays black and the others are shaded.
   Every line is as wide as its column. The letters are blended from the outlines in letters.js,
   so they really change width and weight when a line gets more or less room.
   Nothing here needs changing when headings or keywords change: they come from data/topics.yaml. */
const Wall = (() => {
  const CAP = 675;                                              // height of a capital in the outlines
  const HEAVY = .82, SHADED = .3;                               // weight of the headings, strength of the shaded words
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sum = a => a.reduce((x, y) => x + y, 0);
  const canvas = document.getElementById("wall"), ctx = canvas.getContext("2d");
  const PROPS = ["x", "y", "w", "h", "bold", "ink"], box = () => ({ x: 0, y: 0, w: 0, h: 0, bold: 0, ink: 0 });

  const line = text => ({ text: text.toUpperCase(), at: box(), speed: box(), to: box() });
  const groups = [...document.querySelectorAll("#words section")].map(node => ({ node, head: node.querySelector("h2").textContent.trim().split(/\s+/).map(line), keys: [...node.querySelectorAll("li")].map(n => line(n.textContent.trim())),
    field: line(""), room: box(), colour: [0, 0, 0], white: 0 }));   // field: the area of the colour behind a topic, white: 1 if the words on it have to be white
  const lines = groups.flatMap(g => [...g.head, ...g.keys]), moving = [...lines, ...groups.map(g => g.field)], most = Math.max(...groups.map(g => g.keys.length));

  let vw = 0, vh = 0, dpr = 1, area = null, colours = {}, links = [];
  let form = "", flow = false, side = false;                    // see windowForm() in layouts/baseof.html
  let open = null, over = null;                                 // open: { topic, word } as numbers, -1 for none. over: [topic, keyword] under the pointer
  let raf = 0, last = 0;

  /* how each measure moves: strength of the spring, damping, seconds to wait before it starts */
  const MOVES = {
    hover:  { x: [150, 21, 0],  y: [150, 21, 0],  bold: [150, 21, 0], ink: [190, 27, 0] },
    first:  { x: [46, 13, 0],   y: [46, 13, 0],   bold: [46, 13, 0],  ink: [190, 27, 0] },     // the lines unfold when the page is opened
    open:   { x: [60, 14, .13], y: [210, 29, 0],  bold: [160, 25, 0], ink: [300, 34, 0] },     // first below each other, then to the left
    close:  { x: [120, 20, 0],  y: [90, 18, .15], bold: [90, 19, .1], ink: [90, 19, .1] },     // first to the right, then up
    within: { x: [110, 20, 0],  y: [110, 20, 0],  bold: [130, 22, 0], ink: [190, 27, 0] }
  };
  let move = MOVES.hover, clock = 0;
  const pace = m => { move = MOVES[m]; clock = 0; };

  /* ---------------------------------------------------------- letters */
  const cache = {};
  const edge = (P, f) => { let v = P[0] ?? 0; for (let i = 0; i < P.length; i += 2) v = f(v, P[i]); return v; };
  /* start of every letter and total width, for each of the six designs, measured from ink to ink */
  const setting = word => cache[word] ||= Array.from({ length: 6 }, (_, c) => {
    const G = ch => GLYPHS[ch] || GLYPHS[" "], first = edge(G(word[0])[1][c], Math.min), end = G(word.at(-1)); let x = -first; const r = [];
    for (let i = 0; i < word.length; i++) { r.push(x); x += G(word[i])[2][c] + (KERN[word.slice(i, i + 2)]?.[c] || 0); }
    r.push(x - end[2][c] + edge(end[1][c], Math.max)); return r;
  });
  /* natural width in font units, t: 0 narrow, 1 normal, 2 wide, g: weight from 0 to 1 */
  const natural = (word, t, g) => { const r = setting(word), a = Math.min(1, t | 0), f = t - a, L = c => r[c].at(-1); return mix(mix(L(a), L(a + 1), f), mix(L(a + 3), L(a + 4), f), g); };
  /* tallest letters that fit into this width without getting narrower than t */
  const tallest = (word, w, t, g) => CAP * w / natural(word, t, g);
  function letters(word, x, base, w, h, g) {
    const s = h / CAP, n = [0, 1, 2].map(t => natural(word, t, g) * s); let t, sx = 1;
    if (w <= n[0]) { t = 0; sx = w / n[0]; } else if (w >= n[2]) { t = 2; sx = w / n[2]; } else t = w < n[1] ? (w - n[0]) / (n[1] - n[0]) : 1 + (w - n[1]) / (n[2] - n[1]);
    const a = Math.min(1, t | 0), f = t - a, k = [(1 - f) * (1 - g), f * (1 - g), (1 - f) * g, f * g], pos = setting(word), at = [a, a + 1, a + 3, a + 4];
    ctx.beginPath();
    for (let i = 0; i < word.length; i++) {
      const [ops, P] = GLYPHS[word[i]] || GLYPHS[" "], [A, B, D, E] = at.map(c => P[c]), ox = k[0] * pos[at[0]][i] + k[1] * pos[at[1]][i] + k[2] * pos[at[2]][i] + k[3] * pos[at[3]][i];
      const X = j => x + (ox + k[0] * A[j] + k[1] * B[j] + k[2] * D[j] + k[3] * E[j]) * s * sx, Y = j => base - (k[0] * A[j] + k[1] * B[j] + k[2] * D[j] + k[3] * E[j]) * s;
      for (let o = 0, j = 0; o < ops.length; o++) {
        const c = ops[o];
        if (c === "M") { ctx.moveTo(X(j), Y(j + 1)); j += 2; } else if (c === "L") { ctx.lineTo(X(j), Y(j + 1)); j += 2; }
        else if (c === "Q") { ctx.quadraticCurveTo(X(j), Y(j + 1), X(j + 2), Y(j + 3)); j += 4; } else ctx.closePath();
      }
    }
    ctx.fill();
  }
  /* the weight that gives strokes of about 1.6 to 3 px at this size */
  const fine = h => clamp((clamp(h * .055, 1.6, 3) * CAP / Math.max(h, 8) - 11) / 150, .05, .6);

  /* colours as [red, green, blue] */
  const rgb = c => { ctx.fillStyle = "#000"; ctx.fillStyle = c; const h = ctx.fillStyle; return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }, tint = c => `rgb(${c.map(Math.round).join()})`;
  const bright = c => { const [r, g, b] = c.map(v => (v /= 255) <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b + .05; };
  const contrast = (a, b) => { const x = bright(a), y = bright(b); return Math.max(x, y) / Math.min(x, y); };

  /* ---------------------------------------------------------- places */
  const put = (l, x, y, w, h, bold, ink) => Object.assign(l.to, { x, y, w, h, bold, ink });
  /* heading with one word per line, standing on the lower edge y + h */
  function heading(g, x, y, w, h, cap, ink) {
    const gap = cap * .17, tall = g.head.length * (cap + gap) - gap; let ly = y + h - tall;
    Object.assign(g.room, { x, y: ly, w, h: tall }); g.head.forEach(l => { put(l, x, ly, w, cap, HEAVY, ink); ly += cap + gap; });
  }
  const tall = (g, cap) => g.head.length * cap * 1.17 - cap * .17;
  /* keywords below each other, the one called hot taller and heavy. Returns the lower edge */
  function keywords(g, x, y, w, cap, pitch, hot, grow, ink) {
    if (hot >= 0) grow = clamp(tallest(g.keys[hot].text, w, .42, HEAVY) / cap, .8, grow);          // a long word gets heavy, not squeezed
    const n = g.keys.length, size = i => hot < 0 ? cap : (i === hot ? grow : 1) * cap * n / (n - 1 + grow), gap = pitch - cap; let ky = y;
    g.keys.forEach((l, i) => { const h = size(i); put(l, x, ky, w, h, i === hot ? HEAVY : fine(h), ink); l.pad = gap / 2; l.off = false; ky += h + gap; });
    return ky - gap;
  }
  const fold = (g, x, y, w) => g.keys.forEach(l => { put(l, x, y, w, 0, l.to.bold, 0); l.off = true; });
  /* size of the keywords: no word may be squeezed */
  const keySize = (w, limit) => Math.min(limit, w * .088, ...groups.flatMap(g => g.keys.map(l => tallest(l.text, w, .3, .15))));
  /* colour behind a topic, only under the pointer */
  const paint = (g, x, y, w, h, on) => Object.assign(g.field.to, { x, y, w, h, ink: on ? 1 : 0 });
  const shade = j => over && over[0] !== j ? SHADED : 1;

  /* wide windows: three columns */
  function columns() {
    const n = groups.length, gut = clamp((area.r - area.l) * .032, 16, 72), room = area.r - area.l - gut * (n - 1), base = room / n, H = area.b - area.t;
    const pad = clamp(H * .045, 12, 34), cap = Math.min(base * .133, H * .125), headH = Math.max(...groups.map(g => tall(g, cap))), top = area.t + pad + headH + clamp(H * .05, 16, 38);
    const pitch = Math.min((area.b - top) / (most - .36), base * .152), key = keySize(base * .93, pitch * .64), share = groups.map((_, j) => over && over[0] === j ? 1.2 : 1); let x = area.l;
    groups.forEach((g, j) => {
      const w = room * share[j] / sum(share), on = over && over[0] === j, l = j ? x - gut / 2 : 0, r = j < n - 1 ? x + w + gut / 2 : vw;
      heading(g, x, area.t + pad, w, headH, cap, shade(j)); keywords(g, x, top, w, key, pitch, on ? over[1] : -1, 1.4, shade(j));
      paint(g, l, area.t, r - l, area.low - area.t, on); x += w + gut;
    });
  }

  /* words next to each other: letters of the same width, together exactly w wide */
  function abreast(list, x, y, w, h, gap, bold, ink, share = () => 1) {
    const s = h / CAP, room = w - gap * (list.length - 1), wide = t => sum(list.map(l => natural(l.text, t, bold) * s)); let a = 0, b = 2;
    for (let i = 0; i < 18; i++) { const m = (a + b) / 2; wide(m) < room ? a = m : b = m; }
    const parts = list.map((l, i) => natural(l.text, a, bold) * s * share(i)), all = sum(parts); let lx = x;
    list.forEach((l, i) => { const lw = parts[i] / all * room; put(l, lx, y, lw, h, bold, ink); lx += lw + gap; });
  }
  /* keywords divided into n rows of similar length */
  function divide(keys, n) {
    if (n < 2) return [keys]; let best = null, least = 1e9; const size = a => sum(a.map(l => l.text.length + 2));
    for (let i = 1; i <= keys.length - n + 1; i++) { const rest = divide(keys.slice(i), n - 1), worst = Math.max(size(keys.slice(0, i)), ...rest.map(size)); if (worst < least) { least = worst; best = [keys.slice(0, i), ...rest]; } }
    return best;
  }
  /* narrower windows: every topic takes the full width, heading in one line, keywords in rows. Returns the lower edge */
  function rows() {
    const w = area.r - area.l, plan = groups.map(g => divide(g.keys, clamp(Math.round(sum(g.keys.map(l => l.text.length + 2)) / 52), 1, 4))), many = sum(plan.map(p => p.length));
    const cap = w * .078, key = w * .037, pitch = Math.max(44, key * 1.8), below = cap * .42, pad = cap * .36, all = groups.length * (cap + below + 2 * pad - (pitch - key)) + many * pitch, f = flow ? 1 : Math.min(1.15, (area.b - area.t) / all); let y = area.t;
    groups.forEach((g, j) => {
      const on = over && over[0] === j, top = y; y += pad * f; abreast(g.head, area.l, y, w, cap * f, cap * .42, HEAVY, shade(j)); Object.assign(g.room, { x: area.l, y, w, h: cap * f }); y += (cap + below) * f;
      for (const r of plan[j]) { const hot = on ? r.indexOf(g.keys[over[1]]) : -1; abreast(r, area.l, y, w, key * f, key * 1.1, fine(key * f), shade(j), i => i === hot ? 1.25 : 1); r.forEach((l, i) => { if (i === hot) l.to.bold = HEAVY; l.pad = (pitch - key) * f / 2; l.off = false; }); y += pitch * f; }
      y += (pad - (pitch - key)) * f; paint(g, 0, top, vw, y - top, on);
    });
    return y;
  }
  /* phones: one topic below the other, one keyword per line. Returns the lower edge */
  function stacked() {
    const w = area.r - area.l, cap = Math.min(w * .133, 76), pitch = 46, key = keySize(w, 30); let y = area.t;
    groups.forEach(g => { const h = tall(g, cap); heading(g, area.l, y, w, h, cap, 1); paint(g, 0, y, vw, h, false); y = keywords(g, area.l, y + h + 24, w, key, pitch, -1, 1, 1) + 54; });
    return y - 54;
  }
  /* next to an open page: the headings below each other, the open topic with its keywords, the others shaded out */
  function sidebar() {
    const x = area.l, w = vw * .32 - x - 14, now = open.topic, word = now < 0 ? -1 : open.word, top = area.top + clamp(vh * .04, 18, 40), H = vh - top - 24;
    const size = f => { const cap = w * .133 * f, apart = clamp(vh * .055, 22, 50) * f, pitch = w * .118 * f; return { cap, apart, pitch, all: sum(groups.map(g => tall(g, cap))) + apart * (groups.length - 1) + (now < 0 ? 0 : cap * .45 + pitch * (groups[now].keys.length + .3)) }; };
    const s = size(Math.min(1, H / size(1).all)), key = keySize(w, s.pitch * .68); let y = top;
    groups.forEach((g, j) => {
      const h = tall(g, s.cap), here = over && over[0] === j, from = y; heading(g, x, y, w, h, s.cap, j === now || here ? 1 : SHADED + .1); y += h;
      if (j === now) { const hot = here && over[1] >= 0 ? over[1] : word; y = keywords(g, x, y + s.cap * .45, w, key, s.pitch, hot, 1.5, 1); if (hot !== word && word >= 0) g.keys[word].to.bold = .5; } else fold(g, x, y, w);
      Object.assign(g.field.to, { x: 0, y: from - s.apart / 2, w: vw * .32, h: y - from + s.apart, ink: 0 }); y += s.apart;
    });
  }
  /* no room next to the page: everything is pushed to the left edge */
  function away() { over = null; rows(); for (const l of moving) Object.assign(l.to, { x: -2, w: 0 }); }

  function arrange() {
    const start = flow || !open; if (!start) side ? sidebar() : away(); else form === "stack" ? stacked() : form === "rows" ? rows() : columns();
    const reach = (n, x, y, w, h) => { n.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; n.style.width = w.toFixed(1) + "px"; n.style.height = Math.max(0, h).toFixed(1) + "px"; };
    for (const { node, g, k } of links) {
      const G = groups[g], l = G.keys[k], r = k < 0 ? G.room : l.to; node.hidden = k >= 0 && !!l.off && !start;
      if (k < 0) reach(node, r.x, r.y, r.w, r.h); else reach(node, r.x, r.y - l.pad, r.w, r.h + 2 * l.pad);
    }
    wake();
  }

  function measure() {
    vw = document.documentElement.clientWidth; vh = innerHeight; ({ form, flow, side } = windowForm());
    const colour = (node, name) => rgb(getComputedStyle(node).getPropertyValue(name).trim()); for (const k of ["ink", "paper"]) colours[k] = colour(document.documentElement, "--" + k);
    for (const g of groups) { g.colour = colour(g.node, "--colour"); g.white = contrast(g.colour, colours.paper) > contrast(g.colour, colours.ink) ? 1 : 0; g.node.style.setProperty("--on", `var(--${g.white ? "paper" : "ink"})`); }
    const gutter = document.querySelector("header").firstElementChild.getBoundingClientRect().left, frame = document.getElementById("frame");
    area = { l: gutter, r: vw - gutter, t: 6, b: 0, low: 0, top: document.querySelector("main").getBoundingClientRect().top }; let high = vh;
    if (flow) { over = null; high = Math.round(form === "stack" ? stacked() + 34 : form === "rows" ? rows() + 24 : 470); area.b = high - 24; area.low = high; frame.style.height = high + "px"; }
    else { area.t = document.getElementById("intro").getBoundingClientRect().bottom + clamp(vh * .012, 6, 16); area.b = vh - 24; area.low = vh; frame.style.height = ""; }
    dpr = Math.min(devicePixelRatio || 1, 3); while (dpr > 1 && vw * high * dpr * dpr > 9e6) dpr -= .25;
    canvas.style.height = high + "px"; canvas.width = Math.round(vw * dpr); canvas.height = Math.round(high * dpr);
    arrange();
  }

  /* ---------------------------------------------------------- movement */
  function step(dt) {
    let busy = false; clock += dt;
    for (const l of moving) for (const p of PROPS) {
      const [stiff, damp, hold] = move[p === "w" ? "x" : p === "h" ? "y" : p]; if (clock < hold) { busy = true; continue; }
      const near = p === "bold" || p === "ink" ? .003 : .06, d = l.to[p] - l.at[p]; l.speed[p] += (d * stiff - l.speed[p] * damp) * dt; l.at[p] += l.speed[p] * dt;
      if (Math.abs(l.to[p] - l.at[p]) > near || Math.abs(l.speed[p]) > near * 12) busy = true; else { l.at[p] = l.to[p]; l.speed[p] = 0; }
    }
    return busy;
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = tint(colours.paper); ctx.fillRect(0, 0, vw, canvas.height / dpr);
    for (const { colour, field: { at: q } } of groups) if (q.ink > .004) { ctx.globalAlpha = Math.min(1, q.ink); ctx.fillStyle = tint(colour); ctx.fillRect(q.x, q.y, q.w, q.h); }
    for (const g of groups) {
      const t = g.white * clamp((g.field.at.ink - .6) / .25, 0, 1); ctx.fillStyle = tint(colours.ink.map((v, i) => mix(v, colours.paper[i], t)));
      for (const { text, at } of [...g.head, ...g.keys]) if (at.h > .7 && at.w > .7 && at.ink > .01) { ctx.globalAlpha = clamp(at.ink, 0, 1); letters(text, at.x, at.y + at.h, at.w, at.h, clamp(at.bold, 0, 1)); }
    }
  }
  function tick(now) {
    raf = 0; const gap = last ? Math.min(50, now - last) : 16; last = now; let busy = false; const n = Math.ceil(gap / 8);
    for (let i = 0; i < n; i++) busy = step(gap / n / 1000) || busy;
    draw(); if (busy) raf = requestAnimationFrame(tick); else last = 0;
  }
  const settle = () => { for (const l of moving) { Object.assign(l.at, l.to); l.speed = box(); } draw(); };
  const wake = () => { if (still.matches) settle(); else if (!raf) raf = requestAnimationFrame(tick); };

  return {
    /* list: the links lying over the lines, { node, g: number of the topic, k: number of the keyword or -1 } */
    start(list, first) {
      links = list; measure(); settle();
      if (!first && !still.matches && !document.hidden) { pace("first"); for (const l of lines) l.at.w = 0; draw(); wake(); }   // the lines unfold once
      addEventListener("resize", () => { if (form === "stack" && document.documentElement.clientWidth === vw) return; measure(); }); document.fonts?.ready.then(measure);
    },
    /* where: null for the start page, or { topic, word } */
    show(where, at_once) { pace(!where ? "close" : open || !side ? "within" : "open"); open = where; over = null; arrange(); if (at_once) settle(); },
    point(g, k) { const next = g < 0 ? null : [g, k]; if (String(next) === String(over)) return; over = next; if (!raf || move === MOVES.hover) pace("hover"); arrange(); },
    get side() { return side; }
  };
})();
