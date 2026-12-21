import { build } from "esbuild";
await build({
  entryPoints: ["scene/director.js"],
  bundle: true,
  format: "esm",
  target: "es2020",
  minify: true,
  legalComments: "inline",
  outfile: "docs/static/js/world.js",
});
