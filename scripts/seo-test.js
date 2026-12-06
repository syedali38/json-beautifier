const fs = require("fs");
const path = require("path");
const catalog = require("../src/data/tools");
const { analyze } = require("./lib/analyze");
const { gitDates } = require("./lib/git-dates");
const { decodeHtml } = require("./lib/html-tools");

const ROOT = path.join(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const AUDIT = path.join(ROOT, "docs", "SEO_AUDIT.md");
const BANNED = new Set(["click here", "here", "read more", "compare", "link"]);

function pngSize(file) {
  const buf = fs.readFileSync(file);
  if (buf.length < 24 || buf[0] !== 0x89 || buf.toString("ascii", 1, 4) !== "PNG") return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function visibleCrumbs(html) {
  const nav = html.match(/<nav class="breadcrumbs"[\s\S]*?<\/nav>/i);
  if (!nav) return [];
  const names = [];
  const re = /<(?:a|span)\b[^>]*>([\s\S]*?)<\/(?:a|span)>/gi;
  let match;
  while ((match = re.exec(nav[0]))) {
    const text = decodeHtml(match[1].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
    if (text && text !== "/") names.push(text);
  }
  return names;
}

function main() {
  if (!fs.existsSync(DIST)) throw new Error("dist/ is missing. Run node scripts/build.js first.");
  const failures = [];
  function fail(message) { failures.push(message); }
  const pages = analyze(DIST);
  const titles = new Set();
  const descriptions = new Set();
  pages.forEach(function (page) {
    if (page.lang !== "en") fail(page.url + " html lang is " + page.lang);
    if (!page.hasCharset) fail(page.url + " missing charset");
    if (!page.hasViewport) fail(page.url + " missing viewport");
    if (!page.hasFavicon) fail(page.url + " missing favicon");
    if ((page.html.match(/rel=["']canonical["']/gi) || []).length !== 1) fail(page.url + " canonical count");
    if (page.h1s.length !== 1) fail(page.url + " H1 count " + page.h1s.length);
    if (page.ogTitle !== page.title) fail(page.url + " og:title does not match title");
    if (page.ogDescription !== page.description) fail(page.url + " og:description does not match description");
    if (page.hashJsonInput) fail(page.url + " still links to #json-input");
    page.anchors.forEach(function (text) {
      if (BANNED.has(text)) fail(page.url + " banned anchor: " + text);
    });
    page.jsonLd.forEach(function (data) {
      if (!data || typeof data !== "object") fail(page.url + " JSON-LD is not an object");
    });
    if (!page.indexable) return;
    if (page.titleLength < 30 || page.titleLength > 60) fail(page.url + " title length " + page.titleLength);
    if (titles.has(page.title)) fail("duplicate title " + page.title);
    titles.add(page.title);
    if (page.descriptionLength < 120 || page.descriptionLength > 160) fail(page.url + " description length " + page.descriptionLength);
    if (descriptions.has(page.description)) fail("duplicate description " + page.url);
    descriptions.add(page.description);
    let canonicalUrl;
    try { canonicalUrl = new URL(page.canonical); } catch (error) { canonicalUrl = null; }
    if (!canonicalUrl || canonicalUrl.protocol !== "https:" || canonicalUrl.host !== "jsonforgekit.com" || !canonicalUrl.pathname.endsWith("/") || canonicalUrl.search || canonicalUrl.hash) {
      fail(page.url + " canonical is not a trailing-slash HTTPS URL: " + page.canonical);
    }
    if (page.inbound < 3) fail(page.url + " inbound links " + page.inbound);
    if (!page.ogImage) fail(page.url + " missing og:image");
    else {
      let imageUrl = null;
      try { imageUrl = new URL(page.ogImage); } catch (error) { imageUrl = null; }
      const relPath = imageUrl ? decodeURIComponent(imageUrl.pathname).replace(/^\/+/, "") : "";
      const imageFile = relPath ? path.join(DIST, relPath) : "";
      if (!imageUrl || imageUrl.host !== "jsonforgekit.com" || !imageFile || !fs.existsSync(imageFile)) {
        fail(page.url + " og:image does not point at a built file: " + page.ogImage);
      } else {
        const size = pngSize(imageFile);
        if (!size || size.width !== 1200 || size.height !== 630) {
          fail(page.url + " og:image is not a 1200x630 PNG");
        }
      }
    }
  });

  const robots = fs.readFileSync(path.join(DIST, "robots.txt"), "utf8").replace(/\r\n/g, "\n").trim();
  if (robots !== "User-agent: *\nAllow: /\n\nSitemap: https://jsonforgekit.com/sitemap.xml") fail("robots.txt text");
  const ads = fs.readFileSync(path.join(DIST, "ads.txt"), "utf8");
  if (!ads.includes("pub-3484730538241255")) fail("ads.txt publisher");
  const sitemap = fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8");
  if (/<changefreq>|<priority>/.test(sitemap)) fail("sitemap has changefreq or priority");
  const locs = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g));
  const indexable = pages.filter(function (page) { return page.indexable; });
  const expectedLocs = indexable.map(function (page) { return page.canonical; }).sort();
  const gotLocs = locs.map(function (item) { return item[1]; }).sort();
  if (expectedLocs.join("\n") !== gotLocs.join("\n")) fail("sitemap URLs do not match indexable canonicals");
  locs.forEach(function (item) {
    if (!/^https:\/\/jsonforgekit\.com\/.*\/$/.test(item[1]) && item[1] !== "https://jsonforgekit.com/") {
      fail("sitemap loc is not trailing-slash HTTPS: " + item[1]);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item[2])) fail("sitemap lastmod " + item[2]);
    const tool = catalog.tools.find(function (entry) { return catalog.canonicalUrl(entry.url) === item[1]; });
    if (!tool) fail("sitemap loc has no catalog page " + item[1]);
    else if (gitDates(ROOT, tool.file).modified !== item[2]) fail(tool.url + " lastmod is not the git or mtime date");
  });
  const notFound = pages.find(function (page) { return page.url === "/404.html"; });
  if (!notFound || notFound.indexable) fail("404 is missing or indexable");
  if (sitemap.includes("/404.html")) fail("404 is in the sitemap");

  pages.forEach(function (page) {
    if (page.url === "/") {
      const types = page.jsonLdTypes;
      if (!types.includes("WebSite")) fail("homepage missing WebSite");
      if (types.includes("BreadcrumbList")) fail("homepage has a BreadcrumbList without a visible trail requirement");
      if (visibleCrumbs(page.html).length) fail("homepage has visible breadcrumbs");
      return;
    }
    const crumbs = page.jsonLd.find(function (item) { return item["@type"] === "BreadcrumbList"; });
    if (!crumbs) fail(page.url + " missing BreadcrumbList");
    else {
      const names = (crumbs.itemListElement || []).map(function (item) { return item.name; });
      const visible = visibleCrumbs(page.html);
      if (names.join("|") !== visible.join("|")) fail(page.url + " breadcrumbs " + JSON.stringify(visible) + " vs " + JSON.stringify(names));
    }
  });

  catalog.tools.forEach(function (tool) {
    const page = pages.find(function (item) { return item.url === tool.url; });
    if (!page) {
      fail("missing built page " + tool.url);
      return;
    }
    const primary = page.jsonLd.find(function (item) {
      return item["@type"] === "WebSite" || item["@type"] === "WebApplication" || item["@type"] === "TechArticle" || item["@type"] === "WebPage";
    });
    if (tool.kind === "home" && (!primary || primary["@type"] !== "WebSite")) fail(tool.url + " schema");
    if (tool.kind === "tool") {
      if (!primary || primary["@type"] !== "WebApplication") fail(tool.url + " is not WebApplication");
      else {
        if (primary.applicationCategory !== "DeveloperApplication") fail(tool.url + " applicationCategory");
        if (!primary.offers || primary.offers.price !== "0") fail(tool.url + " price");
        if (primary.isAccessibleForFree !== true) fail(tool.url + " isAccessibleForFree");
      }
    }
    if (tool.kind === "guide") {
      const dates = gitDates(ROOT, tool.file);
      if (!primary || primary["@type"] !== "TechArticle") fail(tool.url + " is not TechArticle");
      else {
        if (primary.datePublished !== dates.published) fail(tool.url + " datePublished");
        if (primary.dateModified !== dates.modified) fail(tool.url + " dateModified");
      }
    }
    if ((tool.kind === "hub" || tool.kind === "info") && (!primary || primary["@type"] !== "WebPage")) {
      fail(tool.url + " is not WebPage");
    }
  });

  const lines = failures.length
    ? failures.map(function (item) { return "- " + item; })
    : ["- All Phase 0 and Phase 1 assertions passed."];
  const section = [
    "",
    "## SEO test results",
    "",
    "Ran `node scripts/seo-test.js` against `dist/`.",
    "",
    failures.length ? "Failures: " + failures.length + "." : "Result: passed (" + pages.length + " HTML files, " + indexable.length + " indexable).",
    ""
  ].concat(lines).join("\n") + "\n";
  const currentText = fs.readFileSync(AUDIT, "utf8");
  const testMarker = currentText.search(/\n## SEO test results\r?\n/);
  const current = (testMarker === -1 ? currentText : currentText.slice(0, testMarker)).trimEnd();
  fs.writeFileSync(AUDIT, current + section);
  if (failures.length) {
    console.error(failures.join("\n"));
    process.exit(1);
  }
  console.log("SEO tests passed");
}

main();
