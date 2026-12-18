// Gom các tệp trong site-files.txt vào thư mục site/ để đưa lên GitHub Pages / Cloudflare Pages / Netlify.
// Chạy: npm run build   (chạy được trên Windows, macOS, Linux)
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const out = path.join(root, "site");
const list = fs.readFileSync(path.join(root, "site-files.txt"), "utf8")
  .split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
let count = 0;
for (const item of list) {
  const src = path.join(root, item);
  if (!fs.existsSync(src)) { console.error("Thiếu tệp: " + item); process.exit(1); }
  fs.cpSync(src, path.join(out, item), { recursive: true });
  count++;
}
fs.writeFileSync(path.join(out, ".nojekyll"), "");
console.log("Đã gom " + count + " mục vào site/");
