// Smoke test cho HydroFit: nạp index.html vào jsdom và kiểm tra luồng chính.
// Chạy: npm test
const { test, afterEach } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");
const { IDBFactory } = require("fake-indexeddb");

const HTML = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

const opened = [];
afterEach(() => { while (opened.length) opened.pop().close(); });

function boot(storage, opts) {
  opts = opts || {};
  const dom = new JSDOM(opts.html || HTML, {
    runScripts: "dangerously",
    url: opts.url || "http://localhost/",
    beforeParse(win) {
      win.scrollTo = () => {};
      win.confirm = () => true;
      win.URL.createObjectURL = () => "blob:test";
      win.URL.revokeObjectURL = () => {};
      if (opts.idb) win.indexedDB = opts.idb;
      if (opts.ua) Object.defineProperty(win.navigator, "userAgent", { value: opts.ua });
      for (const [k, v] of Object.entries(storage || {})) win.localStorage.setItem(k, v);
    },
  });
  const w = dom.window;
  opened.push(w);
  const $ = (id) => w.document.getElementById(id);
  const state = () => JSON.parse(w.localStorage.getItem("hydrofit_v2"));
  const ready = () => w.eval("ready");
  return { dom, w, $, state, ready };
}

test("HTML hợp lệ: kết thúc bằng </html>", async () => {
  assert.match(HTML.trim(), /<\/body>\s*<\/html>$/);
});

test("khởi động không lỗi, mục tiêu nước mặc định 65kg -> 2300 ml", async () => {
  const { $, ready } = boot();
  await ready();
  assert.strictEqual($("wg").textContent, "2.300 ml");
});

test("thêm nước nhanh cập nhật tổng và vòng tròn", async () => {
  const { w, $, state, ready } = boot();
  await ready();
  w.document.querySelector('.qbtn[data-ml="500"]').click();
  w.document.querySelector('.qbtn[data-ml="250"]').click();
  assert.strictEqual(state().water.length, 2);
  assert.strictEqual($("wd").textContent, "750 ml");
});

test("xoá theo id + hoàn tác", async () => {
  const { w, $, state, ready } = boot();
  await ready();
  w.document.querySelector('.qbtn[data-ml="350"]').click();
  w.document.querySelector(".del").click();
  assert.strictEqual(state().water.length, 0);
  $("toast-undo").click();
  assert.strictEqual(state().water.length, 1);
});

test("buổi tập cộng thêm mục tiêu nước và tính calo theo MET", async () => {
  const { $, state, ready } = boot();
  await ready();
  $("ex-act").value = "1"; // Chạy bộ 8.3 MET
  $("ex-min").value = "30";
  $("ex-add").click();
  const ex = state().exercise[0];
  assert.strictEqual(ex.kcal, Math.round(8.3 * 65 * 0.5));
  assert.strictEqual($("wg").textContent, "2.650 ml"); // 2275 + 360 -> 2650
});

test("tên món được escape (chống chèn HTML)", async () => {
  const { w, $, ready } = boot();
  await ready();
  $("food-name").value = '<img src=x onerror="window.pwned=1">';
  $("food-add").click();
  assert.strictEqual(w.pwned, undefined);
  assert.strictEqual(w.document.querySelectorAll("#food-list img").length, 0);
});

test("migrate dữ liệu v1 (không có id) sang v2", async () => {
  const v1 = {
    profile: { name: "An", weight: 70, height: 175, age: 30, gender: "male", activity: 1.55 },
    water: [{ ml: 300, ts: Date.now() }],
    exercise: [],
    food: [],
  };
  const { $, state, ready } = boot({ hydrofit_v1: JSON.stringify(v1) });
  await ready();
  const s = state();
  assert.ok(s.water[0].id);
  assert.strictEqual(s.profile.burnGoal, 400);
  assert.strictEqual($("greet").textContent, "Chào An");
});

test("dữ liệu hỏng trong localStorage không làm sập app", async () => {
  const { $, ready } = boot({ hydrofit_v2: "{not json" });
  await ready();
  assert.strictEqual($("greet").textContent, "Xin chào");
});

test("nạp dữ liệu mẫu qua hộp thoại trong app", async () => {
  const { w, $, state } = boot();
  $("d-demo").click();
  await new Promise((r) => setTimeout(r, 0));
  assert.ok($("modal").classList.contains("show"));
  $("modal-yes").click();
  await new Promise((r) => setTimeout(r, 0));
  const s = state();
  assert.ok(s.water.length > 20 && s.food.length > 0 && s.exercise.length > 0);
  assert.strictEqual(w.document.querySelectorAll("#hist-bars .bar").length, 7);
});

/* ---------- v3: màn hình chào, nhập món tự do, phân tích, nhắc nhở, PWA ---------- */
const tick = () => new Promise((r) => setTimeout(r, 0));

test("lần đầu mở: hiện màn hình chào, nhập đủ 3 bước thì lưu hồ sơ", async () => {
  const { $, state, ready } = boot();
  await ready();
  assert.ok($("onb").classList.contains("show"));
  $("o-name").value = "Lan"; $("o-age").value = "30"; $("o-gender").value = "female";
  $("o-next").click();
  $("o-weight").value = "52"; $("o-height").value = "158";
  $("o-next").click();
  $("o-acts").querySelector('[data-act="2"]').click();
  $("o-next").click();
  assert.ok(!$("onb").classList.contains("show"));
  const p = state().profile;
  assert.deepStrictEqual([p.name, p.age, p.weight, p.height, p.gender, p.activity], ["Lan", 30, 52, 158, "female", 1.55]);
  assert.strictEqual(state().onboarded, true);
  assert.strictEqual($("wg").textContent, "1.800 ml"); // 52*35=1820 -> 1800
});

test("màn hình chào chặn số không hợp lệ", async () => {
  const { $, ready } = boot();
  await ready();
  $("o-age").value = "5";
  $("o-next").click();
  assert.match($("o-err").textContent, /tuổi/);
});

test("người dùng cũ có dữ liệu không thấy màn hình chào", async () => {
  const v1 = { profile: { weight: 70 }, water: [{ ml: 200, ts: Date.now() }], exercise: [], food: [] };
  const { $, ready } = boot({ hydrofit_v1: JSON.stringify(v1) });
  await ready();
  assert.ok(!$("onb").classList.contains("show"));
});

