// Produce one portable HTML file without changing the Pages build.
import { build } from "vite";
import { readFileSync, writeFileSync } from "node:fs";
const { output } = await build({
  build: {
    write: false,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const source = (suffix) => output.find((asset) => asset.fileName.endsWith(suffix));
const audio = readFileSync("public/aurora.mp3").toString("base64");
const js = source(".js").code
  .replace("./aurora.mp3", "data:audio/mpeg;base64," + audio)
  .replaceAll("../../\"", "https://kajica2.github.io/kai-minis/\"")
  .replace(/<\/script/gi, "<\\/script");
const notices = readFileSync("../THIRD-PARTY-NOTICES.txt", "utf8")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const html = source(".html").source
  .replace(/<script type="module"[^>]*><\/script>/, "")
  .replace(/<link rel="stylesheet"[^>]*>/, () => "<style>" + source(".css").source + "</style>")
  .replace("</body>", () => '<pre hidden>' + notices + '</pre><script type="module">' + js + "</script></body>");
writeFileSync(process.argv[2] || "kinetic-offline.html", html);
