/**
 * Single source of truth for JSONForgeKit tools, guides, and site pages.
 * Node CommonJS, because this static site has no TypeScript compiler.
 * Titles are the visible strings (30–60). Descriptions are the meta strings (120–160).
 */

const SITE = "https://jsonforgekit.com";

const tools = [
  {
    url: "/",
    file: "index.html",
    name: "JSON Formatter",
    primaryQuery: "json formatter",
    title: "JSON Formatter Online - Beautify, Minify, Fix Free",
    description: "Beautify, minify, validate, and auto-fix JSON in your browser. Errors include the line and column. 100% client-side, no upload.",
    summary: "Beautify, minify, validate, and auto-fix JSON without uploading it.",
    group: "Format & Validate",
    kind: "home",
    relatedUrls: ["/json-validator/", "/json-minifier/", "/json-pretty-print/", "/json-viewer/", "/json-to-csv/"]
  },
  {
    url: "/json-validator/",
    file: "json-validator/index.html",
    name: "JSON Validator",
    primaryQuery: "json validator",
    title: "JSON Validator Online - Check Syntax & Line Errors Free",
    description: "Validate JSON syntax instantly in your browser with exact line and column error reporting. 100% client-side, no upload required.",
    summary: "Check JSON syntax and report the line and column of the first error.",
    group: "Format & Validate",
    kind: "tool",
    preset: "validate",
    ogImage: "https://jsonforgekit.com/og/json-validator.png",
    ogImageAlt: "JSON Validator. No upload, 100% in-browser.",
    relatedUrls: ["/", "/json-pretty-print/", "/json-minifier/", "/json-parse-error-unexpected-token/", "/fix-trailing-comma-json/"]
  },
  {
    url: "/json-schema-validator/",
    file: "json-schema-validator/index.html",
    name: "JSON Schema Validator",
    primaryQuery: "json schema validator",
    title: "JSON Schema Validator - Validate JSON Online, Free",
    description: "Validate JSON payloads against JSON Schema (Draft-07 and Draft 2020-12) in your browser with exact error paths. Free, no upload.",
    summary: "Check a JSON value against a Draft-07 or Draft 2020-12 schema.",
    group: "Format & Validate",
    kind: "tool",
    ogImage: "https://jsonforgekit.com/og/json-schema-validator.png",
    ogImageAlt: "JSON Schema Validator. No upload, 100% in-browser.",
    relatedUrls: ["/json-validator/", "/json-to-zod-schema/", "/", "/json-pretty-print/"]
  },
  {
    url: "/json-minifier/",
    file: "json-minifier/index.html",
    name: "JSON Minifier",
    primaryQuery: "json minifier",
    title: "JSON Minifier Online - Compress & Strip Whitespace Free",
    description: "Minify and compress JSON strings in your browser while showing exact byte and percentage savings. 100% private, no upload.",
    summary: "Strip insignificant whitespace and show the exact byte change.",
    group: "Format & Validate",
    kind: "tool",
    preset: "minify",
    ogImage: "https://jsonforgekit.com/og/json-minifier.png",
    ogImageAlt: "JSON Minifier. No upload, 100% in-browser.",
    relatedUrls: ["/", "/json-pretty-print/", "/json-validator/", "/json-escape-unescape/"]
  },
  {
    url: "/json-pretty-print/",
    file: "json-pretty-print/index.html",
    name: "JSON Pretty Print",
    primaryQuery: "json pretty print",
    title: "JSON Pretty Print Online - Beautify & Indent JSON Free",
    description: "Pretty print minified or messy JSON with 2-space, 4-space, or tab indentation in your browser. Fast, private, no upload.",
    summary: "Indent minified JSON with two spaces, four spaces, or a tab.",
    group: "Format & Validate",
    kind: "tool",
    preset: "beautify",
    ogImage: "https://jsonforgekit.com/og/json-pretty-print.png",
    ogImageAlt: "JSON Pretty Print. No upload, 100% in-browser.",
    relatedUrls: ["/", "/json-validator/", "/sort-json-keys-alphabetically/", "/json-viewer/", "/json-minifier/"]
  },
  {
    url: "/json-viewer/",
    file: "json-viewer/index.html",
    name: "JSON Viewer",
    primaryQuery: "json viewer",
    title: "JSON Viewer Online: Tree View, Search & Fix Broken JSON",
    description: "View JSON as an expandable tree, search keys, copy paths and fix broken JSON first. Handles Python dicts, comments and trailing commas in your browser.",
    summary: "Inspect JSON as an expandable tree and copy a path.",
    group: "Format & Validate",
    kind: "tool",
    relatedUrls: ["/", "/json-pretty-print/", "/json-diff/", "/json-to-csv/"]
  },
  {
    url: "/jsonpath-tester/",
    file: "jsonpath-tester/index.html",
    name: "JSONPath Tester",
    primaryQuery: "jsonpath tester",
    title: "JSONPath Tester Online - Evaluate Expressions",
    description: "Test JSONPath expressions against your JSON and see every match live. Free, runs in your browser, and nothing is uploaded.",
    summary: "Test a JSONPath expression and list every matching value.",
    group: "Format & Validate",
    kind: "tool",
    ogImage: "https://jsonforgekit.com/og/jsonpath-tester.png",
    ogImageAlt: "JSONPath Tester. No upload, 100% in-browser.",
    relatedUrls: ["/json-viewer/", "/", "/json-validator/", "/json-pretty-print/"]
  },
  {
    url: "/sort-json-keys-alphabetically/",
    file: "sort-json-keys-alphabetically/index.html",
    name: "Sort JSON Keys",
    primaryQuery: "sort json keys alphabetically",
    title: "Sort JSON Keys Alphabetically in Your Browser",
    description: "Sort nested JSON object keys A to Z or Z to A in your browser, then copy the result. Arrays keep their order. Nothing is uploaded.",
    summary: "Sort object keys alphabetically without uploading the JSON.",
    group: "Format & Validate",
    kind: "tool",
    relatedUrls: ["/json-pretty-print/", "/", "/json-viewer/", "/json-diff/"]
  },
  {
    url: "/remove-comments-from-json/",
    file: "remove-comments-from-json/index.html",
    name: "Remove Comments from JSON",
    primaryQuery: "remove comments from json",
    title: "Remove Comments from JSON (JSONC to JSON) Online",
    description: "Remove // and /* */ comments from JSON or JSONC files like tsconfig.json and convert them to strict JSON. Comments inside strings stay. Runs in your browser.",
    summary: "Turn JSONC into strict JSON by removing comments in the browser.",
    group: "Format & Validate",
    kind: "tool",
    relatedUrls: ["/fix-trailing-comma-json/", "/json-validator/", "/json-single-quotes-to-double-quotes/", "/"]
  },
  {
    url: "/json-single-quotes-to-double-quotes/",
    file: "json-single-quotes-to-double-quotes/index.html",
    name: "Single Quotes to Double Quotes",
    primaryQuery: "python dict to json",
    title: "Python Dict to JSON: Single Quotes to Double Quotes",
    description: "Convert a Python dict or single-quoted JSON to valid JSON online. Fixes quotes, True/False/None, trailing commas and comments in one click, in your browser.",
    summary: "Rewrite single-quoted keys and strings as strict JSON.",
    group: "Format & Validate",
    kind: "tool",
    relatedUrls: ["/fix-trailing-comma-json/", "/json-validator/", "/remove-comments-from-json/", "/"]
  },
  {
    url: "/fix-trailing-comma-json/",
    file: "fix-trailing-comma-json/index.html",
    name: "Fix Trailing Commas in JSON",
    primaryQuery: "fix trailing comma json",
    title: "Fix Trailing Commas in JSON - Repair Syntax Free",
    description: "Remove trailing commas from JSON objects and arrays in your browser, then validate the repair. The text is not uploaded.",
    summary: "Repair trailing commas and check the JSON in the browser.",
    group: "Format & Validate",
    kind: "tool",
    relatedUrls: ["/json-validator/", "/json-parse-error-unexpected-token/", "/", "/json-single-quotes-to-double-quotes/"]
  },
  {
    url: "/json-to-csv/",
    file: "json-to-csv/index.html",
    name: "JSON to CSV",
    primaryQuery: "json to csv converter",
    title: "JSON to CSV Converter Online (Free, No Upload)",
    description: "Convert JSON to CSV free online. Flattens nested objects. An array of objects can become rows. Downloads an Excel-ready CSV. Runs 100% in your browser.",
    summary: "Flatten nested JSON into CSV rows and download the file.",
    group: "Convert",
    kind: "tool",
    relatedUrls: ["/", "/csv-to-json/", "/json-to-yaml/", "/json-to-html-table/", "/json-viewer/"]
  },
  {
    url: "/csv-to-json/",
    file: "csv-to-json/index.html",
    name: "CSV to JSON",
    primaryQuery: "csv to json",
    title: "CSV to JSON Converter - Free, In Your Browser",
    description: "Convert CSV to JSON with delimiter detection and header options. Runs in your browser, nothing is uploaded. Copy or download the result.",
    summary: "Turn CSV rows into JSON with delimiter, header, and nesting options.",
    group: "Convert",
    kind: "tool",
    ogImage: "https://jsonforgekit.com/og/csv-to-json.png",
    ogImageAlt: "CSV to JSON. No upload, 100% in-browser.",
    relatedUrls: ["/", "/json-validator/", "/json-to-csv/", "/json-pretty-print/"]
  },
  {
    url: "/json-to-yaml/",
    file: "json-to-yaml/index.html",
    name: "JSON to YAML",
    primaryQuery: "json to yml online",
    title: "JSON to YAML Converter - Write YML in the Browser",
    description: "Convert JSON into YAML or YML in your browser, with core-schema quoting for yes, no, on, and off. Copy or download. Nothing is uploaded.",
    summary: "Write a YAML or YML document from JSON in the browser.",
    group: "Convert",
    kind: "tool",
    relatedUrls: ["/yaml-to-json/", "/", "/json-to-csv/", "/csv-to-json/", "/json-to-xml/"]
  },
  {
    url: "/yaml-to-json/",
    file: "yaml-to-json/index.html",
    name: "YAML to JSON",
    primaryQuery: "yaml to json",
    title: "YAML to JSON Converter - Turn YML into JSON Free",
    description: "Convert YAML or YML to JSON in your browser. Expands << merge keys, handles multi-document files and keeps yes/no as strings. Nothing is uploaded.",
    summary: "Convert YAML or YML into JSON without uploading the file.",
    group: "Convert",
    kind: "tool",
    relatedUrls: ["/json-to-yaml/", "/", "/json-pretty-print/", "/json-validator/"]
  },
  {
    url: "/json-to-xml/",
    file: "json-to-xml/index.html",
    name: "JSON to XML",
    primaryQuery: "json to xml",
    title: "JSON to XML Converter - Build XML from JSON Free",
    description: "Convert JSON into indented XML in your browser, then copy or download the document. Parsing and conversion stay local. Nothing is uploaded.",
    summary: "Convert JSON into indented XML and download the document.",
    group: "Convert",
    kind: "tool",
    relatedUrls: ["/", "/json-to-html-table/", "/json-to-yaml/", "/json-to-csv/"]
  },
  {
    url: "/xml-to-json/",
    file: "xml-to-json/index.html",
    name: "XML to JSON",
    primaryQuery: "xml to json",
    title: "XML to JSON Converter - Free, No Upload",
    description: "Convert XML to JSON in your browser and see how attributes and repeated elements are mapped. Free, and nothing is uploaded.",
    summary: "Convert XML to JSON and choose how attributes and repeated elements are written.",
    group: "Convert",
    kind: "tool",
    ogImage: "https://jsonforgekit.com/og/xml-to-json.png",
    ogImageAlt: "XML to JSON. No upload, 100% in-browser.",
    relatedUrls: ["/", "/json-validator/", "/json-to-xml/", "/json-pretty-print/"]
  },
  {
    url: "/json-to-html-table/",
    file: "json-to-html-table/index.html",
    name: "JSON to HTML Table",
    primaryQuery: "json to html table",
    title: "JSON to HTML Table - Convert JSON Arrays to HTML",
    description: "Convert a JSON array of objects into an HTML table in your browser, then copy or download the markup. Nothing is uploaded.",
    summary: "Turn a JSON array of objects into HTML table markup.",
    group: "Convert",
    kind: "tool",
    relatedUrls: ["/json-to-csv/", "/", "/json-to-xml/", "/json-viewer/"]
  },
  {
    url: "/json-to-typescript/",
    file: "json-to-typescript/index.html",
    name: "JSON to TypeScript",
    primaryQuery: "json to typescript",
    title: "JSON to TypeScript - Generate Interfaces and Zod",
    description: "Generate TypeScript interfaces from one JSON value in your browser, with an optional Zod schema. The sample is not uploaded.",
    summary: "Generate TypeScript interfaces from a JSON value in the browser.",
    group: "Convert",
    kind: "tool",
    relatedUrls: ["/json-to-zod-schema/", "/", "/json-pretty-print/", "/json-viewer/"]
  },
  {
    url: "/json-to-python/",
    file: "json-to-python/index.html",
    name: "JSON to Python",
    primaryQuery: "json to python",
    title: "JSON to Python Converter - Dataclass, Pydantic & TypedDict",
    description: "Convert JSON to Python dataclasses, Pydantic v2 BaseModel, or TypedDict classes in your browser. Free, instant, and nothing is uploaded.",
    summary: "Generate a Pydantic model, dataclass, or TypedDict from one JSON value.",
    group: "Convert",
    kind: "tool",
    ogImage: "https://jsonforgekit.com/og/json-to-python.png",
    ogImageAlt: "JSON to Python. No upload, 100% in-browser.",
    relatedUrls: ["/json-to-typescript/", "/json-to-zod-schema/", "/json-validator/", "/json-pretty-print/"]
  },
  {
    url: "/json-to-go/",
    file: "json-to-go/index.html",
    name: "JSON to Go",
    primaryQuery: "json to go",
    title: "JSON to Go Struct Converter - Generate Go Types Free",
    description: "Convert JSON to Go structs with json tags, omitempty options, and nested type definitions in your browser. Free, instant, and nothing is uploaded.",
    summary: "Generate Go structs with json tags from one JSON value.",
    group: "Convert",
    kind: "tool",
    ogImage: "https://jsonforgekit.com/og/json-to-go.png",
    ogImageAlt: "JSON to Go. No upload, 100% in-browser.",
    relatedUrls: ["/json-to-typescript/", "/json-to-python/", "/json-to-csharp/", "/json-validator/"]
  },
  {
    url: "/json-to-csharp/",
    file: "json-to-csharp/index.html",
    name: "JSON to C#",
    primaryQuery: "json to c#",
    title: "JSON to C# Class Converter - Generate C# Models Free",
    description: "Convert JSON to C# classes or records with System.Text.Json or Newtonsoft attributes, nullable types, and nested models in your browser. Free, nothing uploaded.",
    summary: "Generate C# classes or records with JSON attributes from one JSON value.",
    group: "Convert",
    kind: "tool",
    ogImage: "https://jsonforgekit.com/og/json-to-csharp.png",
    ogImageAlt: "JSON to C#. No upload, 100% in-browser.",
    relatedUrls: ["/json-to-java/", "/json-to-typescript/", "/json-to-go/", "/json-validator/"]
  },
  {
    url: "/json-to-java/",
    file: "json-to-java/index.html",
    name: "JSON to Java",
    primaryQuery: "json to java",
    title: "JSON to Java Class Converter - Generate POJOs Free",
    description: "Convert JSON to Java POJOs, Lombok classes, or records with Jackson or Gson annotations and nested types in your browser. Free, instant, nothing is uploaded.",
    summary: "Generate Java POJOs, Lombok classes, or records from one JSON value.",
    group: "Convert",
    kind: "tool",
    ogImage: "https://jsonforgekit.com/og/json-to-java.png",
    ogImageAlt: "JSON to Java. No upload, 100% in-browser.",
    relatedUrls: ["/json-to-csharp/", "/json-to-typescript/", "/json-to-go/", "/json-validator/"]
  },
  {
    url: "/json-to-zod-schema/",
    file: "json-to-zod-schema/index.html",
    name: "JSON to Zod",
    primaryQuery: "json to zod schema",
    title: "JSON to Zod Schema Generator Online (with z.infer Types)",
    description: "Generate a Zod schema and z.infer TypeScript types from JSON online. Handles nested objects, arrays, optional fields and unions. Runs in your browser.",
    summary: "Infer a Zod schema from one JSON value without uploading it.",
    group: "Convert",
    kind: "tool",
    relatedUrls: ["/json-to-typescript/", "/", "/json-pretty-print/", "/json-validator/"]
  },
  {
    url: "/json-diff/",
    file: "json-diff/index.html",
    name: "JSON Diff",
    primaryQuery: "json diff online",
    title: "JSON Diff Online - Compare Two JSON Values Free",
    description: "Compare two JSON values in your browser and highlight added, removed, and changed paths. Both sides stay on this page. Nothing is uploaded.",
    summary: "Highlight added, removed, and changed paths between two JSON values.",
    group: "Compare & Inspect",
    kind: "tool",
    relatedUrls: ["/compare-two-json-files-online/", "/json-viewer/", "/", "/json-pretty-print/"]
  },
  {
    url: "/compare-two-json-files-online/",
    file: "compare-two-json-files-online/index.html",
    name: "Compare Two JSON Files",
    primaryQuery: "compare two json files",
    title: "Compare Two JSON Files Online in Your Browser",
    description: "Compare two JSON files side by side in your browser and read the structural difference. Files are read locally. Nothing is uploaded.",
    summary: "Compare two local JSON files and read the structural difference.",
    group: "Compare & Inspect",
    kind: "tool",
    relatedUrls: ["/json-diff/", "/json-viewer/", "/", "/json-pretty-print/"]
  },
  {
    url: "/json-escape-unescape/",
    file: "json-escape-unescape/index.html",
    name: "JSON Escape and Unescape",
    primaryQuery: "unescape json",
    title: "JSON Escape & Unescape Online: Escape JSON Strings",
    description: "Escape text or JSON into a quoted JSON string, or unescape a JSON string back to text. Handles quotes, backslashes, newlines and Unicode. Runs in your browser.",
    summary: "Escape plain text or unescape one quoted JSON string locally.",
    group: "Developer Utilities",
    kind: "tool",
    relatedUrls: ["/", "/json-validator/", "/json-pretty-print/", "/jwt-decoder/"]
  },
  {
    url: "/jwt-decoder/",
    file: "jwt-decoder/index.html",
    name: "JWT Decoder",
    primaryQuery: "jwt decoder",
    title: "JWT Decoder Online: Decode Token and Check Expiry",
    description: "Decode a JWT header and payload online and see if the token has expired. Shows exp, iat and nbf in local time and UTC. Runs in your browser.",
    summary: "Decode a JWT header and payload locally. The token is not uploaded.",
    group: "Developer Utilities",
    kind: "tool",
    relatedUrls: ["/", "/json-escape-unescape/", "/json-viewer/", "/json-validator/"]
  },
  {
    url: "/jsonlint-alternative/",
    file: "jsonlint-alternative/index.html",
    name: "JSONLint Alternative",
    primaryQuery: "jsonlint alternative",
    title: "JSONLint Alternative - Format JSON without Upload",
    description: "Use JSONForgeKit as a JSONLint alternative to format, view, and convert JSON in your browser. There is no upload and no account.",
    summary: "Format, view, and convert JSON in the browser instead of uploading it.",
    group: "Guides & Comparisons",
    kind: "guide",
    relatedUrls: ["/", "/json-validator/", "/jsonformatter-org-alternative/", "/json-pretty-print/"]
  },
  {
    url: "/jsonformatter-org-alternative/",
    file: "jsonformatter-org-alternative/index.html",
    name: "JSONFormatter.org Alternative",
    primaryQuery: "jsonformatter.org alternative",
    title: "JSONFormatter.org Alternative - Private JSON Formatter",
    description: "Format JSON in your browser as an alternative to JSONFormatter.org. Validation, minify, and repair stay on the page. Nothing is uploaded.",
    summary: "Format and repair JSON locally instead of sending it to another site.",
    group: "Guides & Comparisons",
    kind: "guide",
    relatedUrls: ["/", "/jsonlint-alternative/", "/json-pretty-print/", "/json-validator/"]
  },
  {
    url: "/json-parse-error-unexpected-token/",
    file: "json-parse-error-unexpected-token/index.html",
    name: "Fix JSON.parse Unexpected Token",
    primaryQuery: "json.parse unexpected token",
    title: "Fix JSON.parse Unexpected Token Errors Online",
    description: "Find the line and column behind a JSON.parse unexpected token error and repair common causes in your browser. Nothing is uploaded.",
    summary: "Locate an unexpected-token parse error and repair the JSON locally.",
    group: "Guides & Comparisons",
    kind: "guide",
    relatedUrls: ["/json-validator/", "/fix-trailing-comma-json/", "/remove-comments-from-json/", "/"]
  },
  {
    url: "/json-vs-yaml-vs-xml/",
    file: "json-vs-yaml-vs-xml/index.html",
    name: "JSON vs YAML vs XML",
    primaryQuery: "json vs yaml vs xml",
    title: "JSON vs YAML vs XML: Differences and When to Use Each",
    description: "The same data in JSON, YAML and XML, side by side, with real converter output. Compare comments, types and size, then pick the right format.",
    summary: "The same data in three formats, and when each one fits.",
    group: "Guides & Comparisons",
    kind: "guide",
    ogImage: "https://jsonforgekit.com/og/json-vs-yaml-vs-xml.png",
    ogImageAlt: "JSON vs YAML vs XML. No upload, 100% in-browser.",
    relatedUrls: ["/json-to-yaml/", "/yaml-to-json/", "/json-to-xml/", "/xml-to-json/", "/json-validator/"]
  },
  {
    url: "/what-is-json/",
    file: "what-is-json/index.html",
    name: "What Is JSON?",
    primaryQuery: "what is json",
    title: "What Is JSON? A Plain Guide With Examples",
    description: "Learn what JSON is, its six value types and syntax rules, with tested examples and the exact parser errors for common mistakes.",
    summary: "What JSON is, its rules, and the errors you get when you break them.",
    group: "Guides & Comparisons",
    kind: "guide",
    ogImage: "https://jsonforgekit.com/og/what-is-json.png",
    ogImageAlt: "What Is JSON? No upload, 100% in-browser.",
    relatedUrls: ["/json-validator/", "/", "/json-viewer/", "/json-vs-yaml-vs-xml/", "/json-parse-error-unexpected-token/"]
  },
  {
    url: "/how-jwt-works/",
    file: "how-jwt-works/index.html",
    name: "How JWT Works",
    primaryQuery: "how jwt works",
    title: "How JWT Works: Header, Payload and Signature",
    description: "See how a JSON Web Token is built, signed and verified, with a token made by hand, a tampering test and real library output.",
    summary: "Build, sign, tamper with and verify a JWT step by step.",
    group: "Guides & Comparisons",
    kind: "guide",
    ogImage: "https://jsonforgekit.com/og/how-jwt-works.png",
    ogImageAlt: "How JWT Works. No upload, 100% in-browser.",
    relatedUrls: ["/jwt-decoder/", "/what-is-json/", "/json-viewer/", "/json-validator/", "/json-escape-unescape/"]
  },
  {
    url: "/tools/",
    file: "tools/index.html",
    name: "All JSON Tools",
    primaryQuery: "json tools",
    title: "All JSON Tools, Free and In-Browser",
    description: "Browse every free JSONForgeKit tool and guide. Format, convert, compare, and decode JSON in your browser. Nothing you paste is uploaded.",
    summary: "Every JSONForgeKit tool and guide, grouped for browsing.",
    group: null,
    kind: "hub",
    ogImage: "https://jsonforgekit.com/og/tools.png",
    ogImageAlt: "All JSON Tools. No upload, 100% in-browser.",
    relatedUrls: ["/", "/json-validator/", "/json-to-csv/", "/json-escape-unescape/", "/json-viewer/"]
  },
  {
    url: "/about/",
    file: "about/index.html",
    name: "About JSONForgeKit",
    primaryQuery: "about jsonforgekit",
    title: "About JSONForgeKit - In-Browser JSON Tools",
    description: "JSONForgeKit formats, views, compares, and converts JSON in the browser. There is no account and no upload. Read what the tools do here.",
    summary: "What JSONForgeKit is and which tools run only in the browser.",
    group: null,
    kind: "info",
    relatedUrls: ["/", "/tools/", "/privacy/", "/contact/"]
  },
  {
    url: "/privacy/",
    file: "privacy/index.html",
    name: "Privacy Policy",
    primaryQuery: "jsonforgekit privacy",
    title: "JSONForgeKit Privacy Policy - Data Stays in Browser",
    description: "Read how JSONForgeKit keeps pasted JSON in your browser, how analytics consent works, and why advertising storage stays off until you choose.",
    summary: "How pasted JSON stays in the browser and how consent works.",
    group: null,
    kind: "info",
    relatedUrls: ["/", "/tools/", "/about/", "/contact/"]
  },
  {
    url: "/terms/",
    file: "terms/index.html",
    name: "Terms of Use",
    primaryQuery: "jsonforgekit terms",
    title: "JSONForgeKit Terms of Use - Free In-Browser Tools",
    description: "Terms for using JSONForgeKit: the tools are provided as is, check generated output before relying on it, and keep secrets out of any online tool.",
    summary: "The plain-language rules for using the free JSONForgeKit tools.",
    group: null,
    kind: "info",
    relatedUrls: ["/", "/tools/", "/privacy/", "/contact/"]
  },
  {
    url: "/contact/",
    file: "contact/index.html",
    name: "Contact JSONForgeKit",
    primaryQuery: "contact jsonforgekit",
    title: "Contact JSONForgeKit - Questions about the Tools",
    description: "Contact JSONForgeKit about the in-browser JSON tools. Do not send secrets or live tokens. The tools themselves never upload what you paste.",
    summary: "How to reach JSONForgeKit without sending secrets through a tool.",
    group: null,
    kind: "info",
    relatedUrls: ["/", "/tools/", "/about/", "/privacy/"]
  }
];