test("gõ tự do: tách món, số lượng, đơn vị và tính đạm/bột/béo", async () => {
  const { $, state, ready } = boot();
  await ready();
  $("ft-text").value = "2 bát cơm, 1 quả trứng rán và 2 lạng thịt bò, 1 ly trà sữa";
  $("ft-parse").click();
  assert.strictEqual($("ft-preview").querySelectorAll(".prow").length, 4);
  $("ft-add").click();
  const f = state().food;
  assert.strictEqual(f.length, 4);
  const kcal = f.reduce((a, x) => a + x.kcal, 0);
  assert.strictEqual(kcal, 520 + 100 + 500 + 350);
  assert.ok(f.every((x) => typeof x.p === "number"));
  assert.ok(f.find((x) => x.name.startsWith("Trà sữa")).s);
  assert.match($("an-box").textContent, /Đạm/);
  assert.match($("an-box").textContent, /Đồ uống và đồ ngọt: 350 kcal/);
});

test("không nhầm chữ trong tên món thành số lượng (cơm tấm ≠ 8)", async () => {
  const { w, ready } = boot();
  await ready();
  const r = w.eval('parseLine("cơm tấm sườn")');
  assert.strictEqual(r.food.n, "Cơm tấm sườn");
  assert.strictEqual(r.servings, 1);
  assert.strictEqual(w.eval('parseLine("300g ức gà").servings'), 3);
  assert.strictEqual(w.eval('parseLine("nửa ổ bánh mì pate").servings'), 0.5);
});

test("món chưa có: nhập calo rồi app nhớ thành món của bạn", async () => {
  const { w, $, state, ready } = boot();
  await ready();
  $("ft-text").value = "1 bát chè khúc bạch";
  $("ft-parse").click();
  const inp = $("ft-preview").querySelector("input[data-miss]");
  assert.ok(inp);
  assert.ok($("ft-add").disabled);
  inp.value = "280";
  inp.dispatchEvent(new w.Event("change", { bubbles: true }));
  $("ft-add").click();
  assert.strictEqual(state().food[0].kcal, 280);
  assert.strictEqual(state().customFoods[0].k, 280);
  // lần sau gõ lại thì nhận ra luôn
  $("ft-text").value = "chè khúc bạch";
  $("ft-parse").click();
  assert.strictEqual($("ft-preview").querySelectorAll("input[data-miss]").length, 0);
});

test("tìm món trong danh sách, gõ không dấu", async () => {
  const { w, $, ready } = boot();
  await ready();
  $("food-search").value = "bun bo";
  $("food-search").dispatchEvent(new w.Event("input"));
  const chips = [...w.document.querySelectorAll("#food-chips .chip")].map((c) => c.textContent);
  assert.ok(chips.some((t) => t.includes("Bún bò Huế")));
  assert.ok(chips.length < 5);
});

test("nhắc uống nước: lưu cài đặt và tạo file lịch .ics", async () => {
  const { w, $, state } = boot();
  $("r-start").value = "08:00"; $("r-end").value = "10:00"; $("r-every").value = "60";
  $("r-on").checked = true;
  $("r-on").dispatchEvent(new w.Event("change"));
  await tick();
  const r = state().reminder;
  assert.deepStrictEqual([r.on, r.start, r.end, r.every], [true, "08:00", "10:00", 60]);
  const ics = w.eval("buildIcs()");
  assert.strictEqual((ics.match(/BEGIN:VEVENT/g) || []).length, 3); // 8h, 9h, 10h
  assert.match(ics, /RRULE:FREQ=DAILY/);
});

test("danh sách món: mỗi món thuộc đúng 1 nhóm, mặc định chỉ hiện nhóm Hay dùng gọn", async () => {
  const { w, $, ready } = boot();
  await ready();
  const foods = w.eval("FOODS.map(f => f.n)"), cats = w.eval("FOOD_CATS.filter(c => c.f)");
  for (const n of foods) assert.strictEqual(cats.filter((c) => c.f.includes(n)).length, 1, n);
  for (const c of cats) for (const n of c.f) assert.ok(foods.includes(n), "nhóm " + c.id + " có món lạ: " + n);
  const chips = () => [...w.document.querySelectorAll("#food-chips .chip")].map((c) => c.textContent);
  assert.ok(chips().length >= 4 && chips().length <= 10, "Hay dùng: " + chips().length);
  assert.strictEqual($("food-cats").hidden, false);
  w.document.querySelector('#food-cats [data-cat="uong"]').click();
  assert.ok(chips().includes("Trà sữa (ly)"));
  assert.ok(!chips().some((t) => t.startsWith("Phở")));
  assert.strictEqual(w.document.querySelector("#food-cats .sel").dataset.cat, "uong");
  // Gõ tìm: tìm trong mọi nhóm, ẩn thanh nhóm
  $("food-search").value = "pho";
  $("food-search").dispatchEvent(new w.Event("input"));
  assert.strictEqual($("food-cats").hidden, true);
  assert.ok(chips().some((t) => t.startsWith("Phở bò")));
});

test("danh sách món: món vừa ghi lên đầu nhóm Hay dùng", async () => {
  const { w, $, ready } = boot();
  await ready();
  w.document.querySelector('#food-cats [data-cat="dam"]').click();
  [...w.document.querySelectorAll("#food-chips .chip")].find((c) => c.textContent.startsWith("Cá hồi")).click();
  $("food-add").click();
  w.document.querySelector('#food-cats [data-cat="hay"]').click();
  assert.match(w.document.querySelector("#food-chips .chip").textContent, /^Cá hồi/);
});

