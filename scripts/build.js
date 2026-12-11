const fs = require("fs");
const path = require("path");
const catalog = require("../src/data/tools");
const { gitDates } = require("./lib/git-dates");
const { escapeHtml, replaceBalanced, upsertMarked, stripMarked } = require("./lib/html-tools");
const chrome = require("./lib/chrome");
const pages = require("./lib/pages");

const ROOT = path.join(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const PRIMARY = new Set(["SoftwareApplication", "WebApplication", "WebSite", "TechArticle", "WebPage"]);

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function write(rel, text) {
  const abs = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, text);
}

function assertCrawlFiles() {
  const robots = read("robots.txt").replace(/\r\n/g, "\n").trim();
  const expected = "User-agent: *\nAllow: /\n\nSitemap: https://jsonforgekit.com/sitemap.xml";
  if (robots !== expected) throw new Error("robots.txt does not match the required text");
  const ads = read("ads.txt");
  if (!ads.includes("google.com, pub-3484730538241255, DIRECT, f08c47fec0942fa0")) {
    throw new Error("ads.txt is missing publisher pub-3484730538241255");
  }
  if (!read("index.html").includes("ca-pub-3484730538241255")) {
    throw new Error("google-adsense-account meta does not match ads.txt");
  }
}

function jsonScript(data) {
  return '<script type="application/ld+json">\n' + JSON.stringify(data, null, 2) + "\n</script>";
}

function setTitle(html, title) {
  if (!/<title>[\s\S]*?<\/title>/.test(html)) throw new Error("missing title");
  return html.replace(/<title>[\s\S]*?<\/title>/, function () {
    return "<title>" + escapeHtml(title) + "</title>";
  });
}

function setMeta(html, attr, key, value, rel) {
  const encoded = escapeHtml(value);
  const re = new RegExp("(<meta\\b[^>]*" + attr + "=[\"']" + key + "[\"'][^>]*content=[\"'])[^\"']*([\"'])", "i");
  if (!re.test(html)) throw new Error("missing meta " + key + " in " + rel);
  return html.replace(re, function (_, open, close) { return open + encoded + close; });
}

function metaTag(attr, key, value) {
  return '    <meta ' + attr + '="' + key + '" content="' + escapeHtml(value) + '" />';
}

function applyOpenGraph(html, tool) {
  if (!tool.ogImage) return html;
  const fields = [
    ["property", "og:image", tool.ogImage],
    ["property", "og:image:width", "1200"],
    ["property", "og:image:height", "630"],
    ["property", "og:image:alt", tool.ogImageAlt || tool.name],
    ["name", "twitter:card", "summary_large_image"],
    ["name", "twitter:image", tool.ogImage]
  ];
  const missing = [];
  fields.forEach(function (field) {
    const exists = new RegExp("<meta\\b[^>]*" + field[0] + "=[\"']" + field[1] + "[\"']", "i").test(html);
    if (exists) html = setMeta(html, field[0], field[1], field[2], tool.file);
    else missing.push(metaTag(field[0], field[1], field[2]));
  });
  if (!missing.length) return html;
  const block = missing.join("\n");
  if (/<meta property="og:url"[^>]*>/i.test(html)) {
    return html.replace(/<meta property="og:url"[^>]*>/i, function (tag) { return tag + "\n" + block; });
  }
  return html.replace("</head>", block + "\n</head>");
}

function canonicalHref(html) {
  const match = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/i);
  if (!match) return "";
  const href = /href=["']([^"']+)["']/i.exec(match[0]);
  return href ? href[1] : "";
}

function applyJsonLd(html, tool, dates) {
  let sawPrimary = false;
  let sawCrumbs = false;
  html = html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, function (full, body) {
    const data = JSON.parse(body);
    const type = data["@type"];
    if (type === "FAQPage") return full;
    if (type === "BreadcrumbList") {
      sawCrumbs = true;
      if (tool.kind === "home") return "";
      return jsonScript(chrome.breadcrumbJson(tool));
    }
    if (PRIMARY.has(type)) {
      if (sawPrimary) return "";
      sawPrimary = true;
      return jsonScript(chrome.primarySchema(tool, dates));
    }
    return full;
  });
  if (!sawPrimary) {
    html = html.replace("</head>", jsonScript(chrome.primarySchema(tool, dates)) + "\n</head>");
  }
  if (tool.kind !== "home" && !sawCrumbs) {
    html = html.replace("</head>", jsonScript(chrome.breadcrumbJson(tool)) + "\n</head>");
  }
  return html;
}

