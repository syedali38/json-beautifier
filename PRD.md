# Product Requirements Document (PRD): JSONForgeKit.com — SEO & Product Overhaul

## 1. Project Overview & Objective
- **Domain:** `https://jsonforgekit.com`
- **Core Value Proposition:** 100% client-side, zero-upload, ultra-fast developer data toolkit (JSON, YAML, CSV, XML, TypeScript, Diff, JWT).
- **Primary Goal:** Transform JSONForgeKit from a basic 8-page utility site into an authoritative, high-retention developer hub capable of ranking on Google Page 1 for mid-tail and long-tail developer queries, while maximizing dwell time, reducing bounce rate, and preparing clean, CLS-safe ad slots for Google AdSense.
- **Technical Constraint:** Maintain 100% client-side execution (no backend payload uploads), zero render-blocking scripts, Core Web Vitals > 95 (LCP < 1.2s, CLS = 0.00), and GDPR/Consent Mode v2 compliance.

---

## 2. Phase 1: Core Product UX & Killer Features (Retention & Ranking Signals)

### 2.1 Upgrade Homepage (`/`) — JSON Formatter, Validator & Auto-Fixer
- **Line & Column Error Reporting:** Upgrade the JSON parser error handler to calculate and display exact `Line X, Column Y` when invalid JSON is pasted, and highlight/focus that line in the editor.
- **Killer Feature — "Auto-Fix JSON" Button:** Add a dedicated `"Auto-Fix Errors"` button next to Beautify/Minify that safely repairs common developer mistakes client-side:
  1. Removes trailing commas in objects and arrays.
  2. Converts single-quoted keys/strings to valid double quotes.
  3. Strips `//` single-line and `/* */` multi-line comments.
  4. Quotes unquoted object keys.
  5. Displays a clear changelog toast (e.g., *"Fixed 2 trailing commas and 1 single-quoted key"*).
- **Indentation Selector:** Allow users to choose `2 Spaces`, `4 Spaces`, or `Tab` indentation.
- **File Upload & Download:** Support drag-and-drop `.json` file upload (up to 10MB) and one-click `"Download .json"` button alongside `"Copy"`.
- **Live Stats Bar:** Show real-time `Size (Bytes/KB)`, `Lines`, `Keys Count`, and `Depth` below the output panel.

### 2.2 Global Navigation & Internal Linking Architecture
- **Header Navigation:** Update global header to group tools cleanly so NO tool is orphaned:
  - Direct Links: `Formatter`, `Viewer`, `Diff / Compare`, `JSON ↔ YAML`, `JSON → CSV`
  - Dropdown ("More Tools"): `JSON → TypeScript`, `JSON → XML`, `JSON → HTML Table`, `Escape / Unescape`, `JWT Decoder`
- **Footer Navigation (SEO Silo Structure):** Organize footer into 4 crawlable columns:
  1. **Format & Inspect:** JSON Formatter, JSON Viewer, JSON Diff, JSON Schema Validator
  2. **Converters:** JSON to CSV, JSON to YAML, YAML to JSON, JSON to XML, JSON to HTML Table, JSON to TypeScript
  3. **Developer Utilities:** JSON Escape/Unescape, JWT Decoder, Base64 Encoder/Decoder
  4. **Comparisons & Guides:** JSONLint Alternative, JSONFormatter.org Alternative, Fix Trailing Comma in JSON, About, Privacy, Contact
- **"Next Step / Workflow" Contextual Bar:** Below every tool's output box, add 1-click transfer buttons (e.g., *"Open this JSON in Tree Viewer →"*, *"Convert to YAML →"*, *"Flatten to CSV →"*) passing data via `sessionStorage` so users explore multiple tools per session.

---

## 3. Phase 2: High-Volume New Tool Pages (Expand Keyword Footprint)

Create dedicated, static-rendered (SSG/HTML) SEO-optimized pages for the following high-intent tools, matching the exact design system and privacy-first architecture:

1. **`/json-diff/` — JSON Diff & Compare Online**
   - Side-by-side two-pane input (`Original JSON` vs `Modified JSON`).
   - Semantic comparison (ignores key order differences if toggled, highlights added/removed/modified keys in green/red/yellow).
   - Target Keywords: `json diff online`, `compare two json files`, `json compare tool`.
2. **`/json-to-typescript/` — JSON to TypeScript Interface & Zod Generator**
   - Converts pasted JSON into clean TypeScript `interface` / `type` definitions and optional `Zod` schema.
   - Target Keywords: `json to typescript`, `json to ts interface`, `json to zod schema`.
