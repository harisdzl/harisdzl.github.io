/* content.js — loads content from content/*.json and renders the site.
   The JSON files are the content contract; admin.html writes to them
   via the GitHub API, so editing content needs no code changes. */

const $main = document.getElementById("main");
const STATUS_CLASS = { idea: "seed", building: "wip", done: "done" };

let DATA = null; // { site, projects, posts, ideas }

/* ---------- load ---------- */

async function loadContent() {
  const [site, projects, posts, ideas] = await Promise.all(
    ["site", "projects", "posts", "ideas"].map((n) =>
      fetch(`content/${n}.json`).then((r) => r.json())
    )
  );
  DATA = { site, projects, posts, ideas };
  if (site.accent) document.documentElement.style.setProperty("--accent", site.accent);
  document.title = `${DATA.site.name.toLowerCase()}@web`;
}

/* ---------- helpers ---------- */

function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html !== undefined) n.innerHTML = html;
  return n;
}

function heading(text) {
  return el("h2", null, `<span class="mark">▮</span> ${esc(text)}`);
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])
  );
}

function fmtDate(d) {
  try {
    return new Date(d + "T00:00:00").toLocaleDateString("en-US", {
      year: "numeric", month: "short", day: "numeric",
    });
  } catch { return d; }
}

/* ---------- renderers ---------- */

function renderHome() {
  const { site, projects } = DATA;
  const frag = document.createDocumentFragment();
  const intro = el("div", "intro");
  site.about.split("\n\n").forEach((p) => intro.appendChild(el("p", null, esc(p))));
  frag.appendChild(intro);

  if (projects.length) {
    const list = el("div", "list");
    projects.forEach((p) => list.appendChild(projectRow(p)));
    frag.appendChild(list);
  }
  return frag;
}

