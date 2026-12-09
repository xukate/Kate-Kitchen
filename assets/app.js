/* Kate 私房菜 —— 读取 data/menu.json 和 recipes/*.md，渲染菜单与菜谱 */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const menuEl = $("#menu");
  const catsEl = $("#cats");
  const dlg = $("#dish");
  let MENU = null;

  // ---------- 极简 Markdown 渲染（标题 / 列表 / 引用 / 加粗 / 段落）----------
  function esc(s) {
    return s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }
  function inline(s) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/\[(.+?)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  }
  function md(src) {
    const lines = src.replace(/\r/g, "").split("\n");
    let html = "", list = null, para = [];
    const flushP = () => { if (para.length) { html += `<p>${inline(para.join(""))}</p>`; para = []; } };
    const flushL = () => { if (list) { html += `</${list}>`; list = null; } };
    for (const raw of lines) {
      const line = raw.trim();
      let m;
      if (!line) { flushP(); flushL(); continue; }
      if ((m = line.match(/^(#{1,4})\s+(.*)$/))) {
        flushP(); flushL();
        const lv = Math.min(m[1].length + 1, 4);
        html += `<h${lv}>${inline(m[2])}</h${lv}>`;
      } else if ((m = line.match(/^[-*]\s+(.*)$/))) {
        flushP(); if (list !== "ul") { flushL(); html += "<ul>"; list = "ul"; }
        html += `<li>${inline(m[1])}</li>`;
      } else if ((m = line.match(/^\d+[.)、]\s*(.*)$/))) {
        flushP(); if (list !== "ol") { flushL(); html += "<ol>"; list = "ol"; }
        html += `<li>${inline(m[1])}</li>`;
      } else if ((m = line.match(/^>\s?(.*)$/))) {
        flushP(); flushL();
        html += `<blockquote>${inline(m[1])}</blockquote>`;
      } else {
        flushL(); para.push(line);
      }
    }
    flushP(); flushL();
    return html;
  }

  // ---------- 渲染菜单 ----------
  function render(menu) {
    const r = menu.restaurant || {};
    if (r.name) { $("#site-name").textContent = r.name; document.title = r.name; }
    if (r.tagline) $("#site-tagline").textContent = r.tagline;
    if (r.footer) $("#foot-text").textContent = r.footer;

    const byCat = {};
    menu.dishes.forEach(d => (byCat[d.category] ||= []).push(d));

    catsEl.innerHTML = menu.categories
      .filter(c => byCat[c.id])
      .map(c => `<a href="#cat-${c.id}" data-cat="${c.id}">${esc(c.name)}</a>`).join("");

    menuEl.innerHTML = menu.categories.filter(c => byCat[c.id]).map(c => `
      <section class="section" id="cat-${c.id}">
        <div class="section-head">
          <h2>${esc(c.name)}</h2>
          ${c.en ? `<span class="en">${esc(c.en)}</span>` : ""}
          ${c.desc ? `<span class="desc">${esc(c.desc)}</span>` : ""}
        </div>
        <div class="grid">
          ${byCat[c.id].map(d => `
            <button class="card" data-id="${d.id}" aria-label="${esc(d.name)}">
              <div class="ph">${d.images && d.images[0]
                ? `<img src="images/${d.images[0]}" alt="${esc(d.name)}" loading="lazy">`
                : `<span class="noimg">${esc(d.name[0])}</span>`}</div>
              <div class="meta"><h3>${esc(d.name)}${d.name_en ? ` <small class="en">${esc(d.name_en)}</small>` : ""}</h3>${d.desc ? `<p>${esc(d.desc)}</p>` : ""}${d.desc_en ? `<p class="en">${esc(d.desc_en)}</p>` : ""}</div>
            </button>`).join("")}
        </div>
      </section>`).join("") || `<p class="empty">菜单还在准备中……</p>`;

    menuEl.addEventListener("click", e => {
      const card = e.target.closest(".card");
      if (card) location.hash = "dish/" + card.dataset.id;
    });

    // 滚动时高亮当前分类
    const links = [...catsEl.querySelectorAll("a")];
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          const id = en.target.id.slice(4);
          links.forEach(a => a.classList.toggle("on", a.dataset.cat === id));
        }
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    document.querySelectorAll(".section").forEach(s => io.observe(s));
  }

  // ---------- 菜品详情 ----------
  async function openDish(id) {
    const d = MENU.dishes.find(x => x.id === id);
    if (!d) return;
    const cat = MENU.categories.find(c => c.id === d.category);
    $("#d-cat").textContent = cat ? cat.name : "";
    $("#d-name").textContent = d.name;
    $("#d-desc").textContent = d.desc || "";
    $("#d-en").textContent = d.name_en || "";
    $("#d-desc-en").textContent = d.desc_en || "";
    const img = $("#d-img");
    const imgs = d.images || [];
    img.src = imgs[0] ? "images/" + imgs[0] : "";
    img.alt = d.name;
    const thumbs = $("#d-thumbs");
    thumbs.innerHTML = imgs.length > 1
      ? imgs.map((f, i) => `<button class="${i ? "" : "on"}" data-src="images/${f}"><img src="images/${f}" alt=""></button>`).join("")
      : "";

    const repo = MENU.restaurant && MENU.restaurant.repo;
    const branch = (MENU.restaurant && MENU.restaurant.branch) || "main";
    const edit = $("#d-edit");
    if (repo) { edit.href = `https://github.com/${repo}/edit/${branch}/recipes/${d.id}.md`; edit.hidden = false; }
    else edit.hidden = true;
    $("#d-search").href = "https://www.xiachufang.com/search/?keyword=" + encodeURIComponent(d.search || d.name);

    const box = $("#d-recipe");
    box.innerHTML = "<p>菜谱加载中……</p>";
    if (!dlg.open) dlg.showModal();
    $(".dish-text").scrollTop = 0;
    try {
      const res = await fetch(`recipes/${d.id}.md`, { cache: "no-cache" });
      if (!res.ok) throw new Error(res.status);
      box.innerHTML = md(await res.text());
    } catch {
      box.innerHTML = "<p>这道菜的菜谱还没写好，敬请期待。</p>";
    }
  }

  $("#d-thumbs").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    $("#d-img").src = b.dataset.src;
    [...b.parentNode.children].forEach(x => x.classList.toggle("on", x === b));
  });

  function closeDish() {
    if (dlg.open) dlg.close();
    if (location.hash.startsWith("#dish/")) history.replaceState(null, "", location.pathname + location.search);
  }
  $("#close").addEventListener("click", closeDish);
  dlg.addEventListener("click", e => { if (e.target === dlg) closeDish(); });
  dlg.addEventListener("close", () => {
    if (location.hash.startsWith("#dish/")) history.replaceState(null, "", location.pathname + location.search);
  });

  function route() {
    const m = location.hash.match(/^#dish\/(.+)$/);
    if (m) openDish(decodeURIComponent(m[1]));
  }
  window.addEventListener("hashchange", route);

  fetch("data/menu.json", { cache: "no-cache" })
    .then(r => r.json())
    .then(menu => { MENU = menu; render(menu); route(); })
    .catch(err => {
      menuEl.innerHTML = `<p class="empty">菜单读取失败：${esc(String(err))}<br>如果是直接双击打开的 index.html，请用本地服务器预览（见 README）。</p>`;
    });
})();
