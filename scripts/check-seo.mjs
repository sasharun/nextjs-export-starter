#!/usr/bin/env node
// SEO / GEO smoke test against the production build output (.next/server/app).
// Run after `next build`:  node scripts/check-seo.mjs
// Checks: every prerendered HTML page has a canonical, an en/zh/x-default hreflang set,
// valid JSON-LD; sitemap lists every page for every locale; robots.txt and llms.txt exist.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const root = ".next/server/app";
if (!existsSync(root)) {
  console.error(`✗ ${root} not found — run \`next build\` first.`);
  process.exit(1);
}

const errors = [];
const fail = (msg) => errors.push(msg);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const htmlFiles = walk(root).filter(
  (f) => f.endsWith(".html") && !/_not-found|_global-error/.test(f)
);
if (htmlFiles.length === 0) fail("no prerendered HTML pages found");

for (const file of htmlFiles) {
  const rel = relative(root, file);
  const html = readFileSync(file, "utf8");

  if (!/<link rel="canonical" href="https?:\/\/[^"]+"/.test(html)) fail(`${rel}: missing absolute canonical`);
  for (const lang of ["en", "zh", "x-default"]) {
    if (!new RegExp(`<link rel="alternate" hrefLang="${lang}" href="https?://`).test(html)) {
      fail(`${rel}: missing hreflang="${lang}"`);
    }
  }
  if (!/<html lang="[a-zA-Z-]+"/.test(html)) fail(`${rel}: missing <html lang>`);

  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  for (const [, json] of blocks) {
    let data;
    try {
      data = JSON.parse(json);
    } catch (e) {
      fail(`${rel}: JSON-LD does not parse (${e.message})`);
      continue;
    }
    if (data["@context"] !== "https://schema.org") fail(`${rel}: JSON-LD @context is not https://schema.org`);
    if (!data["@type"]) fail(`${rel}: JSON-LD missing @type`);
    if (data["@type"] === "Product") {
      const imgs = [].concat(data.image ?? []);
      if (imgs.length === 0) fail(`${rel}: Product JSON-LD has no image`);
      for (const src of imgs) if (!/^https?:\/\//.test(src)) fail(`${rel}: Product image not absolute: ${src}`);
    }
  }
}

const sitemapFile = join(root, "sitemap.xml.body");
if (!existsSync(sitemapFile)) {
  fail("sitemap.xml not generated");
} else {
  const xml = readFileSync(sitemapFile, "utf8");
  const locs = new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname));
  for (const file of htmlFiles) {
    const path = "/" + relative(root, file).replace(/\.html$/, "").replace(/\\/g, "/");
    if (!locs.has(path)) fail(`sitemap.xml: missing <loc> for ${path}`);
  }
  if (!xml.includes('hreflang="x-default"')) fail("sitemap.xml: no x-default alternates");
}

for (const f of ["robots.txt.body", "llms.txt.body"]) {
  if (!existsSync(join(root, f))) fail(`${f.replace(".body", "")} not generated`);
}
if (existsSync(join(root, "llms.txt.body")) && readFileSync(join(root, "llms.txt.body"), "utf8").includes("?cat=")) {
  fail("llms.txt: uses ?cat= links, which the products page ignores");
}

if (errors.length) {
  console.error(`✗ SEO check failed (${errors.length}):\n  - ` + errors.join("\n  - "));
  process.exit(1);
}
console.log(`✓ SEO check passed: ${htmlFiles.length} pages, sitemap, robots.txt, llms.txt`);
