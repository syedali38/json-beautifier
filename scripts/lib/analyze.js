const fs = require("fs");
const path = require("path");
const { decodeHtml } = require("./html-tools");

function listHtml(dist) {
  const files = [];
  function walk(dir) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach(function (entry) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".html")) files.push(full);
    });
  }
  walk(dist);
  return files.sort();
}

function pageUrl(dist, file) {
  const rel = path.relative(dist, file).split(path.sep).join("/");
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html")) return "/" + rel.slice(0, -"index.html".length);
  return "/" + rel;
}

function metaContent(html, attr, key) {
  const re = new RegExp("<meta\\b[^>]*" + attr + "=[\"']" + key + "[\"'][^>]*>", "i");
  const match = re.exec(html);
  if (!match) return "";
  const content = /content=["']([^"']*)["']/i.exec(match[0]);
  return content ? decodeHtml(content[1]).trim() : "";
}

function textOf(fragment) {
  return decodeHtml(fragment.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function normalizeHref(href) {
  if (!href || href.startsWith("mailto:") || href.startsWith("javascript:")) return null;
  let url;
  try {
    url = new URL(href, "https://jsonforgekit.com/");
  } catch (error) {
    return null;
  }
  if (url.protocol !== "https:" || url.host !== "jsonforgekit.com") return null;
  let pathname = url.pathname;
  if (pathname === "/index.html") pathname = "/";
  else if (pathname.endsWith("/index.html")) pathname = pathname.slice(0, -"index.html".length);
  else if (pathname !== "/" && !pathname.endsWith("/") && !pathname.includes(".")) pathname += "/";
  return pathname;
}

function parsePage(dist, file) {
  const html = fs.readFileSync(file, "utf8");
  const url = pageUrl(dist, file);
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? textOf(titleMatch[1]) : "";
  const description = metaContent(html, "name", "description");
  const canonicalMatch = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/i);
  const canonicalHref = canonicalMatch ? (/href=["']([^"']+)["']/i.exec(canonicalMatch[0]) || [])[1] || "" : "";
  const h1s = [];
  const h1Re = /<h1\b[^>]*>([\s\S]*?)<\/h1>/gi;
  let h1Match;
  while ((h1Match = h1Re.exec(html))) h1s.push(textOf(h1Match[1]));
  const body = (html.match(/<body[\s\S]*<\/body>/i) || [""])[0]
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ");
  const wordText = textOf(body);
  const words = wordText ? wordText.split(" ").length : 0;
  const jsonLd = [];
  const ldRe = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi;
  let ldMatch;
  while ((ldMatch = ldRe.exec(html))) {
    jsonLd.push(JSON.parse(ldMatch[1]));
  }
  const hrefs = [];
  const anchors = [];
  const aRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let aMatch;
  while ((aMatch = aRe.exec(html))) {
    const hrefMatch = /href\s*=\s*["']([^"']*)["']/i.exec(aMatch[1]);
    if (hrefMatch) {
      const normalized = normalizeHref(hrefMatch[1]);
      if (normalized) hrefs.push(normalized);
    }
    anchors.push(textOf(aMatch[2]).toLowerCase());
  }
  const robots = metaContent(html, "name", "robots");
  const ogImage = metaContent(html, "property", "og:image");
  let ogImageStatus = "missing";
  if (ogImage) {
    let assetPath = "";
    try {
      const imageUrl = new URL(ogImage);
      assetPath = imageUrl.pathname.replace(/^\//, "");
    } catch (error) {
      assetPath = "";
    }
    const assetFile = assetPath ? path.join(dist, assetPath) : "";
    ogImageStatus = assetFile && fs.existsSync(assetFile) ? "present" : "declared, asset missing";
  }
  return {
    file: file,
    url: url,
    html: html,
    title: title,
    titleLength: title.length,
    description: description,
    descriptionLength: description.length,
    canonical: decodeHtml(canonicalHref),
    h1s: h1s,
    words: words,
    jsonLd: jsonLd,
    jsonLdTypes: jsonLd.map(function (item) { return item["@type"] || ""; }).filter(Boolean),
    hrefs: hrefs,
    anchors: anchors,
    indexable: !/noindex/i.test(robots),
    lang: (/<html\b[^>]*lang=["']([^"']+)["']/i.exec(html) || [])[1] || "",
    hasCharset: /<meta\b[^>]*charset=["']?utf-8/i.test(html),
    hasViewport: /<meta\b[^>]*name=["']viewport["']/i.test(html),
    hasFavicon: /<link\b[^>]*rel=["'][^"']*icon[^"']*["']/i.test(html),
    ogTitle: metaContent(html, "property", "og:title"),
    ogDescription: metaContent(html, "property", "og:description"),
    ogImage: ogImage,
    ogImageStatus: ogImageStatus,
    hashJsonInput: /href\s*=\s*["'][^"']*#json-input/i.test(html)
  };
}

function analyze(dist) {
  const pages = listHtml(dist).map(function (file) { return parsePage(dist, file); });
  const known = {};
  pages.forEach(function (page) { known[page.url] = 0; });
  pages.forEach(function (page) {
    page.hrefs.forEach(function (href) {
      if (href !== page.url && Object.prototype.hasOwnProperty.call(known, href)) known[href] += 1;
    });
  });
  pages.forEach(function (page) { page.inbound = known[page.url]; });
  return pages;
}

module.exports = { analyze: analyze, normalizeHref: normalizeHref };