3. **`/jwt-decoder/` — JWT Token Decoder (100% Client-Side)**
   - Decodes Header, Payload, and checks expiration (`exp` timestamp converted to human-readable local/UTC time). Emphasize "Tokens never leave your browser."
   - Target Keywords: `jwt decoder online`, `decode jwt token client side`.

---

## 4. Phase 3: Programmatic Long-Tail & Alternative Landing Pages

Create targeted, high-converting SEO landing pages that embed the working interactive tool at the top (above the fold) followed by problem-solving documentation:

1. **`/fix-trailing-comma-json/`**
   - Title: `Fix Trailing Comma in JSON Online – Auto-Repair Invalid JSON`
   - Embedded tool pre-configured with the `"Auto-Fix Errors"` engine + clear examples of JavaScript vs strict RFC 8259 JSON rules.
2. **`/json-parse-error-unexpected-token/`**
   - Title: `Fix "JSON.parse: unexpected character / token" Error Online`
   - Embedded validator with line-number error detector + troubleshooting guide for common API/BOM/HTML-response causes.
3. **`/jsonformatter-org-alternative/`**
   - Title: `JSONFormatter.org Alternative – Faster, Cleaner, 100% Client-Side`
   - Honest feature comparison table emphasizing zero server uploads, no clutter, and instant execution.

---

## 5. Phase 4: Technical SEO, Schema Markup & On-Page Optimization

### 5.1 Meta Tags & Semantic HTML (Apply to ALL Pages)
- Ensure every page has a unique `<title>` (50–60 chars) with primary keyword first.
- Ensure unique `<meta name="description">` (145–155 chars) with action verb + USP (`No upload, 100% in-browser`).
- Enforce single `<h1>` per page matching search intent, followed by logical `<h2>` and `<h3>` hierarchy.
- Add self-referencing `<link rel="canonical" href="https://jsonforgekit.com/..." />` with consistent trailing slash rules.

### 5.2 Structured Data (JSON-LD)
Inject valid JSON-LD schemas into `<head>` on every tool page:
1. **`SoftwareApplication`**:
   - `name`, `applicationCategory: "DeveloperApplication"`, `operatingSystem: "Any"`, `offers: { "@type": "Offer", "price": "0", "priceCurrency": "USD" }`.
2. **`FAQPage`**:
   - Map the on-page FAQ section directly to `FAQPage` schema (4–6 high-intent questions per page).
3. **`BreadcrumbList`**:
   - `Home > Tools > [Tool Name]`.

### 5.3 Sitemap, Robots & Crawl Optimization
- Auto-generate `sitemap.xml` containing all canonical URLs with accurate `<lastmod>` dates and `priority` (`1.0` for homepage, `0.9` for core tools, `0.8` for converters/alternatives, `0.5` for legal/about).
- Verify `robots.txt` allows all crawlers (`User-agent: *`, `Allow: /`) and points to `https://jsonforgekit.com/sitemap.xml`.
- Generate custom dynamic or static Open Graph (`og:image`, 1200x630px) social preview cards for each tool so shares on Reddit, X, LinkedIn, and Discord look authoritative.

---

## 6. Phase 5: AdSense & Core Web Vitals Readiness
- **Zero-CLS Ad Slots:** Add clean, commented/hidden placeholder containers (`min-height: 90px` desktop leaderboard below tool output, `min-height: 250px` sidebar/below-content rectangle) that remain `display: none` until AdSense is activated, preventing layout shift when enabled later.
- **Performance Guardrails:**
  - Zero external heavy UI frameworks.
  - Lazy-load non-critical below-the-fold scripts.
  - Ensure all interactive buttons have accessible `aria-label` attributes and keyboard shortcuts (`Ctrl/Cmd + Enter` to Format).

---

## 7. Execution Order for Cursor
1. **Step 1:** Audit current directory structure, routing, shared layout/header/footer components, and `sitemap.xml`.
2. **Step 2:** Implement Phase 1 upgrades on Homepage (`/`) including Line/Column error detection, `Auto-Fix JSON` engine, indentation selector, and `sessionStorage` cross-tool data transfer.
3. **Step 3:** Update global Header and Footer navigation to expose all existing and new tools cleanly.
4. **Step 4:** Build Phase 2 new tools (`/json-diff/`, `/json-to-typescript/`, `/jwt-decoder/`).
5. **Step 5:** Build Phase 3 SEO landing pages (`/fix-trailing-comma-json/`, `/json-parse-error-unexpected-token/`, `/jsonformatter-org-alternative/`).
6. **Step 6:** Add JSON-LD schemas (`SoftwareApplication`, `FAQPage`, `BreadcrumbList`), update `sitemap.xml`, and verify zero console/build errors.