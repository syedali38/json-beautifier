const catalog = require("../../src/data/tools");
const { escapeHtml } = require("./html-tools");

const TOP = [
  ["/", "Formatter"],
  ["/json-viewer/", "Viewer"],
  ["/json-diff/", "Diff"],
  ["/json-to-typescript/", "TS/Zod"],
  ["/jwt-decoder/", "JWT Decoder"],
  ["/tools/", "Tools"]
];

const GROUP_IDS = {
  "Format & Validate": "nav-format",
  "Convert": "nav-convert",
  "Compare & Inspect": "nav-compare",
  "Developer Utilities": "nav-dev",
  "Guides & Comparisons": "nav-guides"
};

function currentAttr(href, current) {
  return href === current ? ' aria-current="page"' : "";
}

function renderNav(current) {
  const links = TOP.map(function (item) {
    return '<a href="' + item[0] + '"' + currentAttr(item[0], current) + ">" + item[1] + "</a>";
  }).join("\n");
  const groups = catalog.GROUPS.map(function (group) {
    const id = GROUP_IDS[group];
    const items = catalog.tools.filter(function (tool) { return tool.group === group; }).map(function (tool) {
      return '<li><a href="' + tool.url + '"' + currentAttr(tool.url, current) + ">" + escapeHtml(tool.name) + "</a></li>";
    }).join("\n");
    return '<div><p class="nav-all-heading" id="' + id + '">' + escapeHtml(group) + "</p><ul aria-labelledby=\"" + id + "\">\n" + items + "\n</ul></div>";
  }).join("\n");
  return '<nav class="site-nav" aria-label="JSON tools">\n' +
    links + "\n" +
    '<div class="nav-all">\n' +
    '<button type="button" class="nav-all-toggle" aria-expanded="false" aria-controls="all-tools-menu" aria-haspopup="true">All Tools <span class="nav-caret" aria-hidden="true">▾</span></button>\n' +
    '<div id="all-tools-menu" class="nav-all-menu" hidden>\n' +
    groups + "\n" +
    "</div>\n</div>\n</nav>";
}

function renderFooter(current) {
  const columns = catalog.GROUPS.map(function (group) {
    const links = catalog.tools.filter(function (tool) { return tool.group === group; }).map(function (tool) {
      return '<a href="' + tool.url + '"' + currentAttr(tool.url, current) + ">" + escapeHtml(tool.name) + "</a>";
    }).join("\n");
    return '<div><p class="footer-heading">' + escapeHtml(group) + "</p>\n" + links + "\n</div>";
  });
  const extra = [
    ["/tools/", "All JSON tools"],
    ["/about/", "About"],
    ["/privacy/", "Privacy"],
    ["/terms/", "Terms"],
    ["/contact/", "Contact"]
  ].map(function (item) {
    return '<a href="' + item[0] + '"' + currentAttr(item[0], current) + ">" + item[1] + "</a>";
  }).join("\n");
  const last = columns.length - 1;
  columns[last] = columns[last].replace("</div>", extra + "\n</div>");
  return '<nav class="footer-silos" aria-label="Site">\n' + columns.join("\n") + "\n</nav>";
}

function crumbParts(tool) {
  const parts = [{ href: "/", name: "Home" }];
  if (tool.kind === "info") {
    parts.push({ name: tool.name });
    return parts;
  }
  if (tool.url === "/tools/") {
    parts.push({ name: "Tools" });
    return parts;
  }
  parts.push({ href: "/tools/", name: "Tools" });
  parts.push({ name: tool.name });
  return parts;
}

function renderCrumbNav(parts) {
  const bits = [];
  parts.forEach(function (part, index) {
    if (index > 0) bits.push('<span aria-hidden="true">/</span>');
    if (part.href) bits.push('<a href="' + part.href + '">' + escapeHtml(part.name) + "</a>");
    else bits.push('<span aria-current="page">' + escapeHtml(part.name) + "</span>");
  });
  return '<nav class="breadcrumbs" aria-label="Breadcrumb">' + bits.join(" ") + "</nav>";
}