test("báo thức Android: hiện nút đặt báo thức thay .ics, mở intent tới app với đúng giờ", async () => {
  const { w, $, ready } = boot({}, { ua: "Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/140 Mobile" });
  await ready();
  w.eval("openUrl = (u) => { window.__opened = u; }");
  $("r-start").value = "08:00"; $("r-end").value = "10:00"; $("r-every").value = "60";
  w.eval("renderReminder()");
  assert.strictEqual($("r-alarm").hidden, false);
  assert.strictEqual($("r-ics").hidden, true);
  $("r-start").value = "08:00"; $("r-end").value = "10:00"; $("r-every").value = "60";
  $("r-alarm").click();
  const u = w.__opened;
  assert.match(u, /^intent:\/\/alarm\?t=0800,0900,1000&l=/);
  assert.match(u, /#Intent;scheme=hydrofit;package=io\.github\.trihtien6\.hydrofit;/);
  assert.match(u, /S\.browser_fallback_url=https%3A%2F%2Fgithub\.com%2Ftrihtien6%2Fhydrofit%2Freleases%2Flatest;end$/);
  $("r-alarm-show").click();
  assert.match(w.__opened, /^intent:\/\/alarm\?show=1#Intent;/);
});

test("báo thức Android: bật nhắc nhở là đặt báo thức luôn, tắt thì mở danh sách báo thức", async () => {
  const { w, $, state, ready } = boot({}, { ua: "Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile" });
  await ready();
  w.eval("openUrl = (u) => { window.__opened = u; }");
  let asked = false;
  w.Notification = { permission: "default", requestPermission: async () => { asked = true; return "granted"; } };
  $("r-start").value = "08:00"; $("r-end").value = "09:00"; $("r-every").value = "60";
  $("r-on").checked = true;
  $("r-on").dispatchEvent(new w.Event("change"));
  await tick();
  assert.match(w.__opened, /^intent:\/\/alarm\?t=0800,0900&/);
  assert.strictEqual(state().reminder.on, true);
  assert.strictEqual(asked, false, "Android dùng báo thức, không hỏi quyền thông báo");
  $("r-on").checked = false;
  $("r-on").dispatchEvent(new w.Event("change"));
  await tick();
  assert.match(w.__opened, /alarm\?show=1/);
  assert.strictEqual(state().reminder.on, false);
});

test("giao diện: dòng thông báo có chữ sáng trên nền tối; Dữ liệu và Về tác giả thu gọn", async () => {
  const { w, $, ready } = boot();
  await ready();
  const css = [...w.document.querySelectorAll("style")].map((x) => x.textContent).join("");
  const rule = css.match(/\.toast\{[^}]*\}/)[0];
  assert.match(rule, /background:#0f1d33;color:#fff/);
  assert.match(rule, /font-size:15\.5px/);
  for (const id of ["fold-data", "fold-about"]) {
    assert.strictEqual($(id).tagName, "DETAILS");
    assert.strictEqual($(id).open, false, id + " phải đóng sẵn");
  }
  assert.ok($("fold-data").contains($("d-export")) && $("fold-data").contains($("d-wipe")));
});

test("liquid glass: thêm nước làm cốc sánh, chạm nút có giọt loang, tắt hết khi giảm chuyển động", async () => {
  const { w, $, ready } = boot();
  await ready();
  const css = [...w.document.querySelectorAll("style")].map((x) => x.textContent).join("");
  assert.match(css, /prefers-reduced-motion: reduce\)\{\s*\*,\*::before,\*::after\{animation-duration:\.001ms!important/);
  assert.match(css, /saturate\(140%\)/);
  assert.strictEqual(w.document.querySelectorAll(".water-fill .wave").length, 2);
  assert.ok(w.document.querySelector(".tabbar .tab-pill"));
  w.addWater(250);
  assert.ok(w.document.querySelector(".glasswater").classList.contains("slosh"));
  const btn = w.document.querySelector(".qbtn");
  btn.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, clientX: 5, clientY: 5 }));
  assert.strictEqual(btn.querySelectorAll(".drop").length, 1);
  w.matchMedia = () => ({ matches: true });
  w.document.querySelector(".glasswater").classList.remove("slosh");
  w.addWater(250);
  assert.ok(!w.document.querySelector(".glasswater").classList.contains("slosh"), "giảm chuyển động: không sánh");
  btn.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true }));
  assert.strictEqual(btn.querySelectorAll(".drop").length, 1, "giảm chuyển động: không thêm giọt");
});

