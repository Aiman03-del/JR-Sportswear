// Binary favicons can't be pushed through the GitHub connector (UTF-8
// only), so they live in the repo as base64 text and are materialised
// into public/ at build time (see the "prebuild" script in package.json).
// Source artwork: public/logo.png (the real JR Sportswear logo).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
mkdirSync("public", { recursive: true });
for (const name of ["favicon.ico", "favicon.png"]) {
  const b64 = readFileSync(`assets-base64/${name}.b64`, "utf8").replace(/\s/g, "");
  writeFileSync(`public/${name}`, Buffer.from(b64, "base64"));
}
console.log("Generated public favicon.ico + favicon.png from base64");
