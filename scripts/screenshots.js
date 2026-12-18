// Chụp lại ảnh màn hình trong docs/screenshots/ (390×844) và og-image.jpg (1200×630).
// Chạy: npm run screenshots
// Cần Chrome hoặc Edge trên máy (đặt biến CHROME=đường_dẫn nếu không tìm thấy). Không cần thư viện:
// script tự mở một máy chủ tĩnh, điều khiển Chrome chạy ngầm qua DevTools Protocol (WebSocket có sẵn trong Node ≥ 22),
// nạp dữ liệu mẫu 7 ngày bằng chính hàm demoData() của app rồi chụp từng màn.
// Ảnh được kiểm tra (đúng kích thước, không trống, không lỗi JS) trước khi ghi; có ảnh hỏng thì không ghi tệp nào.
// Ảnh chụp ở chế độ "giảm chuyển động" để không bắt giữa chừng hiệu ứng.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const http = require("node:http");
const { spawn } = require("node:child_process");

const root = path.join(__dirname, "..");
const shotDir = path.join(root, "docs", "screenshots");
const PORT = 5199, DEBUG = 9339;
const W = 390, H = 844;

function findChrome(){
  const c = [process.env.CHROME,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].filter(Boolean);
  const hit = c.find((p) => fs.existsSync(p));
  if(!hit){ console.error("Không tìm thấy Chrome/Edge. Đặt biến CHROME=đường_dẫn_tới_chrome."); process.exit(1); }
  return hit;
}

const TYPES = {".html":"text/html; charset=utf-8", ".js":"text/javascript", ".css":"text/css", ".json":"application/json",
  ".webmanifest":"application/manifest+json", ".png":"image/png", ".jpg":"image/jpeg", ".svg":"image/svg+xml"};
function serve(){
  return new Promise((res) => {
    const srv = http.createServer((req, out) => {
      const p = path.normalize(path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname)));
      if(!p.startsWith(root)){ out.writeHead(403); return out.end(); }
      const f = fs.existsSync(p) && fs.statSync(p).isDirectory() ? path.join(p, "index.html") : p;
      if(!fs.existsSync(f)){ out.writeHead(404); return out.end(); }
      out.writeHead(200, {"Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store"});
      fs.createReadStream(f).pipe(out);
    });
    srv.listen(PORT, "127.0.0.1", () => res(srv));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJSON(u){ for(let i = 0; i < 50; i++){ try{ return await (await fetch(u)).json(); }catch(e){ await sleep(200); } } throw new Error("Chrome không mở cổng " + u); }

function cdp(wsUrl){
  const ws = new WebSocket(wsUrl);
  let id = 0; const wait = new Map(), events = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if(d.id && wait.has(d.id)){ const w = wait.get(d.id); wait.delete(d.id); d.error ? w.rej(new Error(d.error.message)) : w.res(d.result); }
    else events.push(d);
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; wait.set(i, {res, rej}); ws.send(JSON.stringify({id:i, method, params})); });
  return new Promise((res) => { ws.onopen = () => res({send, events, close: () => ws.close()}); });
}

