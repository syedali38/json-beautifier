const fs = require("fs");
const path = require("path");
const catalog = require("../../src/data/tools");
const content = require("../../src/content/focused-pages");
const { escapeHtml } = require("./html-tools");
const { renderHubBody } = require("./chrome");

function jsonLdScript(data) {
  return '<script type="application/ld+json">\n' + JSON.stringify(data, null, 2) + "\n</script>";
}

function faqSchema(faqs) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(function (faq) {
      return {
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a }
      };
    })
  };
}

function renderFaqs(faqs) {
  const items = faqs.map(function (faq) {
    return "<h3>" + escapeHtml(faq.q) + "</h3>\n<p>" + escapeHtml(faq.a) + "</p>";
  }).join("\n");
  return '<section class="info-section" aria-labelledby="faq-heading"><h2 id="faq-heading">FAQ</h2>\n' + items + "\n</section>";
}

function consentSnippet(root) {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const match = html.match(/<script>\s*window\.dataLayer[\s\S]*?<\/script>/);
  if (!match) throw new Error("Could not read the analytics consent snippet from index.html");
  return match[0];
}

function button(id, label, primary) {
  const cls = primary ? "btn btn-primary" : "btn btn-secondary";
  const keys = primary ? ' aria-keyshortcuts="Control+Enter Meta+Enter"' : "";
  return '<button type="button" id="' + id + '" class="' + cls + '"' + keys + ">" + label + "</button>";
}

function toolCard(preset) {
  const beautifyPrimary = preset === "beautify";
  const minifyPrimary = preset === "minify";
  const validatePrimary = preset === "validate";
  const savings = preset === "minify"
    ? '<p id="minify-savings" class="tool-note">Paste JSON and choose Minify JSON to see the byte change.</p>'
    : "";
  return `
        <section class="card" aria-label="JSON editor" data-formatter data-preset="${preset}">
          <div class="editor-grid">
            <div class="editor-pane">
              <label class="editor-label" for="json-input">JSON input</label>
              <textarea id="json-input" class="editor" spellcheck="false" autocomplete="off" data-accept-transfer aria-describedby="status-message" placeholder='Paste JSON here, for example: {"name":"Ada","ready":true}'></textarea>
            </div>
            <div class="editor-pane">
              <label class="editor-label" for="json-output">JSON result</label>
              <textarea id="json-output" class="editor" readonly spellcheck="false" autocomplete="off" aria-describedby="status-message" placeholder="The result appears here."></textarea>
            </div>
          </div>
          <div class="actions" role="group" aria-label="JSON actions">
            ${button("beautify-btn", "Beautify JSON", beautifyPrimary)}
            ${button("fix-btn", "Auto-Fix Errors", false)}
            ${button("minify-btn", "Minify JSON", minifyPrimary)}
            <label class="indent-control" for="indent-mode">Indentation
              <select id="indent-mode">
                <option value="2" selected>2 Spaces</option>
                <option value="4">4 Spaces</option>
                <option value="tab">Tab</option>
              </select>
            </label>
            <label class="btn btn-secondary file-btn">Open .json/.jsonc
              <input id="file-input" class="file-input" type="file" accept=".json,.jsonc,application/json,text/json" aria-label="Open a .json or .jsonc file up to 10 MB. It is read in this browser." />
            </label>
            ${button("download-btn", "Download .json", false)}
            ${button("copy-btn", "Copy JSON", false)}
            ${button("validate-btn", "Validate JSON", validatePrimary)}
            <button type="button" id="clear-btn" class="btn btn-ghost">Clear</button>
          </div>
          <p class="stats-caption" id="stats-caption">Input</p>
          <dl class="stats">
            <div><dt>Size</dt><dd id="stat-size">0 B</dd></div>
            <div><dt>Lines</dt><dd id="stat-lines">0</dd></div>
            <div><dt>Keys</dt><dd id="stat-keys">0</dd></div>
            <div><dt>Depth</dt><dd id="stat-depth">0</dd></div>
          </dl>
          ${savings}
          <p id="status-message" class="status" role="status" aria-live="polite"></p>
          <aside class="ad-slot ad-slot-leaderboard" data-ad-slot="below-output" aria-hidden="true"></aside>
        </section>
        <p id="fix-toast" class="toast" hidden></p>`;
}

