/* Opens the pages without a reload, so that the words and the pages can move.
   Every page is also a complete file of its own: without this script all links still work. */
{
  const $ = q => document.querySelector(q), main = $("main"), home = $("#home");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  /* addresses */
  const here = () => location.pathname.replace(/index\.html$/, ""), path = a => a.pathname, push = p => history.pushState(null, "", p);

  /* the links lying over the drawn words. g: number of the topic, k: number of the keyword, -1 for the heading */
  const words = [...document.querySelectorAll("#words section")].flatMap((s, g) => [...s.querySelectorAll("a")].map((node, i) => ({ node, g, k: i - 1 })));
  const menu = [...document.querySelectorAll("header nav a")], start = path($("h1 a"));
  const order = [menu[0], ...words.map(w => w.node), ...menu.slice(1)].map(path);      // a page that comes later in this list slides in from the right

  /* every page is loaded once, as soon as the pointer is on a link to it */
  const loaded = new Map();
  function load(p) {
    if (!loaded.has(p)) {
      const page = fetch(p).then(r => r.ok ? r.text() : Promise.reject(r.status)).then(t => new DOMParser().parseFromString(t, "text/html"));
      loaded.set(p, page); page.catch(() => loaded.delete(p));
    }
    return loaded.get(p);
  }

  /* ---------------------------------------------------------- moving between the pages */
  let now = here(), node = $(".page"), shown = now, turn = 0;     // now: the address, node: the page on the screen, shown: its address
  let mouse = "", rest = "";                                      // rest: where the mouse was when a page was opened. Words that slide under a resting mouse stay as they are
  const tops = {};                                                // how far each page was scrolled, for the back button

  function slide(n, from, to, ms, end) {
    n.getAnimations().forEach(x => x.cancel()); n.style.transform = `translateX(${to})`; if (!ms) return end?.();
    n.animate([{ transform: `translateX(${from})` }, { transform: `translateX(${to})` }], { duration: ms, easing: "cubic-bezier(.62,.02,.16,1)" }).onfinish = () => end?.();
  }
  /* moves the words and marks the open page in the menu */
  function mark(p, at_once) {
    const word = words.find(w => path(w.node) === p), open = p !== start;
    document.body.classList.toggle("open", open); Wall.show(open ? { topic: word ? word.g : -1, word: word ? word.k : -1 } : null, at_once); home.inert = open && !Wall.side;
    for (const a of [...menu, ...words.map(w => w.node)]) path(a) === p ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  }
  async function open(p, top = 0, part = "") {
    if (p === now) return;
    const mine = ++turn; if (node) tops[shown] = node.scrollTop; rest = mouse; now = p; mark(p);
    let next = null, title = $("h1").textContent;
    if (p !== start) {
      try { const doc = await load(p); next = document.importNode(doc.querySelector(".page"), true); title = doc.title; } catch { return location.reload(); }
      if (mine !== turn) return;                                  // another page was opened in the meantime
    }
    const old = node, ahead = !old || order.indexOf(p) >= order.indexOf(shown), ms = calm.matches ? 0 : 760;
    if (old) { old.inert = true; slide(old, "0", !next || !ahead ? "101%" : "-101%", ms, () => old.remove()); }
    if (next) { main.append(next); next.scrollTop = top; slide(next, ahead ? "101%" : "-101%", "0", ms); next.querySelector("h2").focus({ preventScroll: true }); if (part) next.querySelector(part)?.scrollIntoView(); }
    node = next; shown = p; document.title = title;
  }

  /* ---------------------------------------------------------- mouse, touch and keyboard */
  const link = e => { const a = e.target.closest?.("a[href]"); return a && a.origin === location.origin && !a.target && (path(a) === start || order.includes(path(a))) ? a : null; };
  addEventListener("click", e => {
    const a = link(e); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (path(a) === now && a.hash)) return;
    e.preventDefault(); if (path(a) !== now) { push(path(a) + a.hash); open(path(a), 0, a.hash); }
  });
  addEventListener("popstate", () => open(here(), tops[here()]));
  addEventListener("keydown", e => { if (e.key === "Escape" && now !== start) { push(start); open(start); } });
  for (const type of ["pointerover", "pointerdown", "focusin"]) addEventListener(type, e => { const a = link(e); if (a && path(a) !== start) load(path(a)); }, { passive: true });
  addEventListener("load", () => setTimeout(() => { if (!navigator.connection?.saveData) menu.forEach(a => load(path(a))); }, 1200));

  const spot = e => e.clientX + " " + e.clientY; addEventListener("pointermove", e => { mouse = spot(e); }, { capture: true, passive: true });
  for (const { node, g, k } of words) {
    const hover = e => { if (e.pointerType !== "touch" && spot(e) !== rest) Wall.point(g, k); };
    node.addEventListener("pointerenter", hover); node.addEventListener("pointermove", hover);
    node.addEventListener("focus", () => { if (node.matches(":focus-visible")) Wall.point(g, k); }); node.addEventListener("blur", () => Wall.point(-1));
  }
  $("#words").addEventListener("pointerleave", () => Wall.point(-1));

  Wall.start(words, now !== start); if (now !== start) mark(now, true);
  addEventListener("resize", () => { home.inert = now !== start && !Wall.side; });          // after the listener of the words, which works out whether they stay visible
}
