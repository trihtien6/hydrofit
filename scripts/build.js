// Gom các tệp trong site-files.txt vào thư mục site/ để đưa lên GitHub Pages / Cloudflare Pages / Netlify.
// Chạy: npm run build   (chạy được trên Windows, macOS, Linux)
// Bản cho GitHub Pages: npm run build -- --github-pages  → bỏ _headers (GitHub Pages không đọc tệp này,
// để lại chỉ khiến ai cũng tải được nó). Cloudflare Pages / Netlify dùng bản thường, có _headers.
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const out = path.join(root, "site");
const githubPages = process.argv.includes("--github-pages");
const skip = new Set(githubPages ? ["_headers"] : []);
const list = fs.readFileSync(path.join(root, "site-files.txt"), "utf8")
  .split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
let count = 0;
for (const item of list) {
  if (skip.has(item)) continue;
  const src = path.join(root, item);
  if (!fs.existsSync(src)) { console.error("Thiếu tệp: " + item); process.exit(1); }
  fs.cpSync(src, path.join(out, item), { recursive: true });
  count++;
}
fs.writeFileSync(path.join(out, ".nojekyll"), "");
console.log("Đã gom " + count + " mục vào site/" + (githubPages ? " (bản GitHub Pages, không có _headers)" : ""));