function head(tool, extraScripts, consent) {
  const canonical = catalog.canonicalUrl(tool.url);
  const title = escapeHtml(tool.title);
  const description = escapeHtml(tool.description);
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    ${consent}
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="google-adsense-account" content="ca-pub-3484730538241255">
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <link rel="canonical" href="${canonical}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="JSONForgeKit" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${canonical}" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg">
    <link rel="stylesheet" href="/consent.css" />
    <link rel="stylesheet" href="/site-chrome.css" />
    <link rel="stylesheet" href="/style.css" />
    ${extraScripts}
  </head>`;
}

function shell(tool, mainInner, scripts, consent) {
  return head(tool, "", consent) + `
  <body>
    <div class="page">
      <header class="hero">
        <p class="eyebrow">Local JSON tool</p>
        <nav class="site-nav" aria-label="JSON tools"><a href="/">Formatter</a></nav>
        <h1>${escapeHtml(tool.h1 || tool.name)}</h1>
        <p class="subtitle">${escapeHtml(tool.lede || tool.summary)}</p>
        <p class="section-intro">100% client-side. Your JSON never leaves this browser. No upload, no signup. A .json file up to 10 MB is read locally.</p>
      </header>
      <main>
        ${mainInner}
      </main>
      <footer class="footer">
        <p class="footer-note">Your JSON stays in this browser. No uploads. No accounts.</p>
        <nav class="footer-silos" aria-label="Site"><a href="/">JSON Formatter</a></nav>
        <span class="footer-links">
          <a href="/about/">About</a>
          <a href="/contact/">Contact</a>
          <a href="/privacy/">Privacy policy</a>
          <a href="/terms/">Terms</a>
          <button type="button" id="privacy-choices" class="privacy-choice">Privacy choices</button>
        </span>
      </footer>
    </div>
    ${scripts}
  </body>
</html>
`;
}

function renderFocused(root, tool) {
  const page = content.pages[tool.url];
  if (!page) throw new Error("Missing focused content for " + tool.url);
  const consent = consentSnippet(root);
  const scripts = [
    jsonLdScript({
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: tool.name
    }),
    jsonLdScript({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: []
    }),
    jsonLdScript(faqSchema(page.faqs))
  ].join("\n");
  const main = toolCard(tool.preset) + "\n" + page.article + "\n" + renderFaqs(page.faqs);
  const doc = shell(Object.assign({}, tool, { h1: page.h1, lede: page.lede }), main, [
    '<script src="/json-repair.js" defer></script>',
    '<script src="/formatter.js" defer></script>',
    '<script src="/transfer.js" defer></script>',
    '<script src="/nav.js" defer></script>',
    '<script src="/consent.js" defer></script><script src="/chat.js" defer></script>'
  ].join("\n"), consent);
  return doc.replace("</head>", scripts + "\n  </head>");
}

function renderHub(root, tool) {
  const consent = consentSnippet(root);
  const chooser = `<section class="info-section" aria-labelledby="chooser-heading">
          <h2 id="chooser-heading">Which tool do I need?</h2>
          <div class="table-wrap" tabindex="0">
            <table class="comparison">
              <thead><tr><th scope="col">Your problem</th><th scope="col">Use this</th></tr></thead>
              <tbody>
                <tr><th scope="row"><code>JSON.parse</code> says “Unexpected token”</th><td><a href="/json-validator/">JSON Validator</a> to find the line and column, then Auto-Fix on the <a href="/">formatter</a>. See <a href="/json-parse-error-unexpected-token/">the error guide</a>.</td></tr>
                <tr><th scope="row">File has <code>//</code> or <code>/* */</code> comments, such as tsconfig.json</th><td><a href="/remove-comments-from-json/">Remove comments from JSON</a></td></tr>
                <tr><th scope="row">Text came from Python, with single quotes, <code>True</code> or <code>None</code></th><td><a href="/json-single-quotes-to-double-quotes/">Single quotes to double quotes</a></td></tr>
                <tr><th scope="row">A comma after the last item</th><td><a href="/fix-trailing-comma-json/">Fix trailing commas</a></td></tr>
                <tr><th scope="row">One long line that is hard to read</th><td><a href="/json-pretty-print/">JSON Pretty Print</a></td></tr>
                <tr><th scope="row">You want the smallest size</th><td><a href="/json-minifier/">JSON Minifier</a></td></tr>
                <tr><th scope="row">Nested data to browse</th><td><a href="/json-viewer/">JSON Viewer</a></td></tr>
                <tr><th scope="row">Two versions differ somewhere</th><td><a href="/json-diff/">JSON Diff</a>, or <a href="/compare-two-json-files-online/">compare two files</a></td></tr>
                <tr><th scope="row">Find a value with a path such as <code>$.items[0].id</code></th><td><a href="/jsonpath-tester/">JSONPath Tester</a></td></tr>
                <tr><th scope="row">Check data against a schema</th><td><a href="/json-schema-validator/">JSON Schema Validator</a></td></tr>
                <tr><th scope="row">Keys in a stable order</th><td><a href="/sort-json-keys-alphabetically/">Sort JSON keys</a></td></tr>
                <tr><th scope="row">A token from an API or login</th><td><a href="/jwt-decoder/">JWT Decoder</a></td></tr>
                <tr><th scope="row">A JSON string full of backslashes</th><td><a href="/json-escape-unescape/">JSON Escape and Unescape</a></td></tr>
                <tr><th scope="row">Types or a schema for your code</th><td><a href="/json-to-typescript/">TypeScript</a>, <a href="/json-to-zod-schema/">Zod</a>, <a href="/json-to-go/">Go</a>, <a href="/json-to-java/">Java</a>, <a href="/json-to-csharp/">C#</a> or <a href="/json-to-python/">Python</a></td></tr>
                <tr><th scope="row">Not sure which data format to use</th><td><a href="/json-vs-yaml-vs-xml/">JSON vs YAML vs XML</a></td></tr>
              </tbody>
            </table>
          </div>
        </section>
`;
  const main = '<p>Each tool and guide below runs in the browser. The JSON you paste is not uploaded.</p>\n' + chooser + renderHubBody();
  const doc = shell(Object.assign({}, tool, {
    h1: "Free JSON Tools That Run in Your Browser",
    lede: "Format, convert, compare, and decode JSON without sending it to a server."
  }), main, [
    '<script src="/nav.js" defer></script>',
    '<script src="/consent.js" defer></script><script src="/chat.js" defer></script>'
  ].join("\n"), consent);
  const scripts = [
    jsonLdScript({
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: tool.title
    }),
    jsonLdScript({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: []
    })
  ].join("\n");
  return doc.replace("</head>", scripts + "\n  </head>");
}

module.exports = {
  renderFocused: renderFocused,
  renderHub: renderHub
};