function projectRow(p) {
  const row = el("a", "row");
  row.href = `#/work/${p.slug}`;
  const tags = (p.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join(" ");
  row.innerHTML =
    `<span class="title">${esc(p.title)}</span>` +
    (p.desc ? `<p class="desc">${esc(p.desc)}</p>` : "") +
    `<span class="meta"><span>${esc(p.year || "")}</span> ${tags}${p.app ? ' <span class="appflag">▸ app</span>' : ""}</span>`;
  return row;
}

function renderWork() {
  const frag = document.createDocumentFragment();
  frag.appendChild(heading("work"));
  const list = el("div", "list");
  DATA.projects.forEach((p) => list.appendChild(projectRow(p)));
  frag.appendChild(list);
  return frag;
}

function renderWorkDetail(slug) {
  const p = DATA.projects.find((x) => x.slug === slug);
  if (!p) return renderWork();
  const frag = document.createDocumentFragment();
  frag.appendChild(heading(p.title));
  frag.appendChild(el("p", "desc", esc(p.desc || "")));
  const tags = (p.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join(" ");
  frag.appendChild(el("div", "meta", `${esc(p.year || "")} ${tags}`));

  if (p.app) {
    const frame = el("div", "appframe");
    const iframe = el("iframe");
    iframe.src = `apps/${p.app}.html`;
    iframe.setAttribute("loading", "lazy");
    iframe.setAttribute("title", p.title);
    frame.appendChild(iframe);
    frag.appendChild(frame);
  }
  return frag;
}

function renderWriting() {
  const frag = document.createDocumentFragment();
  frag.appendChild(heading("writing"));
  const list = el("div", "list");
  DATA.posts.forEach((post) => {
    const row = el("a", "row");
    row.href = `#/writing/${post.slug}`;
    const tags = (post.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join(" ");
    row.innerHTML =
      `<span class="title">${esc(post.title)}</span>` +
      `<span class="meta"><span>${fmtDate(post.date)}</span> ${tags}</span>`;
    list.appendChild(row);
  });
  frag.appendChild(list);
  return frag;
}

function renderWritingDetail(slug) {
  const post = DATA.posts.find((x) => x.slug === slug);
  if (!post) return renderWriting();
  const frag = document.createDocumentFragment();
  frag.appendChild(heading(post.title));
  frag.appendChild(el("div", "meta", fmtDate(post.date)));
  const body = el("article", "body");
  (post.body || []).forEach((para) => body.appendChild(el("p", null, esc(para))));
  frag.appendChild(body);
  return frag;
}

function renderIdeas() {
  const frag = document.createDocumentFragment();
  frag.appendChild(heading("ideas"));
  const list = el("div", "list");
  DATA.ideas.forEach((idea) => {
    const row = el("div", "row static");
    const cls = STATUS_CLASS[idea.status] || "seed";
    row.innerHTML =
      `<span class="title">${esc(idea.title)}</span>` +
      (idea.note ? `<p class="desc">${esc(idea.note)}</p>` : "") +
      `<span class="meta"><span class="status ${cls}">${esc(idea.status)}</span></span>`;
    list.appendChild(row);
  });
  frag.appendChild(list);
  return frag;
}

function renderAbout() {
  const { site } = DATA;
  const frag = document.createDocumentFragment();
  frag.appendChild(heading("about"));
  const intro = el("div", "intro");
  site.about.split("\n\n").forEach((p) => intro.appendChild(el("p", null, esc(p))));
  frag.appendChild(intro);
  const contact = el("div", "meta");
  contact.innerHTML = `reach me at <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>`;
  frag.appendChild(contact);
  return frag;
}

/* ---------- router ---------- */

function rout() {
  const hash = location.hash.replace(/^#\/?/, "");
  const [section, slug] = hash.split("/");
  let node;
  let nav = "home";
  switch (section) {
    case "work":
      node = slug ? renderWorkDetail(slug) : renderWork();
      nav = "work"; break;
    case "writing":
      node = slug ? renderWritingDetail(slug) : renderWriting();
      nav = "writing"; break;
    case "ideas":
      node = renderIdeas(); nav = "ideas"; break;
    case "about":
      node = renderAbout(); nav = "about"; break;
    default:
      node = renderHome(); nav = "home";
  }
  $main.replaceChildren(node);
  document.querySelectorAll("[data-nav]").forEach((a) =>
    a.classList.toggle("active", a.dataset.nav === nav)
  );
}

/* ---------- command palette ---------- */

const palette = document.getElementById("palette");
const paletteInput = document.getElementById("palette-input");
const paletteResults = document.getElementById("palette-results");
let paletteItems = [];
let paletteSel = 0;

function buildPaletteItems() {
  const items = [
    { label: "home", href: "#/" },
    { label: "work", href: "#/work" },
    { label: "writing", href: "#/writing" },
    { label: "ideas", href: "#/ideas" },
    { label: "about", href: "#/about" },
  ];
  DATA.projects.forEach((p) =>
    items.push({ label: p.title, sub: "work", href: `#/work/${p.slug}` }));
  DATA.posts.forEach((post) =>
    items.push({ label: post.title, sub: "writing", href: `#/writing/${post.slug}` }));
  return items;
}

function openPalette() {
  paletteItems = buildPaletteItems();
  palette.hidden = false;
  paletteSel = 0;
  paletteInput.value = "";
  drawPalette("");
  paletteInput.focus();
}

function closePalette() {
  palette.hidden = true;
}

function drawPalette(query) {
  const q = query.trim().toLowerCase();
  const matches = paletteItems.filter((i) =>
    !q || i.label.toLowerCase().includes(q) || (i.sub || "").includes(q));
  paletteSel = Math.min(paletteSel, Math.max(0, matches.length - 1));
  paletteResults.replaceChildren(...matches.map((item, idx) => {
    const li = el("li", idx === paletteSel ? "sel" : "");
    li.innerHTML = `<span class="pmark">&gt;</span>${esc(item.label)}` +
      (item.sub ? ` <span class="psub">${esc(item.sub)}</span>` : "");
    li.addEventListener("mousedown", (e) => { e.preventDefault(); go(item.href); });
    return li;
  }));
}

function go(href) {
  closePalette();
  location.hash = href;
}

paletteInput.addEventListener("input", () => { paletteSel = 0; drawPalette(paletteInput.value); });
paletteInput.addEventListener("keydown", (e) => {
  if (e.key === "Escape") return closePalette();
  if (e.key === "ArrowDown") { paletteSel++; drawPalette(paletteInput.value); e.preventDefault(); }
  if (e.key === "ArrowUp") { paletteSel--; drawPalette(paletteInput.value); e.preventDefault(); }
  if (e.key === "Enter") {
    const q = paletteInput.value.trim().toLowerCase();
    const matches = paletteItems.filter((i) =>
      !q || i.label.toLowerCase().includes(q) || (i.sub || "").includes(q));
    if (matches[paletteSel]) go(matches[paletteSel].href);
  }
});
palette.addEventListener("mousedown", (e) => { if (e.target === palette) closePalette(); });

/* ---------- keyboard shortcuts ---------- */

document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    palette.hidden ? openPalette() : closePalette();
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.matches("input, textarea, [contenteditable]")) return;
  switch (e.key) {
    case "h": location.hash = "#/"; break;
    case "w": location.hash = "#/work"; break;
    case "r": location.hash = "#/writing"; break; // r for wr
    case "i": location.hash = "#/ideas"; break;
  }
});

/* ---------- boot ---------- */

(async function boot() {
  document.getElementById("year").textContent = new Date().getFullYear();
  await loadContent();
  document.getElementById("foot-name").textContent = DATA.site.name;
  window.addEventListener("hashchange", rout);
  rout();
})();