const GROUPS = [
  "Format & Validate",
  "Convert",
  "Compare & Inspect",
  "Developer Utilities",
  "Guides & Comparisons"
];

function byUrl(url) {
  return tools.find(function (tool) { return tool.url === url; });
}

function canonicalUrl(url) {
  if (url === "/") return SITE + "/";
  return SITE + url;
}

function assertCatalog() {
  const titles = new Set();
  const descriptions = new Set();
  const errors = [];
  tools.forEach(function (tool) {
    if (tool.title.length < 30 || tool.title.length > 60) {
      errors.push(tool.url + " title " + tool.title.length + ": " + tool.title);
    }
    if (tool.description.length < 120 || tool.description.length > 160) {
      errors.push(tool.url + " description " + tool.description.length + ": " + tool.description);
    }
    if (titles.has(tool.title)) errors.push("duplicate title " + tool.title);
    if (descriptions.has(tool.description)) errors.push("duplicate description " + tool.url);
    titles.add(tool.title);
    descriptions.add(tool.description);
    if (!tool.relatedUrls || tool.relatedUrls.length < 3 || tool.relatedUrls.length > 5) {
      errors.push(tool.url + " relatedUrls count");
    }
    tool.relatedUrls.forEach(function (href) {
      if (!byUrl(href)) errors.push(tool.url + " missing related " + href);
    });
  });
  if (errors.length) {
    throw new Error(errors.join("\n"));
  }
}

module.exports = {
  SITE: SITE,
  tools: tools,
  GROUPS: GROUPS,
  byUrl: byUrl,
  canonicalUrl: canonicalUrl,
  assertCatalog: assertCatalog
};