test("thanh menu: giữ rồi kéo sang tab khác, thả tay là chuyển tab", async () => {
  const { w, $, ready } = boot();
  await ready();
  const bar = w.document.querySelector(".tabbar");
  const tabs = [...bar.querySelectorAll(".tab")];
  tabs.forEach((t, i) => { t.getBoundingClientRect = () => ({ left: i * 60, width: 60, right: i * 60 + 60, top: 0, height: 50 }); });
  bar.getBoundingClientRect = () => ({ left: 0, width: 300, right: 300, top: 0, height: 66 });
  const ev = (type, x) => new (w.PointerEvent || w.MouseEvent)(type, { bubbles: true, cancelable: true, clientX: x, button: 0 });
  tabs[0].dispatchEvent(ev("pointerdown", 30));
  tabs[0].dispatchEvent(ev("pointermove", 120));
  assert.ok(bar.classList.contains("drag"), "kéo quá 8px thì vào chế độ kéo");
  tabs[0].dispatchEvent(ev("pointermove", 205));
  assert.ok(tabs[3].classList.contains("hover"));
  tabs[0].dispatchEvent(ev("pointerup", 205));
  assert.ok($("v-food").classList.contains("on"), "thả ở Calo thì mở tab Calo");
  assert.ok(!bar.classList.contains("drag"));
  tabs[0].click();
  assert.ok($("v-food").classList.contains("on"), "cú click ngay sau khi kéo không được đổi tab lần nữa");
  const css = [...w.document.querySelectorAll("style")].map((x) => x.textContent).join("");
  assert.match(css, /\.tabbar\{touch-action:none;user-select:none/);
});

test("liquid glass mọi thao tác: dòng mới rơi vào, xoá có bóng trượt ra, hộp thoại đóng có hiệu ứng", async () => {
  const { w, $, ready } = boot();
  await ready();
  w.addWater(200);
  const first = w.document.querySelector("#water-list .row");
  assert.ok(first.classList.contains("new"), "dòng vừa thêm có hiệu ứng rơi vào");
  w.addWater(300);
  assert.strictEqual(w.document.querySelectorAll("#water-list .row.new").length, 1, "chỉ dòng mới nhất có hiệu ứng");
  w.document.querySelector("#water-list .del").click();
  assert.strictEqual(w.document.querySelectorAll("body > .row.ghost").length, 1, "dòng bị xoá để lại bóng trượt ra");
  assert.strictEqual(w.document.querySelectorAll("#water-list .row").length, 1, "dữ liệu vẫn xoá ngay");
  const p = w.ask("Thử?");
  assert.ok($("modal").classList.contains("show"));
  $("modal-yes").click();
  assert.strictEqual(await p, true);
  assert.ok(!$("modal").classList.contains("show") && $("modal").classList.contains("closing"));
  const circle = w.document.querySelector("#r-water circle[data-to]");
  assert.ok(circle, "vòng tiến độ có giá trị đích để chạy tới");
  w.matchMedia = () => ({ matches: true });
  w.document.querySelectorAll("body > .row.ghost").forEach((g) => g.remove());
  w.document.querySelector("#water-list .del").click();
  assert.strictEqual(w.document.querySelectorAll("body > .row.ghost").length, 0, "giảm chuyển động: không có bóng");
});

test("cài đặt: tắt hiệu ứng chuyển động thì không còn hiệu ứng, dữ liệu cũ mặc định là bật", async () => {
  const { w, $, state, ready } = boot();
  await ready();
  assert.strictEqual(state().ui.motion, "auto");
  assert.strictEqual($("ui-motion").checked, true);
  $("ui-motion").checked = false;
  $("ui-motion").dispatchEvent(new w.Event("change"));
  assert.strictEqual(state().ui.motion, "off");
  assert.strictEqual(w.document.documentElement.getAttribute("data-motion"), "off");
  w.addWater(200);
  assert.ok(!w.document.querySelector(".glasswater").classList.contains("slosh"), "đã tắt: cốc không sánh");
  const css = [...w.document.querySelectorAll("style")].map((x) => x.textContent).join("");
  assert.match(css, /html\[data-motion="off"\] \*/);
});

test("đạt mục tiêu nước: chúc mừng một lần, không lặp lại khi uống thêm", async () => {
  const { w, $, ready } = boot();
  await ready();
  const goal = w.waterGoal(0);
  w.addWater(Math.min(3000, goal - 100));
  assert.ok(!w.document.querySelector(".burst"));
  w.addWater(250);
  assert.match($("toast-msg").textContent, /Đạt mục tiêu nước/);
  assert.ok(w.document.querySelector(".glasswater").classList.contains("cheer"));
  assert.strictEqual(w.document.querySelectorAll(".burst i").length, 12);
  w.addWater(250);
  assert.doesNotMatch($("toast-msg").textContent, /Đạt mục tiêu/);
});

test("thông báo có thể đổi nhãn nút (dùng cho \"Tải lại\" khi có bản mới)", async () => {
  const { w, $, ready } = boot();
  await ready();
  let hit = false;
  w.toast("HydroFit có bản mới", () => { hit = true; }, "Tải lại");
  assert.strictEqual($("toast-undo").textContent, "Tải lại");
  $("toast-undo").click();
  assert.ok(hit);
  w.toast("Đã xoá", () => {});
  assert.strictEqual($("toast-undo").textContent, "Hoàn tác");
});

test("gọn: menu chỉ biểu tượng (tên vẫn đọc được), tiêu đề lớn theo tab, menu nhanh ở ảnh đại diện", async () => {
  const { w, $, state, ready } = boot();
  await ready();
  const tabs = [...w.document.querySelectorAll(".tabbar .tab")];
  assert.deepStrictEqual(tabs.map((x) => x.querySelector(".tl").textContent), ["Tổng quan", "Nước", "Kế hoạch", "Calo", "Cài đặt"]);
  assert.ok(tabs.every((x) => x.querySelector(".tl")), "chữ của tab chỉ ẩn khỏi mắt, trình đọc màn hình vẫn đọc");
  w.showView("food");
  assert.strictEqual($("ptitle").textContent, "Calo");
  w.showView("home");
  assert.strictEqual($("ptitle").textContent, "Hôm nay");
  $("ava").click();
  assert.strictEqual($("qmenu").hidden, false);
  assert.strictEqual($("ava").getAttribute("aria-expanded"), "true");
  const before = state().ui.theme;
  w.document.querySelector('#qmenu [data-q="theme"]').click();
  assert.notStrictEqual(state().ui.theme, before, "menu nhanh đổi sáng/tối");
  assert.strictEqual($("q-theme").textContent, state().ui.theme === "dark" ? "Giao diện sáng" : "Giao diện tối");
  $("ava").click();
  w.document.querySelector('#qmenu [data-q="set"]').click();
  assert.ok($("v-set").classList.contains("on"));
});

test("gọn: cảnh báo dừng tập luôn hiện, lời khuyên khác gói lại", async () => {
  const { w, $, ready } = boot();
  await ready();
  const tips = $("pl-tips");
  const warn = [...tips.children].find((li) => /Dừng tập/.test(li.textContent));
  assert.ok(warn && !warn.closest("details"), "cảnh báo an toàn không nằm trong phần thu gọn");
  assert.ok(tips.querySelector("details:not([open])"), "lời khuyên khác đóng sẵn");
});

test("cốc nước: bấm là phóng to toàn màn hình, thêm nước ngay trong đó, thu nhỏ trả cốc về chỗ cũ", async () => {
  const { w, $, state, ready } = boot();
  await ready();
  w.showView("water");
  const cup = $("cup");
  const home = cup.parentNode;
  cup.click();
  assert.strictEqual($("cupfs").hidden, false);
  assert.strictEqual(cup.parentNode.id, "cupfs-slot", "chính cái cốc được đưa ra màn lớn");
  assert.ok(home.querySelector(".cup-ph"), "để chỗ trống giữ bố cục");
  const n = state().water.length;
  w.document.querySelector('#cupfs [data-fs-ml="250"]').click();
  assert.strictEqual(state().water.length, n + 1);
  assert.match($("cupfs-note").textContent, /Còn thiếu|Đã đủ/);
  assert.strictEqual($("cupfs-undo").hidden, false, "có nút bỏ lần vừa thêm");
  $("cupfs-undo").click();
  assert.strictEqual(state().water.length, n, "bỏ đúng lần vừa thêm");
  assert.strictEqual($("cupfs-undo").hidden, true);
  w.document.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape" }));
  assert.strictEqual($("cupfs").hidden, true);
  assert.strictEqual(cup.parentNode, home, "cốc về đúng chỗ cũ");
  assert.ok(!home.querySelector(".cup-ph"));
  assert.strictEqual(cup.getAttribute("role"), "button");
});

test("vuốt ngang: sang tab bên cạnh, không vuốt từ ô nhập hay hàng cuộn ngang", async () => {
  const { w, $, ready } = boot();
  await ready();
  w.showView("water");
  const app = w.document.querySelector(".app");
  const ev = (type, x, y, target) => { const e = new (w.PointerEvent || w.MouseEvent)(type, { bubbles: true, clientX: x, clientY: y }); Object.defineProperty(e, "pointerType", { value: "touch" }); Object.defineProperty(e, "isPrimary", { value: true }); (target || app).dispatchEvent(e); };
  const box = w.document.querySelector(".waterbox");
  ev("pointerdown", 300, 400, box); ev("pointerup", 150, 410, box);
  assert.ok($("v-ex").classList.contains("on"), "vuốt sang trái → tab tiếp theo");
  ev("pointerdown", 100, 400, $("v-ex")); ev("pointerup", 260, 405, $("v-ex"));
  assert.ok($("v-water").classList.contains("on"), "vuốt sang phải → tab trước");
  ev("pointerdown", 300, 400, $("w-ml")); ev("pointerup", 100, 400, $("w-ml"));
  assert.ok($("v-water").classList.contains("on"), "vuốt trong ô nhập không đổi tab");
  ev("pointerdown", 300, 400, box); ev("pointerup", 200, 600, box);
  assert.ok($("v-water").classList.contains("on"), "vuốt chéo/dọc không đổi tab");
  ev("pointerdown", 300, 400, box); ev("pointermove", 288, 401, box); ev("pointermove", 278, 402, box); ev("pointerup", 280, 402, box);
  assert.ok($("v-water").classList.contains("on"), "kéo ngắn rồi thả: bật về, không đổi tab");
});

test("dòng tác giả nằm cuối Cài đặt, bấm tên mở phần Về tác giả", async () => {
  const { w, $, ready } = boot();
  await ready();
  assert.ok($("v-set").contains($("cr-author")) && !$("v-home").querySelector(".credit"));
  w.showView("set");
  $("cr-author").click();
  assert.strictEqual($("fold-about").open, true);
});

test("phím ← → đổi tab, không bắt phím khi đang gõ", async () => {
  const { w, $, ready } = boot();
  await ready();
  $("onb").classList.remove("show"); // người dùng đã qua màn chào
  w.showView("water");
  const key = (k, target) => (target || w.document.body).dispatchEvent(new w.KeyboardEvent("keydown", { key: k, bubbles: true }));
  key("ArrowRight");
  assert.ok($("v-ex").classList.contains("on"));
  key("ArrowLeft"); key("ArrowLeft");
  assert.ok($("v-home").classList.contains("on"));
  key("ArrowLeft");
  assert.ok($("v-home").classList.contains("on"), "tab đầu: không đi tiếp");
  w.showView("water");
  key("ArrowRight", $("w-ml"));
  assert.ok($("v-water").classList.contains("on"), "đang gõ trong ô nhập: giữ nguyên tab");
});

test("màn cốc lớn: hiện giờ uống gần nhất", async () => {
  const { w, $, ready } = boot();
  await ready();
  assert.match(w.lastDrinkText(), /chưa uống/);
  w.addWater(250);
  assert.match(w.lastDrinkText(), /^Lần cuối: \d\d:\d\d · vừa xong$/);
  assert.match(w.lastDrinkText(Date.now() + 125 * 60000), /2 giờ 5 phút trước|2 giờ trước/);
  assert.match(w.lastDrinkText(Date.now() + 40 * 60000), /40 phút trước/);
  $("cup").click();
  assert.match($("cupfs-last").textContent, /^Lần cuối/);
});

test("gõ liền nhiều món không dấu phẩy: tách theo số lượng, không tách 'cơm 2 bát'", async () => {
  const { w, ready } = boot();
  await ready();
  const split = (s) => JSON.parse(w.eval("JSON.stringify(splitMeal(" + JSON.stringify(s) + "))"));
  const names = (s) => JSON.parse(w.eval("JSON.stringify(splitMeal(" + JSON.stringify(s) + ").map(parseLine).map(r => r.food && r.food.n))"));
  assert.deepStrictEqual(split("lẩu 500 g thịt 10 miếng gà rán 500g rau củ quả"), ["lẩu", "500 g thịt", "10 miếng gà rán", "500g rau củ quả"]);
  assert.deepStrictEqual(names("lẩu 500 g thịt 10 miếng gà rán 500g rau củ quả"), ["Lẩu", "Thịt lợn nạc", "Gà rán", "Rau củ quả"]);
  assert.deepStrictEqual(split("1 bát phở bò 1 ly cà phê sữa"), ["1 bát phở bò", "1 ly cà phê sữa"]);
  assert.deepStrictEqual(split("hai bát cơm một quả trứng"), ["hai bát cơm", "một quả trứng"]);
  assert.deepStrictEqual(split("cơm 2 bát"), ["cơm 2 bát"]);
  assert.deepStrictEqual(split("trà sữa 1 ly"), ["trà sữa 1 ly"]);
  assert.deepStrictEqual(split("2 bát cơm, 1 quả trứng"), ["2 bát cơm", "1 quả trứng"]);
  assert.strictEqual(w.eval('parseLine("500 g thịt").servings'), 5);
});

test("thêm món tay: tổng calo hiện trên nút, không còn dòng '= … kcal' thừa", async () => {
  const { w, $, ready } = boot();
  await ready();
  assert.strictEqual($("food-preview"), null);
  $("food-qty").value = "2"; $("food-kcal").value = "130";
  w.updateFoodPreview();
  assert.strictEqual($("food-add").textContent, "Thêm món · 260 kcal");
  $("food-kcal").value = "0"; w.updateFoodPreview();
  assert.strictEqual($("food-add").textContent, "Thêm món");
});

test("báo thức Android: không đặt quá 30 báo thức; máy không phải Android vẫn dùng .ics", async () => {
  const a = boot({}, { ua: "Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile" });
  await a.ready();
  a.w.eval("openUrl = (u) => { window.__opened = u; }");
  a.$("r-start").value = "00:30"; a.$("r-end").value = "23:30"; a.$("r-every").value = "45";
  a.$("r-alarm").click();
  assert.strictEqual(a.w.__opened, undefined);
  assert.match(a.$("toast-msg").textContent, /Tối đa 30/);
  const b = boot();
  await b.ready();
  assert.strictEqual(b.$("r-alarm").hidden, true);
  assert.strictEqual(b.$("r-ics").hidden, false);
});

test("nhắc nhở từ chối khung giờ ngược", async () => {
  const { $, state, ready } = boot();
  await ready();
  $("r-start").value = "21:00"; $("r-end").value = "08:00";
  $("r-save").click();
  assert.strictEqual(state().reminder.start, "08:00");
});

test("PWA: manifest hợp lệ, icon và service worker tồn tại", async () => {
  const root = path.join(__dirname, "..");
  const m = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
  assert.strictEqual(m.display, "standalone");
  for (const i of m.icons) assert.ok(fs.existsSync(path.join(root, i.src)), i.src);
  assert.ok(m.icons.some((i) => i.purpose === "maskable"));
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const shell = sw.slice(sw.indexOf("const SHELL"), sw.indexOf("];"));
  for (const f of shell.match(/"\.\/[^"]*"/g)) {
    const p = f.slice(3, -1);
    if (p) assert.ok(fs.existsSync(path.join(root, p)), p);
  }
  assert.match(HTML, /rel="manifest"/);
});

/* ---------- v3.1: chống mất dữ liệu, sao lưu, thống kê ẩn danh, hosting ---------- */
const wait = (ms) => new Promise((r) => setTimeout(r, ms || 30));
const DAY = 864e5;

test("ghi kép: mỗi lần lưu cũng ghi vào IndexedDB", async () => {
  const idb = new IDBFactory();
  const { w, ready } = boot({}, { idb });
  await ready();
  w.document.querySelector('.qbtn[data-ml="250"]').click();
  await wait(50);
  const raw = await w.eval('idbGet(KEY)');
  assert.strictEqual(JSON.parse(raw).water.length, 1);
});

test("localStorage bị xoá nhưng IndexedDB còn: tự khôi phục, không hiện màn hình chào", async () => {
  const idb = new IDBFactory();
  const a = boot({}, { idb });
  await a.ready();
  a.$("o-name").value = "Huy"; a.$("o-age").value = "40"; a.$("o-next").click();
  a.$("o-weight").value = "75"; a.$("o-height").value = "172"; a.$("o-next").click(); a.$("o-next").click();
  a.w.document.querySelector('.qbtn[data-ml="500"]').click();
  await wait(60);
  // Mở lại với localStorage trống (giả lập trình duyệt dọn localStorage) nhưng cùng IndexedDB
  const b = boot({}, { idb });
  await b.ready();
  assert.ok(!b.$("onb").classList.contains("show"));
  assert.strictEqual(b.$("greet").textContent, "Chào Huy");
  assert.strictEqual(b.state().water.length, 1);
});

function oldUser(extra) {
  return JSON.stringify(Object.assign({
    v: 4, onboarded: true, profile: { name: "An", weight: 60 },
    water: [{ id: "a", ml: 250, ts: Date.now() }], exercise: [], food: [],
    firstUse: Date.now() - 10 * DAY, lastBackup: 0,
  }, extra || {}));
}

test("nhắc sao lưu: hiện sau 3 ngày dùng nếu chưa sao lưu, 'Để sau' ẩn 3 ngày", async () => {
  const { $, state, ready } = boot({ hydrofit_v2: oldUser() });
  await ready();
  assert.ok(!$("bk-banner").hidden);
  $("bk-later").click();
  assert.ok($("bk-banner").hidden);
  assert.ok(state().backupSnooze > Date.now() + 2 * DAY);
});

test("nhắc sao lưu không hiện khi vừa sao lưu", async () => {
  const { $, ready } = boot({ hydrofit_v2: oldUser({ lastBackup: Date.now() - DAY }) });
  await ready();
  assert.ok($("bk-banner").hidden);
});

test("tải file sao lưu ghi nhận ngày sao lưu; đóng hộp thoại thì không tải", async () => {
  const { $, state, ready } = boot({ hydrofit_v2: oldUser() });
  await ready();
  $("d-export").click(); await wait(5);
  $("modal").click(); await wait(5);           // bấm ra ngoài = đóng
  assert.strictEqual(state().lastBackup, 0);
  $("d-export").click(); await wait(5);
  assert.strictEqual($("modal-no").textContent, "Tải file");
  $("modal-no").click(); await wait(5);
  assert.ok(state().lastBackup > Date.now() - 5000);
  assert.ok($("bk-banner").hidden);
});

test("xoá toàn bộ dữ liệu: xoá cả hai nơi lưu và quay về màn hình chào", async () => {
  const idb = new IDBFactory();
  const { w, $, ready } = boot({ hydrofit_v2: oldUser() }, { idb });
  await ready(); await wait(40);
  $("d-wipe").click(); await wait(5);
  $("modal-yes").click(); await wait(60);
  assert.strictEqual(w.localStorage.getItem("hydrofit_v2"), null);
  assert.strictEqual(await w.eval('idbGet(KEY)'), null);
  assert.ok($("onb").classList.contains("show"));
});

test("thống kê: mặc định chưa cấu hình thì không tải script nào ra ngoài", async () => {
  const { w, $, ready } = boot({}, { url: "https://demo.github.io/hydrofit/" });
  await ready();
  assert.strictEqual(w.document.querySelectorAll("script[src]").length, 0);
  assert.match($("an-info").textContent, /chưa bật thống kê/);
});

test("thống kê GoatCounter: chỉ gửi tên sự kiện, 1 lần/ngày, tắt được", async () => {
  const html = HTML.replace('analytics: { provider: "", code: "" }', 'analytics: { provider: "goatcounter", code: "hydrofit" }');
  const { w, $, ready } = boot({ hydrofit_v2: oldUser() }, { html, url: "https://demo.github.io/hydrofit/" });
  await ready();
  const sc = w.document.querySelector("script[data-goatcounter]");
  assert.ok(sc);
  assert.strictEqual(sc.getAttribute("data-goatcounter"), "https://hydrofit.goatcounter.com/count");
  const sent = [];
  w.goatcounter = { count: (o) => sent.push(o) };
  w.document.querySelector('.qbtn[data-ml="250"]').click();
  w.document.querySelector('.qbtn[data-ml="500"]').click();
  assert.deepStrictEqual(sent.map((o) => o.path), ["ghi-nuoc"]);
  assert.ok(sent.every((o) => o.event === true && !/\d/.test(o.path)));
  $("an-on").checked = false;
  $("an-on").dispatchEvent(new w.Event("change"));
  $("ex-add").click();
  assert.deepStrictEqual(sent.map((o) => o.path), ["ghi-nuoc"]);
});

test("build: gom đủ tệp web, có trang quyền riêng tư và _headers", async () => {
  const { execFileSync } = require("node:child_process");
  const root = path.join(__dirname, "..");
  execFileSync(process.execPath, [path.join(root, "scripts", "build.js")], { cwd: root });
  for (const f of ["index.html", "privacy.html", "sw.js", "manifest.webmanifest", "_headers", "icons/icon-192.png"]) {
    assert.ok(fs.existsSync(path.join(root, "site", f)), f);
  }
  assert.match(HTML, /href="privacy\.html"/);
});

test("build GitHub Pages: có 404, robots, sitemap và không có _headers", async () => {
  const { execFileSync } = require("node:child_process");
  const root = path.join(__dirname, "..");
  try {
    execFileSync(process.execPath, [path.join(root, "scripts", "build.js"), "--github-pages"], { cwd: root });
    for (const f of ["index.html", "privacy.html", "404.html", "robots.txt", "sitemap.xml"]) {
      assert.ok(fs.existsSync(path.join(root, "site", f)), f);
    }
    assert.ok(!fs.existsSync(path.join(root, "site", "_headers")), "_headers không được đưa lên GitHub Pages");
  } finally {
    execFileSync(process.execPath, [path.join(root, "scripts", "build.js")], { cwd: root });
  }
});

test("bảo mật: các trang web có CSP dạng thẻ meta, đặt trước mọi script", async () => {
  const root = path.join(__dirname, "..");
  for (const f of ["index.html", "privacy.html", "404.html"]) {
    const s = fs.readFileSync(path.join(root, f), "utf8");
    const i = s.indexOf('http-equiv="Content-Security-Policy"');
    assert.ok(i > 0, f + " thiếu CSP");
    const sc = s.indexOf("<script");
    assert.ok(sc === -1 || i < sc, f + ": CSP phải đứng trước script");
    assert.match(s.slice(i, s.indexOf(">", i)), /object-src 'none'/);
  }
});

test("an toàn: dữ liệu cũ trong localStorage không bị bản IndexedDB trống ghi đè", async () => {
  const idb = new IDBFactory();
  const a = boot({}, { idb });          // lần mở đầu: lưu hồ sơ trống vào IndexedDB
  await a.ready(); await wait(40);
  const legacy = JSON.stringify({ v: 2, profile: { name: "Cũ", weight: 70 }, water: [{ id: "x", ml: 300, ts: Date.now() }], exercise: [], food: [] });
  const b = boot({ hydrofit_v2: legacy }, { idb });
  await b.ready();
  assert.strictEqual(b.$("greet").textContent, "Chào Cũ");
  assert.ok(!b.$("onb").classList.contains("show"));
  assert.strictEqual(b.state().water.length, 1);
  await wait(40);
  assert.strictEqual(JSON.parse(await b.w.eval("idbGet(KEY)")).profile.name, "Cũ");  // và IndexedDB được cập nhật theo
});

test("CSS: thuộc tính hidden luôn thắng các lớp display (tránh hiện nhầm thanh nhắc)", () => {
  assert.match(HTML, /\[hidden\]\{display:none!important\}/);
});

test("tác giả: hiện tên, link GitHub, Open Graph cho chia sẻ link", async () => {
  const { w, $, ready } = boot();
  await ready();
  assert.strictEqual($("ab-name").textContent, "Trịnh Tiến");
  assert.strictEqual($("ab-pic").textContent, "TT");
  assert.strictEqual($("ab-github").href, "https://github.com/trihtien6");
  assert.strictEqual($("cr-repo").href, "https://github.com/trihtien6/hydrofit");
  const og = (p) => w.document.querySelector('meta[property="' + p + '"]').content;
  assert.match(og("og:image"), /^https:\/\/.+\/og-image\.jpg$/);
  assert.ok(fs.existsSync(path.join(__dirname, "..", "og-image.jpg")));
  // Không công khai email cá nhân ở bất kỳ tệp nào được đưa lên GitHub/web
  const root = path.join(__dirname, "..");
  for (const f of ["index.html", "privacy.html", "README.md", "package.json", "LICENSE", "CLAUDE.md"]) {
    const txt = fs.readFileSync(path.join(root, f), "utf8");
    assert.ok(!/[\w.+-]+@(gmail|yahoo|outlook|hotmail|icloud)\.com/i.test(txt), "có email trong " + f);
  }
});

/* ---------- v3.3: tự động sao lưu ---------- */
function fakeFile() {
  const f = { name: "hydrofit-tu-dong-sao-luu.json", content: "", writes: 0, perm: "granted" };
  f.queryPermission = async () => f.perm;
  f.requestPermission = async () => { f.perm = "granted"; return "granted"; };
  f.createWritable = async () => ({ write: async (c) => { f.content = c; f.writes++; }, close: async () => {} });
  return f;
}

test("tự sao lưu vào tệp: không hỗ trợ thì báo rõ, không hiện nút", async () => {
  const { $, ready } = boot({ hydrofit_v2: oldUser() });
  await ready();
  assert.match($("fs-info").textContent, /chưa hỗ trợ/);
  assert.ok($("fs-on").hidden);
});

test("tự sao lưu vào tệp: chọn tệp 1 lần, sau đó tự ghi khi dữ liệu thay đổi", async () => {
  const file = fakeFile();
  const html = HTML.replace("<script>", "<script>window.showSaveFilePicker = async () => window.__file;</script><script>");
  const { w, $, state, ready } = boot({ hydrofit_v2: oldUser() }, { html });
  w.__file = file;
  await ready();
  assert.ok(!$("fs-on").hidden);
  $("fs-on").click(); await wait(30);
  assert.strictEqual(file.writes, 1);
  assert.strictEqual(JSON.parse(file.content).profile.name, "An");
  assert.ok(state().lastBackup > Date.now() - 5000);
  assert.ok($("bk-banner").hidden);
  assert.match($("fs-info").textContent, /đang bật/);
  w.document.querySelector('.qbtn[data-ml="350"]').click();
  await wait(2800);
  assert.strictEqual(file.writes, 2);
  assert.strictEqual(JSON.parse(file.content).water.length, 2);
});

test("tự sao lưu vào tệp: mất quyền thì tạm dừng, bấm Tiếp tục là chạy lại", async () => {
  const file = fakeFile();
  const html = HTML.replace("<script>", "<script>window.showSaveFilePicker = async () => window.__file;</script><script>");
  const { w, $, ready } = boot({ hydrofit_v2: oldUser() }, { html });
  w.__file = file;
  await ready();
  $("fs-on").click(); await wait(30);
  file.createWritable = async () => { throw new Error("NotAllowed"); };
  await w.eval("writeBackupFile()");
  assert.ok(!$("fs-resume").hidden);
  assert.match($("fs-info").textContent, /tạm dừng/);
  file.createWritable = async () => ({ write: async (c) => { file.content = c; file.writes++; }, close: async () => {} });
  $("fs-resume").click(); await wait(30);
  assert.match($("fs-info").textContent, /đang bật/);
  $("fs-off").click(); await wait(10);
  assert.match($("fs-info").textContent, /chưa bật/);
});

test("bản chụp hằng ngày: tự tạo khi mở app, khôi phục được và hoàn tác được", async () => {
  const idb = new IDBFactory();
  const { w, $, state, ready } = boot({ hydrofit_v2: oldUser() }, { idb });
  await ready(); await wait(40);
  const snaps = await w.eval('idbGet(SNAP_KEY)');
  assert.strictEqual(snaps.length, 1);
  assert.ok(!$("sn-box").hidden);
  w.document.querySelector('.qbtn[data-ml="500"]').click();
  assert.strictEqual(state().water.length, 2);
  $("sn-restore").click(); await wait(20);
  $("modal-yes").click(); await wait(20);
  assert.strictEqual(state().water.length, 1);
  $("toast-undo").click();
  assert.strictEqual(state().water.length, 2);
});

/* ---------- v3.4: lộ trình cân nặng + kế hoạch tập ---------- */
function profileUser(profile, extra) {
  return JSON.stringify(Object.assign({
    v: 4, onboarded: true, water: [], exercise: [], food: [], firstUse: Date.now(), lastBackup: Date.now(),
    profile: Object.assign({ name: "B", weight: 70, height: 170, age: 30, gender: "male", activity: 1.375 }, profile),
  }, extra || {}));
}
function setGoal($, w, type, target, rate) {
  w.document.querySelector('#goal-form .seg button[data-g="' + type + '"]').click();
  $("g-target").value = String(target);
  if (rate) $("g-rate").value = String(rate);
  $("g-save").click();
}

test("lộ trình giảm cân: calo mục tiêu = TDEE − 550 khi giảm 0,5 kg/tuần, có ngày dự kiến", async () => {
  const { w, $, state, ready } = boot({ hydrofit_v2: profileUser({}) });
  await ready();
  const tdee = w.eval("tdee()");
  setGoal($, w, "lose", 65, 0.5);
  assert.strictEqual(state().goal.type, "lose");
  assert.strictEqual(w.eval("calorieTarget()"), Math.round(tdee - 550));
  const weeks = w.eval("projectGoal()").length - 1;
  assert.ok(weeks >= 10 && weeks <= 14, "tuần dự kiến: " + weeks);   // 5 kg ≈ 10 tuần, chậm dần → 10–14
  assert.match($("goal-out").textContent, /kcal nên ăn\/ngày/);
  assert.ok($("goal-out").querySelector("svg.chart"));
  assert.match($("tdee").parentNode.textContent, /Mục tiêu ăn/);
});

test("an toàn: không cho mục tiêu dưới BMI 18,5", async () => {
  const { w, $, state, ready } = boot({ hydrofit_v2: profileUser({ weight: 60 }) });
  await ready();
  setGoal($, w, "lose", 45, 0.5);   // 18,5 × 1,7² ≈ 53,5 kg
  assert.strictEqual(state().goal, null);
  assert.match($("goal-out").textContent, /53,5 kg/);
});

test("an toàn: calo không xuống dưới mức tối thiểu (nữ 1.200 / hoặc BMR)", async () => {
  const { w, $, ready } = boot({ hydrofit_v2: profileUser({ weight: 58, height: 152, age: 45, gender: "female", activity: 1.2 }) });
  await ready();
  setGoal($, w, "lose", 52, 0.5);
  const floor = w.eval("calorieFloor()");
  assert.ok(floor >= 1200);
  assert.strictEqual(w.eval("calorieTarget()"), floor);
  assert.match($("goal-out").textContent, /không xuống dưới/);
});

test("an toàn: tốc độ giảm tối đa 1% cân nặng/tuần", async () => {
  const { w, ready } = boot({ hydrofit_v2: profileUser({ weight: 52, height: 160 }) });
  await ready();
  assert.strictEqual(JSON.stringify(w.eval('rateOptions("lose")')), "[0.25,0.5]");
});

test("an toàn: dưới 18 tuổi không có lộ trình giảm cân, vẫn có kế hoạch vận động 60 phút/ngày", async () => {
  const { w, $, ready } = boot({ hydrofit_v2: profileUser({ age: 15, weight: 60, height: 160 }) });
  await ready();
  assert.ok($("goal-form").hidden);
  assert.match($("goal-out").textContent, /dưới 18 tuổi/);
  assert.strictEqual(w.eval("calorieTarget()"), w.eval("tdee()"));
  assert.match($("pl-head").textContent, /420/);
  assert.match($("pl-head").textContent, /5–17 tuổi/);
});

test("cập nhật cân nặng: lưu lịch sử, đổi hồ sơ, hoàn tác được", async () => {
  const { $, state, ready } = boot({ hydrofit_v2: profileUser({}) });
  await ready();
  $("wt-in").value = "68.4";
  $("wt-save").click();
  assert.strictEqual(state().profile.weight, 68.4);
  assert.strictEqual(state().weights.slice(-1)[0].kg, 68.4);
  $("toast-undo").click();
  assert.strictEqual(state().profile.weight, 70);
});

test("đạt mục tiêu thì chúc mừng và gợi ý giữ cân", async () => {
  const { w, $, ready } = boot({ hydrofit_v2: profileUser({}) });
  await ready();
  setGoal($, w, "lose", 68, 0.5);
  $("wt-in").value = "67.8"; $("wt-save").click();
  assert.match($("goal-out").textContent, /đã đạt mục tiêu/);
});

test("kế hoạch tập: theo nhóm tuổi, ghi 1 chạm buổi hôm nay, cộng phút tuần", async () => {
  const { w, $, state, ready } = boot({ hydrofit_v2: profileUser({ age: 70 }) });
  await ready();
  assert.match($("pl-head").textContent, /từ 65 tuổi/);
  assert.strictEqual($("pl-days").querySelectorAll(".pday").length, 7);
  const btn = $("pl-days").querySelector("button[data-plan]");
  assert.ok(btn);
  btn.click();
  const ex = state().exercise[0];
  assert.ok(ex.met > 0 && ex.min > 0);
  assert.match($("pl-days").textContent, /Đã tập ✓/);
  const expected = w.eval("activeMinutes(S.exercise)");
  assert.match($("pl-head").textContent, new RegExp("^" + expected + " / \\d+ phút tuần này"));
});

test("migrate v4 → v5: thêm lịch sử cân nặng và mục tiêu trống", async () => {
  const { state, ready } = boot({ hydrofit_v2: oldUser() });
  await ready();
  assert.deepStrictEqual(state().weights, []);
  assert.strictEqual(state().goal, null);
  assert.strictEqual(state().v, 6);
});

/* ---------- v3.5: giao diện sáng / tối, cỡ chữ ---------- */
test("giao diện: mặc định sáng, đổi tối và theo máy, lưu lại", async () => {
  const { w, $, state, ready } = boot({ hydrofit_v2: oldUser() });
  await ready();
  const root = w.document.documentElement;
  assert.strictEqual(root.getAttribute("data-theme"), "light");
  $("ui-theme").querySelector('[data-theme="dark"]').click();
  assert.strictEqual(root.getAttribute("data-theme"), "dark");
  assert.strictEqual(state().ui.theme, "dark");
  $("ui-theme").querySelector('[data-theme="auto"]').click();
  assert.strictEqual(state().ui.theme, "auto");
  assert.ok(["light", "dark"].includes(root.getAttribute("data-theme")));
});

test("giao diện: áp ngay khi mở app (script trong head), không nháy", async () => {
  const saved = JSON.stringify(Object.assign(JSON.parse(oldUser()), { ui: { theme: "dark", text: "large" } }));
  const { w, ready } = boot({ hydrofit_v2: saved });
  // kiểm tra trước cả khi app khởi động xong
  assert.strictEqual(w.document.documentElement.getAttribute("data-theme"), "dark");
  assert.strictEqual(w.document.documentElement.getAttribute("data-text"), "large");
  await ready();
});

test("cỡ chữ lớn: chọn trong Cài đặt hoặc ngay ở màn hình chào", async () => {
  const { w, $, state, ready } = boot();
  await ready();
  $("o-large").checked = true;
  $("o-large").dispatchEvent(new w.Event("change"));
  assert.strictEqual(w.document.documentElement.getAttribute("data-text"), "large");
  $("o-name").value = "C"; $("o-age").value = "70"; $("o-next").click();
  $("o-weight").value = "60"; $("o-height").value = "160"; $("o-next").click(); $("o-next").click();
  assert.strictEqual(state().ui.text, "large");
  $("ui-text").querySelector('[data-text="normal"]').click();
  assert.strictEqual(w.document.documentElement.getAttribute("data-text"), "normal");
});

test("biểu đồ dùng màu theo giao diện (không màu cố định khó đọc trên nền sáng)", () => {
  const chart = HTML.slice(HTML.indexOf("function weightChart"), HTML.indexOf("function renderGoal"));
  assert.ok(!/#cfe6ff|#6ee7b7|#8ba3c7/.test(chart));
});
