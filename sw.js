"use strict";
const PREFIX = "ai-labyrinth-";
const CACHE = PREFIX + "v1";
const TIMEOUT_MS = 4000;
const CORE = ["./", "index.html", "style.css", "content.js", "app.js", "manifest.webmanifest"];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE.map((url) => new Request(url, { cache: "reload" })));
    // アイコンが未配置でもインストールは成功させる
    await cache.add("image/icon.png").catch(() => {});
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  const isFont = FONT_HOSTS.includes(url.hostname);
  if (request.method !== "GET" || (url.origin !== self.location.origin && !isFont)) return;

  const network = (async () => {
    // 自サイトのファイルはHTTPキャッシュを使わず、更新を確認する
    const response = await fetch(request, isFont ? undefined : { cache: "no-cache" });
    if (response.status === 200 || (isFont && response.type === "opaque")) {
      const copy = response.clone();
      const cache = await caches.open(CACHE);
      await cache.put(request, copy).catch(() => {});
    }
    return response;
  })();

  event.waitUntil(network.catch(() => {}));
  event.respondWith((async () => {
    const fromCache = async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(request);
      if (hit) return hit;
      if (request.mode === "navigate") return cache.match("index.html");
      return undefined;
    };
    let timer;
    const timeout = new Promise((resolve) => { timer = setTimeout(resolve, TIMEOUT_MS); });
    try {
      const response = await Promise.race([network, timeout]);
      if (response) return response;
      return (await fromCache()) || (await network);
    } catch (error) {
      return (await fromCache()) || Response.error();
    } finally {
      clearTimeout(timer);
    }
  })());
});
