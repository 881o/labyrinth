"use strict";

(function () {
  const $ = (id) => document.getElementById(id);
  const els = {
    run: $("runBtn"), reset: $("resetBtn"), speed: $("speed"),
    urlbar: $("urlbar"), pageView: $("pageView"),
    title: $("pgTitle"), meta: $("pgMeta"), body: $("pgBody"), links: $("pgLinks"),
    pages: $("stPages"), depth: $("stDepth"), time: $("stTime"), tokens: $("stTokens"),
    log: $("log"), demo: $("demo"), tabBot: $("tabBot"), tabHuman: $("tabHuman"),
    canvas: $("maze")
  };
  const ctx = els.canvas.getContext("2d");
  const COLS = 20, ROWS = 9, MAX_TRAIL = 160, MAX_LOG = 60;
  const START = { x: 0, y: 4 };

  let state;            // ボット側の状態（表示中の視点とは独立）
  let view = "bot";
  let running = false;
  let timer = 0;        // 予約は常に1本だけ

  /* ---------- formatting / log ---------- */
  const fmt = (n) => n.toLocaleString("ja-JP");
  const pad = (n) => String(n).padStart(2, "0");

  function setValue(el, parts) {
    el.replaceChildren(...parts.map(([value, unit]) => {
      const frag = document.createDocumentFragment();
      const small = document.createElement("small");
      small.textContent = unit;
      frag.append(String(value), small);
      return frag;
    }));
  }

  function log(message, cls) {
    const atBottom = els.log.scrollHeight - els.log.scrollTop - els.log.clientHeight < 24;
    const s = Math.floor(state.seconds);
    const line = document.createElement("div");
    const time = document.createElement("span");
    time.className = "t";
    time.textContent = `[${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}] `;
    line.append(time, message);
    if (cls) line.className = cls;
    els.log.append(line);
    while (els.log.children.length > MAX_LOG) els.log.firstChild.remove();
    if (atBottom) els.log.scrollTop = els.log.scrollHeight;
  }

  function updateStats() {
    els.pages.textContent = fmt(state.pages);
    setValue(els.depth, [[state.depth, " 階層"]]);
    const s = Math.floor(state.seconds);
    if (s < 60) setValue(els.time, [[s, "秒"]]);
    else if (s < 3600) setValue(els.time, [[Math.floor(s / 60), "分"], [s % 60, "秒"]]);
    else setValue(els.time, [[(s / 3600).toFixed(1), "時間"]]);
    els.tokens.textContent = fmt(state.tokens);
  }

  /* ---------- maze ---------- */
  function walk() {
    const trail = state.trail;
    const here = trail[trail.length - 1];
    const prev = trail[trail.length - 2];
    let moves = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => ({ x: here.x + dx, y: here.y + dy }))
      .filter((p) => p.x >= 0 && p.x < COLS && p.y >= 0 && p.y < ROWS);
    const forward = moves.filter((p) => !prev || p.x !== prev.x || p.y !== prev.y);
    if (forward.length) moves = forward;
    trail.push(pick(moves));
    if (trail.length > MAX_TRAIL) trail.shift();
  }

  function drawMaze() {
    const { clientWidth: w, clientHeight: h } = els.canvas;
    if (!w || !h) return;
    const dpr = window.devicePixelRatio || 1;
    els.canvas.width = Math.round(w * dpr);
    els.canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const css = getComputedStyle(document.documentElement);
    const color = (name) => css.getPropertyValue(name).trim();
    const cw = w / COLS, ch = h / ROWS;
    const X = (p) => (p.x + 0.5) * cw;
    const Y = (p) => (p.y + 0.5) * ch;
    const dot = (p, r, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(X(p), Y(p), r, 0, Math.PI * 2);
      ctx.fill();
    };

    ctx.strokeStyle = color("--line");
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= COLS; i += 2) { ctx.moveTo(i * cw, 0); ctx.lineTo(i * cw, h); }
    for (let j = 0; j <= ROWS; j += 3) { ctx.moveTo(0, j * ch); ctx.lineTo(w, j * ch); }
    ctx.stroke();

    ctx.strokeStyle = color("--accent");
    ctx.lineWidth = 2;
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.beginPath();
    state.trail.forEach((p, i) => (i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p))));
    ctx.stroke();

    dot(START, 5, color("--green"));
    ctx.font = "700 11px sans-serif";
    ctx.fillText("入口", 2, Y(START) - 9);
    if (state.trail.length > 1) dot(state.trail[state.trail.length - 1], 4, color("--accent"));
  }

  /* ---------- page rendering ---------- */
  function setUrl(path) {
    const host = document.createElement("b");
    host.textContent = "example-blog.jp";
    els.urlbar.replaceChildren("https://", host, path);
  }

  function paragraph(text) {
    const p = document.createElement("p");
    p.className = "body";
    p.textContent = text;
    return p;
  }

  function renderPage() {
    const page = state.current;
    setUrl(page.path);
    els.title.textContent = page.title;
    els.meta.textContent = `カテゴリ：${page.topic.name} ｜ 深度 ${page.depth} 階層目のページ`;
    els.body.replaceChildren(...page.paras.map(paragraph));
    els.links.replaceChildren(...page.links.map((link) => {
      const li = document.createElement("li");
      const button = document.createElement("button");
      const rel = document.createElement("span");
      button.type = "button";
      rel.className = "rel mono";
      rel.textContent = "nofollow";
      button.append(link.text, rel);
      button.addEventListener("click", () => {
        setRunning(true);
        follow(link, button, 420);
      });
      li.append(button);
      return li;
    }));
    els.pageView.classList.remove("enter");
    void els.pageView.offsetWidth; // アニメーションを再実行
    els.pageView.classList.add("enter");
  }

  function renderHuman() {
    setUrl("/");
    els.title.textContent = "トップページ（本物）";
    els.meta.textContent = "表示速度 0.4秒 ｜ 迷宮へのリンクは画面に表示されません";
    els.body.replaceChildren(paragraph("人間が見ているのはこの本物のページだけです。おとりページへのリンクは隠されていて、目に触れることはありません。巡回中のボットは、今も裏側でさまよい続けています（右の数値とログで確認できます）。"));
    const li = document.createElement("li");
    li.className = "real-link";
    li.textContent = "→ 本物の記事一覧へ（通常のリンク）";
    els.links.replaceChildren(li);
  }

  /* ---------- crawling ---------- */
  const interval = () => 2400 - Number(els.speed.value) * 210; // 2190ms〜300ms

  function follow(link, button, delay) {
    clearTimeout(timer);
    els.links.querySelectorAll(".picked").forEach((b) => b.classList.remove("picked"));
    if (button) button.classList.add("picked");
    timer = setTimeout(() => visit(link), delay);
  }

  function visit(link) {
    if (Math.random() < 0.75) state.depth++;
    state.current = { ...makePage(state.depth), path: link.path };
    state.pages++;
    state.seconds += 1.5 + Math.random() * 3.5;
    state.tokens += 600 + rnd(700);
    walk();
    if (view === "bot") renderPage();
    drawMaze();
    updateStats();

    const n = state.pages;
    log(`GET ${link.path} → 200 OK（おとりページ）`);
    if (n % 12 === 0) log("出口を探索中… 見つかりません", "hot");
    if (n % 23 === 0) log("「出口はこちら」というリンクを発見 → クリック", "hot");
    if (n > 1 && n % 23 === 1) log("…それもおとりページでした", "hot");
    if (n % 40 === 0) log("収集データの検証：このサイト本来の情報 0件", "hot");
    schedule();
  }

  function schedule() {
    clearTimeout(timer);
    if (!running) return;
    const total = interval();
    const highlight = Math.min(420, total / 2);
    timer = setTimeout(() => {
      const index = rnd(state.current.links.length);
      const button = view === "bot" ? els.links.querySelectorAll("button")[index] : null;
      follow(state.current.links[index], button, highlight);
    }, total - highlight);
  }

  function setRunning(next) {
    if (running === next) return;
    running = next;
    els.run.textContent = next ? "クローラーを停止" : "クローラーを放つ";
    els.run.classList.toggle("stop", next);
    if (next) log("クローラーを解放しました。巡回開始…", "ok");
    else log("巡回を一時停止（再開すれば続きからさまよいます）");
  }

  function setView(next) {
    if (view === next) return;
    view = next;
    els.tabBot.setAttribute("aria-pressed", String(next === "bot"));
    els.tabHuman.setAttribute("aria-pressed", String(next === "human"));
    els.demo.classList.toggle("human", next === "human");
    if (next === "bot") {
      renderPage();
      log("視点をボットに切り替え：迷宮の中です", "hot");
    } else {
      renderHuman();
      log("視点を人間に切り替え：迷宮は見えません", "ok");
    }
  }

  function reset() {
    setRunning(false);
    clearTimeout(timer);
    const first = { ...makePage(0), title: "トップページ", path: "/" };
    state = { current: first, pages: 0, depth: 0, seconds: 0, tokens: 0, trail: [START] };
    els.log.replaceChildren();
    if (view === "bot") renderPage(); else renderHuman();
    drawMaze();
    updateStats();
    log("待機中。「クローラーを放つ」を押すと巡回が始まります");
    log(`ページ内の隠しリンクを検出：${first.links.length}件（非表示 / nofollow）`, "hot");
  }

  /* ---------- events ---------- */
  els.run.addEventListener("click", () => {
    setRunning(!running);
    if (running) schedule(); else clearTimeout(timer);
  });
  els.reset.addEventListener("click", reset);
  els.speed.addEventListener("change", () => { if (running) schedule(); });
  els.tabBot.addEventListener("click", () => setView("bot"));
  els.tabHuman.addEventListener("click", () => setView("human"));
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", drawMaze);
  new ResizeObserver(drawMaze).observe(els.canvas);

  reset();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch((e) => console.warn("SW登録に失敗:", e));
    });
  }
})();