function breadcrumbList(parts) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: parts.map(function (part, index) {
      const item = {
        "@type": "ListItem",
        position: index + 1,
        name: part.name
      };
      if (part.href) item.item = catalog.canonicalUrl(part.href);
      else item.item = catalog.canonicalUrl(parts.length ? (part.itemUrl || "") : "");
      return item;
    })
  };
}

function breadcrumbJson(tool) {
  const parts = crumbParts(tool);
  const last = parts[parts.length - 1];
  const data = breadcrumbList(parts.map(function (part, index) {
    if (index === parts.length - 1) return { name: part.name, itemUrl: tool.url };
    return part;
  }));
  data.itemListElement[data.itemListElement.length - 1].item = catalog.canonicalUrl(tool.url);
  return data;
}

function notFoundCrumbs() {
  return [
    { href: "/", name: "Home" },
    { name: "Page Not Found", itemUrl: "/404.html" }
  ];
}

function primarySchema(tool, dates) {
  const url = catalog.canonicalUrl(tool.url);
  if (tool.kind === "home") {
    return {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "JSONForgeKit",
      url: catalog.SITE + "/",
      description: tool.description
    };
  }
  if (tool.kind === "tool") {
    return {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: tool.name,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Any",
      url: url,
      description: tool.description,
      isAccessibleForFree: true,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD"
      }
    };
  }
  if (tool.kind === "guide") {
    return {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: tool.title,
      name: tool.name,
      description: tool.description,
      url: url,
      datePublished: dates.published,
      dateModified: dates.modified,
      author: {
        "@type": "Organization",
        name: "JSONForgeKit",
        url: catalog.SITE + "/"
      },
      publisher: {
        "@type": "Organization",
        name: "JSONForgeKit",
        url: catalog.SITE + "/"
      }
    };
  }
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: tool.title,
    description: tool.description,
    url: url,
    isPartOf: {
      "@type": "WebSite",
      name: "JSONForgeKit",
      url: catalog.SITE + "/"
    }
  };
}

function renderRelated(tool) {
  const cards = tool.relatedUrls.map(function (href) {
    const related = catalog.byUrl(href);
    return '<article class="step-card"><h3><a href="' + related.url + '">' + escapeHtml(related.name) + "</a></h3><p>" + escapeHtml(related.summary) + "</p></article>";
  }).join("\n");
  return '<section class="related-tools" aria-labelledby="related-tools-heading"><h2 id="related-tools-heading">Related JSON tools</h2><div class="step-grid">' + cards + "</div></section>";
}

function renderHubBody() {
  const groups = catalog.GROUPS.map(function (group) {
    const items = catalog.tools.filter(function (tool) { return tool.group === group; }).map(function (tool) {
      return "<li><a href=\"" + tool.url + "\">" + escapeHtml(tool.name) + "</a> — " + escapeHtml(tool.summary) + "</li>";
    }).join("\n");
    return "<h2>" + escapeHtml(group) + "</h2>\n<ul class=\"tool-list\">\n" + items + "\n</ul>";
  }).join("\n");
  const info = catalog.tools.filter(function (tool) { return tool.kind === "info"; }).map(function (tool) {
    return "<li><a href=\"" + tool.url + "\">" + escapeHtml(tool.name) + "</a> — " + escapeHtml(tool.summary) + "</li>";
  }).join("\n");
  return groups + "\n<h2>Site pages</h2>\n<ul class=\"tool-list\">\n" + info + "\n</ul>";
}

module.exports = {
  renderNav: renderNav,
  renderFooter: renderFooter,
  crumbParts: crumbParts,
  renderCrumbNav: renderCrumbNav,
  breadcrumbJson: breadcrumbJson,
  notFoundCrumbs: notFoundCrumbs,
  primarySchema: primarySchema,
  renderRelated: renderRelated,
  renderHubBody: renderHubBody
};
