// Test service worker: chạy thật sw.js trong môi trường giả lập (bộ nhớ đệm + mạng giả, bật/tắt mạng được).
// Chạy: npm test
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const SRC = fs.readFileSync(path.join(__dirname, "..", "sw.js"), "utf8");
const BASE = "https://trihtien6.github.io/hydrofit/";

// Nội dung giả cho từng đường dẫn trên "máy chủ".
const PAGES = {
  "": "<title>HydroFit — app</title>",
  "index.html": "<title>HydroFit — app</title>",
  "privacy.html": "<title>Chính sách quyền riêng tư</title>",
  "404.html": "<title>Không tìm thấy trang</title>",
};

const abs = (u) => new URL(typeof u === "string" ? u : u.url, BASE).href;
const key = (u, ignoreSearch) => { const x = new URL(abs(u)); if (ignoreSearch) x.search = ""; return x.href; };

// Cache API tối giản: đủ cho open / put / match / addAll / keys / delete.
function makeCaches() {
  const stores = new Map();
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name);
    return {
      put: async (req, res) => { m.set(key(req), res); },
      match: async (req, o) => {
        if (!(o && o.ignoreSearch)) return m.get(key(req));
        for (const [k, v] of m) if (key(k, true) === key(req, true)) return v;
      },
      addAll: async (list) => { for (const u of list) { env.modes.push(typeof u === "string" ? "default" : u.cache); const r = await env.fetch(new Request(abs(u))); if (!r.ok) throw new Error(u); m.set(key(u), r); } },
    };
  };
  const env = { modes: [] };
  return {
    env, stores,
    api: {
      open,
      keys: async () => [...stores.keys()],
      delete: async (n) => stores.delete(n),
      match: async (req, o) => { for (const n of stores.keys()) { const hit = await (await open(n)).match(req, o); if (hit) return hit.clone(); } },
    },
  };
}

function boot(opts) {
  opts = opts || {};
  const listeners = {};
  const c = makeCaches();
  const net = { online: true, hits: [], inits: [] };
  const fetch = async (req, init) => {
    const url = abs(req);
    net.hits.push(url);
    net.inits.push(init || {});
    if (!net.online) throw new TypeError("Failed to fetch");
    const p = url.startsWith(BASE) ? new URL(url).pathname.slice(new URL(BASE).pathname.length) : null;
    if (p !== null && p in PAGES) return new Response(PAGES[p], { status: 200, headers: { "content-type": "text/html" } });
    if (p !== null && /\.(png|svg|webmanifest|js|jpg)$/.test(p)) return new Response("tệp " + p, { status: 200 });
    return new Response(PAGES["404.html"], { status: 404 });
  };
  c.env.fetch = fetch;
  const self = {
    location: new URL(BASE + "sw.js"),
    addEventListener: (t, f) => { listeners[t] = f; },
    skipWaiting: async () => {},
    clients: { claim: async () => {}, matchAll: async () => [], openWindow: async () => {} },
  };
  for (const [n, s] of Object.entries(opts.oldCaches || {})) c.stores.set(n, new Map(s));
  vm.runInNewContext(SRC, { self, caches: c.api, fetch, URL, Request, Response, Promise, console });

  // Gửi sự kiện như trình duyệt: chờ hết waitUntil / respondWith rồi mới trả kết quả.
  const lifecycle = async (type) => { const w = []; listeners[type]({ waitUntil: (p) => w.push(p) }); await Promise.all(w); };
  const request = async (url, mode) => {
    let out;
    const req = { url: abs(url), method: "GET", mode: mode || "no-cors" };
    listeners.fetch({ request: req, respondWith: (p) => { out = p; } });
    if (!out) return null; // SW bỏ qua → trình duyệt tự tải
    const res = await out;
    await new Promise((r) => setTimeout(r, 10)); // cho các lệnh lưu cache chạy nền xong
    return res;
  };
  const cached = async (u) => { const r = await c.api.match(abs(u)); return r && r.text(); };
  return { lifecycle, nav: (u) => request(u, "navigate"), get: (u) => request(u), net, cached, stores: c.stores, modes: c.env.modes };
}

test("SW cài đặt: lưu đủ các tệp trong SHELL, xoá bộ nhớ của bản cũ", async () => {
  const sw = boot({ oldCaches: { "hydrofit-v1.0.0": [[BASE + "index.html", new Response("cũ")]] } });
  await sw.lifecycle("install");
  await sw.lifecycle("activate");
  const names = [...sw.stores.keys()];
  assert.strictEqual(names.length, 1);
  assert.match(names[0], /^hydrofit-v/);
  assert.match(await sw.cached("./index.html"), /HydroFit — app/);
  assert.match(await sw.cached("./privacy.html"), /quyền riêng tư/);
  assert.match(await sw.cached("./404.html"), /Không tìm thấy/);
  assert.ok(sw.modes.length > 0 && sw.modes.every((m) => m === "reload"), "cài bản mới phải lấy tệp thẳng từ máy chủ, không lấy bản cũ trong bộ nhớ đệm HTTP");
});

test("SW: mở trang quyền riêng tư rồi mất mạng — mở app vẫn ra app, không ra trang khác", async () => {
  const sw = boot();
  await sw.lifecycle("install");
  await sw.lifecycle("activate");
  assert.match(await (await sw.nav("./privacy.html")).text(), /quyền riêng tư/);
  assert.match(await (await sw.nav("./khong-co-trang-nay")).text(), /Không tìm thấy/);

  sw.net.online = false;
  assert.match(await (await sw.nav("./")).text(), /HydroFit — app/);
  assert.match(await (await sw.nav("./index.html")).text(), /HydroFit — app/);
  assert.match(await (await sw.nav("./index.html?utm_source=zalo")).text(), /HydroFit — app/);
  assert.match(await (await sw.nav("./privacy.html")).text(), /quyền riêng tư/, "trang quyền riêng tư cũng mở được khi mất mạng");
  assert.match(await (await sw.nav("./khong-co-trang-nay")).text(), /HydroFit — app/, "trang lạ khi mất mạng → về app");
});

test("SW: trang lỗi 404 không được lưu vào bộ nhớ offline", async () => {
  const sw = boot();
  await sw.lifecycle("install");
  const res = await sw.nav("./khong-co-trang-nay");
  assert.strictEqual(res.status, 404);
  assert.strictEqual(await sw.cached("./khong-co-trang-nay"), undefined);
  assert.match(await sw.cached("./index.html"), /HydroFit — app/);
});

test("SW: có mạng thì trang chính lấy bản mới nhất từ máy chủ", async () => {
  const sw = boot();
  await sw.lifecycle("install");
  sw.net.hits.length = 0; sw.net.inits.length = 0;
  await sw.nav("./");
  assert.deepStrictEqual(sw.net.hits, [BASE], "trang chính phải hỏi máy chủ trước");
  assert.strictEqual(sw.net.inits[0].cache, "no-cache", "phải bỏ qua bộ nhớ đệm HTTP để không mở bản web cũ");
});

test("SW: tệp tĩnh lấy từ bộ nhớ (chạy được khi mất mạng); tệp ngoài trang không bị chặn", async () => {
  const sw = boot();
  await sw.lifecycle("install");
  sw.net.online = false;
  assert.strictEqual((await sw.get("./icons/icon-192.png")).status, 200);
  assert.strictEqual(await sw.get("https://gc.zgo.at/count.js"), null, "tệp của trang khác để trình duyệt tự tải");
});