async function main(){
  const srv = await serve();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "hydrofit-shots-"));
  const chrome = spawn(findChrome(), ["--headless=new", "--remote-debugging-port=" + DEBUG, "--user-data-dir=" + profile,
    "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--force-color-profile=srgb", "--lang=vi", "about:blank"], {stdio:"ignore"});
  try{
    const list = await getJSON("http://127.0.0.1:" + DEBUG + "/json/list");
    const page = list.find((t) => t.type === "page");
    const c = await cdp(page.webSocketDebuggerUrl);
    await c.send("Page.enable"); await c.send("Runtime.enable");
    // lỗi JS trong trang = ảnh không đáng tin
    const pageErrors = () => c.events.filter((d) => d.method === "Runtime.exceptionThrown")
      .map((d) => d.params.exceptionDetails.exception ? d.params.exceptionDetails.exception.description : d.params.exceptionDetails.text);
    const js = async (expr) => {
      const r = await c.send("Runtime.evaluate", {expression: "(async () => { " + expr + " })()", awaitPromise: true, returnByValue: true});
      if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception ? r.exceptionDetails.exception.description : r.exceptionDetails.text);
      return r.result.value;
    };
    const lastSize = {w:0, h:0};
    const size = (w, h, mobile) => { lastSize.w = w; lastSize.h = h; return c.send("Emulation.setDeviceMetricsOverride", {width:w, height:h, deviceScaleFactor:1, mobile}); };
    // Ảnh chụp xong giữ trong bộ nhớ; chỉ ghi ra đĩa khi tất cả đều qua kiểm tra (ảnh hỏng không đè ảnh tốt)
    const shots = [];
    const shot = async (file, quality = 86) => {
      await sleep(350);
      const r = await c.send("Page.captureScreenshot", {format:"jpeg", quality});
      shots.push({file, data: r.data, w: lastSize.w, h: lastSize.h});
    };
    const open = async (url) => { await c.send("Page.navigate", {url}); await sleep(1500); };

    // giờ giả 18:30 để dữ liệu mẫu "hôm nay" đã có nước và bữa ăn (chụp lúc sáng sớm thì hôm nay còn trống)
    await c.send("Page.addScriptToEvaluateOnNewDocument", {source: `(() => {
      const T = new Date(); T.setHours(18, 30, 0, 0); const off = T.getTime() - Date.now(), D = Date;
      class FakeDate extends D { constructor(...a){ if(a.length === 0) super(D.now() + off); else super(...a); } static now(){ return D.now() + off; } }
      window.Date = FakeDate;
    })();`});
    await size(W, H, true);
    await c.send("Emulation.setEmulatedMedia", {features:[{name:"prefers-reduced-motion", value:"reduce"}, {name:"prefers-color-scheme", value:"light"}]});
    await open("http://127.0.0.1:" + PORT + "/index.html");

    console.log("Chụp ảnh màn hình " + W + "×" + H + ":");
    // 0 — màn chào (dữ liệu trống)
    await js('await ready; document.getElementById("o-name").value = "Tiến"; window.scrollTo(0,0);');
    await shot(path.join(shotDir, "0-chao.jpg"));
    // nạp hồ sơ + dữ liệu mẫu 7 ngày
    await js(`
      document.getElementById("onb").classList.remove("show");
      Object.assign(S.profile, {name:"Tiến", weight:68, height:170, age:28, gender:"male", activity:1.375});
      S.onboarded = true; S.ui = {theme:"light", text:"normal", motion:"auto"};
      Object.assign(S, demoData()); applyUI(); commit();
      document.getElementById("toast").classList.remove("show");`);
    const view = async (v, scrollSel) => js(`showView("${v}"); window.scrollTo(0,0);
      ${scrollSel ? `const el = document.querySelector(${JSON.stringify(scrollSel)}); if(el) window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 90);` : ""}
      document.getElementById("toast").classList.remove("show");`);
    await view("home"); await shot(path.join(shotDir, "1-tong-quan.jpg"));
    await view("water"); await shot(path.join(shotDir, "2-nuoc.jpg"));
    await js('showView("water"); openCup();'); await shot(path.join(shotDir, "8-coc-nuoc.jpg"));
    await js('closeCup();');
    await view("food");
    await js('const t = document.getElementById("ft-text"); t.value = "2 bát cơm, 1 quả trứng rán, 2 lạng thịt bò, rau luộc, 1 ly trà sữa"; document.getElementById("ft-parse").click();');
    await shot(path.join(shotDir, "3-go-mon.jpg"));
    await view("food", "#an-sect"); await shot(path.join(shotDir, "4-phan-tich.jpg"));
    await js('setGoalType("lose"); document.getElementById("g-target").value = 63; document.getElementById("g-save").click();');
    await view("ex", "#goal-out"); await shot(path.join(shotDir, "5-lo-trinh.jpg"));
    await view("ex", "#pl-head"); await shot(path.join(shotDir, "6-ke-hoach-tap.jpg"));
    await js('showView("set"); document.getElementById("fold-about").open = true;');
    await view("set", "#fold-about"); await shot(path.join(shotDir, "7-tac-gia.jpg"));
    await js('showView("home"); window.scrollTo(0,0); document.getElementById("ava").click();');
    await shot(path.join(shotDir, "9-menu-nhanh.jpg"));
    await js('closeQmenu(); S.ui.theme = "dark"; applyUI(); showView("home"); window.scrollTo(0,0);');
    await shot(path.join(shotDir, "10-giao-dien-toi.jpg"));
    // khung máy tính 1280×800 (giao diện sáng) để xem bố cục desktop bằng ảnh thật
    await js('S.ui.theme = "light"; applyUI(); showView("home"); window.scrollTo(0,0);');
    await size(1280, 800, false);
    await shot(path.join(shotDir, "11-may-tinh.jpg"));

    // og-image: ghép 2 ảnh vào khung 1200×630
    console.log("Ghép og-image 1200×630:");
    await c.send("Emulation.setEmulatedMedia", {features:[{name:"prefers-reduced-motion", value:"reduce"}]});
    await size(1200, 630, false);
    await open("http://127.0.0.1:" + PORT + "/scripts/og.html");
    // dùng ảnh vừa chụp (chưa ghi ra đĩa) cho 2 điện thoại trong khung
    const byName = (n) => shots.find((x) => path.basename(x.file) === n).data;
    await js(`const im = document.querySelectorAll(".phone img");
      im[0].src = "data:image/jpeg;base64,${byName("1-tong-quan.jpg")}";
      im[1].src = "data:image/jpeg;base64,${byName("8-coc-nuoc.jpg")}";
      await Promise.all([...im].map((i) => i.decode()));`);
    await shot(path.join(root, "og-image.jpg"), 90);

    // Kiểm tra từng ảnh trong chính Chrome: đúng kích thước, không trống một màu, đủ chi tiết
    console.log("Kiểm tra ảnh:");
    const errs = pageErrors();
    if(errs.length) throw new Error("Trang báo lỗi JS khi chụp:\n" + errs.join("\n"));
    await open("about:blank");
    const bad = [];
    for(const sh of shots){
      const st = await js(`
        const img = new Image(); img.src = "data:image/jpeg;base64,${sh.data}"; await img.decode();
        const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height;
        const g = cv.getContext("2d"); g.drawImage(img, 0, 0);
        const d = g.getImageData(0, 0, cv.width, cv.height).data;
        let n = 0, sum = 0, sq = 0, edges = 0, prev = 0;
        for(let i = 0; i < d.length; i += 4 * 7){ const l = 0.2126*d[i] + 0.7152*d[i+1] + 0.0722*d[i+2]; sum += l; sq += l*l; n++; if(Math.abs(l - prev) > 24) edges++; prev = l; }
        const mean = sum / n;
        return {w: img.width, h: img.height, sd: Math.sqrt(Math.max(0, sq / n - mean * mean)), edges: edges / n};`);
      const name = path.relative(root, sh.file);
      const why = [];
      if(st.w !== sh.w || st.h !== sh.h) why.push("kích thước " + st.w + "×" + st.h + ", cần " + sh.w + "×" + sh.h);
      if(st.sd < 12) why.push("gần như một màu (độ lệch " + st.sd.toFixed(1) + ")");
      if(st.edges < 0.01) why.push("quá ít chi tiết (" + (st.edges * 100).toFixed(2) + "% điểm có nét)");
      if(Buffer.byteLength(sh.data, "base64") < 12000) why.push("tệp quá nhỏ");
      if(why.length) bad.push(name + ": " + why.join("; "));
      else console.log("  ✓ " + name + "  (" + st.w + "×" + st.h + ", độ lệch " + st.sd.toFixed(0) + ")");
    }
    if(bad.length) throw new Error("Ảnh hỏng, không ghi tệp nào:\n  ✗ " + bad.join("\n  ✗ "));
    for(const sh of shots) fs.writeFileSync(sh.file, Buffer.from(sh.data, "base64"));
    console.log("Đã ghi " + shots.length + " ảnh.");
    c.close();
  } finally {
    chrome.kill(); srv.close();
    await sleep(300);
    try{ fs.rmSync(profile, {recursive:true, force:true}); }catch(e){}
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
