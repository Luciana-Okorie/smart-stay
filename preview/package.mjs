import { build } from "esbuild";
import fs from "node:fs";
import sharp from "sharp";
import path from "node:path";
const images = {};
for (const name of fs.readdirSync("public").filter((x) => x.endsWith(".jpg"))) {
  const bytes = await sharp(path.join("public", name))
    .resize({ width: 1200, withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer();
  images["/" + name] = "data:image/webp;base64," + bytes.toString("base64");
}
const bundle = await build({
  entryPoints: ["preview/main.tsx"],
  bundle: true,
  write: false,
  outdir: "preview/build",
  minify: true,
  legalComments: "inline",
  platform: "browser",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".png": "dataurl" },
  plugins: [
    {
      name: "portable",
      setup(b) {
        b.onResolve({ filter: /^\.\/base\.css$/ }, () => ({
          path: path.resolve("app/style.css"),
        }));
        b.onResolve({ filter: /^\/.*\.jpg$/ }, (args) => ({
          path: args.path,
          external: true,
        }));
        b.onLoad({ filter: /[\\/]app[\\/].*\.tsx$/ }, async (args) => {
          let code = fs.readFileSync(args.path, "utf8");
          if (args.path.endsWith("page.tsx")) {
            code = code
              .replace(
                /import dynamic from "next\/dynamic";/,
                'import {previewApi} from "../preview/main";import Tour from "./Tour";import Panorama from "./Panorama";',
              )
              .replace(
                /const Panorama = dynamic[\s\S]*?const rooms =/,
                "const rooms =",
              )
              .replaceAll('fetch("/api/"', 'previewApi("/api/"')
              .replace("document.cookie", '""');
          }
          if (args.path.endsWith("Collection.tsx"))
            code =
              code.slice(0, code.indexOf("export function useTourLog")) +
              "export function useTourLog(){}";
          code = code
            .replace(
              /"\/" \+ (h\.photo|photo) \+ "\.jpg"/g,
              'window.demoImages["/"+$1+".jpg"]',
            )
            .replace(
              /"\/(\d{13}-[\da-f]+\.jpg)"/g,
              '{window.demoImages["/$1"]}',
            );
          return { contents: code, loader: "tsx" };
        });
      },
    },
  ],
});
let css = bundle.outputFiles.find((x) => x.path.endsWith(".css")).text;
const js = bundle.outputFiles.find((x) => x.path.endsWith(".js")).text;
for (const [url, src] of Object.entries(images)) css = css.replaceAll(url, src);
const html =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Smart Stay | Interactive travel demo</title><style>' +
  css +
  '</style></head><body><div id="root">Opening Smart Stay…</div><script>window.demoImages=' +
  JSON.stringify(images) +
  ";" +
  js.replace(/<\/script/gi, "<\\/script") +
  "</script></body></html>";
fs.mkdirSync("application", { recursive: true });
fs.writeFileSync("application/Smart-Stay-Demo.html", html);
console.log("Portable build", html.length);