function applyPage(rel, html) {
  const tool = catalog.tools.find(function (item) { return item.file === rel; });
  const url = tool ? tool.url : (rel === "404.html" ? "/404.html" : "");
  html = html.replace(/href=(["'])[^"']*#json-input\1/g, "href=$1/json-validator/$1");
  html = html.replace('<a href="/jsonlint-alternative/">Compare</a>', '<a href="/jsonlint-alternative/">JSONLint alternative</a>');
  html = upsertMarked(html, "nav", chrome.renderNav(url), function (source, wrapped) {
    const next = replaceBalanced(source, /<nav class="site-nav"/i, "nav", wrapped);
    if (!next) throw new Error("missing site nav in " + rel);
    return next;
  });
  html = upsertMarked(html, "footer", chrome.renderFooter(url), function (source, wrapped) {
    const next = replaceBalanced(source, /<nav class="footer-silos"/i, "nav", wrapped);
    if (!next) throw new Error("missing footer in " + rel);
    return next;
  });
  if (rel === "404.html") {
    html = upsertMarked(html, "crumbs", chrome.renderCrumbNav(chrome.notFoundCrumbs()), function (source, wrapped) {
      return source.replace(/<h1\b/, wrapped + "\n<h1");
    });
  } else if (tool && tool.kind !== "home") {
    html = upsertMarked(html, "crumbs", chrome.renderCrumbNav(chrome.crumbParts(tool)), function (source, wrapped) {
      return source.replace(/<h1\b/, wrapped + "\n<h1");
    });
  } else {
    html = stripMarked(html, "crumbs");
  }
  if (tool) {
    html = upsertMarked(html, "related", chrome.renderRelated(tool), function (source, wrapped) {
      const at = source.lastIndexOf("</main>");
      if (at === -1) throw new Error("missing </main> in " + rel);
      return source.slice(0, at) + wrapped + "\n" + source.slice(at);
    });
    const found = canonicalHref(html);
    const expected = catalog.canonicalUrl(tool.url);
    if (found !== expected) throw new Error(rel + " canonical is " + found + " and must stay " + expected);
    html = setTitle(html, tool.title);
    html = setMeta(html, "name", "description", tool.description, rel);
    html = setMeta(html, "property", "og:title", tool.title, rel);
    html = setMeta(html, "property", "og:description", tool.description, rel);
    html = setMeta(html, "name", "twitter:title", tool.title, rel);
    html = setMeta(html, "name", "twitter:description", tool.description, rel);
    if (/property=["']og:url["']/i.test(html)) html = setMeta(html, "property", "og:url", expected, rel);
    html = applyOpenGraph(html, tool);
    html = applyJsonLd(html, tool, gitDates(ROOT, rel));
  }
  return html;
}

function walkHtml(dir, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (entry) {
    if (dir === ROOT && [".git", "docs", "scripts", "src", "node_modules", "dist", "seo-content"].includes(entry.name)) return;
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(abs, out);
    else if (entry.name.endsWith(".html")) out.push(path.relative(ROOT, abs).split(path.sep).join("/"));
  });
}

function writeSitemap() {
  const entries = catalog.tools.map(function (tool) {
    const html = read(tool.file);
    if (/name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) return null;
    const dates = gitDates(ROOT, tool.file);
    return { loc: catalog.canonicalUrl(tool.url), lastmod: dates.modified };
  }).filter(Boolean);
  entries.sort(function (a, b) {
    if (a.loc === catalog.SITE + "/") return -1;
    if (b.loc === catalog.SITE + "/") return 1;
    return a.loc < b.loc ? -1 : 1;
  });
  const body = entries.map(function (entry) {
    return "  <url>\n    <loc>" + entry.loc + "</loc>\n    <lastmod>" + entry.lastmod + "</lastmod>\n  </url>";
  }).join("\n");
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + body + "\n</urlset>\n";
  if (/<changefreq>|<priority>/.test(xml)) throw new Error("sitemap included changefreq or priority");
  write("sitemap.xml", xml);
}

function copyPublish(src, dest, top) {
  fs.mkdirSync(dest, { recursive: true });
  const skipDirs = new Set([".git", "docs", "scripts", "src", "node_modules", "dist", "seo-content"]);
  const skipFiles = new Set(["package.json", "package-lock.json", "PRD.md", "README.md"]);
  fs.readdirSync(src, { withFileTypes: true }).forEach(function (entry) {
    if (top && (entry.name.startsWith(".") || skipDirs.has(entry.name) || skipFiles.has(entry.name))) return;
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyPublish(from, to, false);
    else fs.copyFileSync(from, to);
  });
}

function main() {
  catalog.assertCatalog();
  assertCrawlFiles();
  if (!fs.existsSync(path.join(ROOT, "_redirects"))) {
    throw new Error("missing _redirects");
  }
  ["/json-validator/", "/json-minifier/", "/json-pretty-print/"].forEach(function (url) {
    const tool = catalog.byUrl(url);
    write(tool.file, pages.renderFocused(ROOT, tool));
  });
  const hub = catalog.byUrl("/tools/");
  write(hub.file, pages.renderHub(ROOT, hub));
  const files = [];
  walkHtml(ROOT, files);
  files.forEach(function (rel) {
    write(rel, applyPage(rel, read(rel)));
  });
  writeSitemap();
  fs.rmSync(DIST, { recursive: true, force: true });
  copyPublish(ROOT, DIST, true);
  console.log("Built " + files.length + " HTML files and sitemap.xml into dist/");
}

main();
