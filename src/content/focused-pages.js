const pages = {
  "/json-validator/": {
    h1: "JSON Validator",
    lede: "Check JSON syntax in this browser and read the line and column of the first error. Validate does not rewrite the text you pasted.",
    faqs: [
      {
        q: "Does Validate JSON upload what I paste?",
        a: "No. Validate, beautify, minify, auto-fix, copy, download, and opening a local file all run in this browser. The file is not sent to a server."
      },
      {
        q: "What does a valid result mean?",
        a: "JSON.parse accepted the text. The status line reads Valid JSON. No errors found. The input and the result panel stay as they are."
      },
      {
        q: "Why do I see a line and column?",
        a: "The page reads the line and column from the parser message when that message includes them. If the message only has a character position, the page converts that position into a line and column."
      },
      {
        q: "Why does a JavaScript object fail validation?",
        a: "JSON requires double-quoted keys and strings. It rejects trailing commas, comments, and unquoted keys. A JavaScript object literal can include those. Use Auto-Fix Errors for the common cases this page repairs, or paste the JSON form."
      },
      {
        q: "What is the size limit?",
        a: "A file chosen from disk must be 10 MB or smaller. It is read locally. Pasted text is limited by the memory of the browser tab."
      },
      {
        q: "Does validation sort keys or change numbers?",
        a: "No. Validate does not write the result panel. Beautify and Minify do re-serialize a valid value, so 1.0 becomes 1 and an integer past 9007199254740991 can change. Use Validate when you only want a yes or no."
      }
    ],
    article: `
        <section class="info-section" aria-labelledby="invalid-json-heading">
          <h2 id="invalid-json-heading">Invalid JSON rules</h2>
          <p>
            This validator accepts text that <code>JSON.parse</code> accepts. These forms fail even when they look like a JavaScript object:
          </p>
          <ul>
            <li>A trailing comma after the last object property or array item.</li>
            <li>A comment, either line or block.</li>
            <li>A single-quoted string, or an unquoted key.</li>
            <li><code>undefined</code>, <code>NaN</code>, <code>Infinity</code>, or a function.</li>
            <li>Python <code>True</code>, <code>False</code>, or <code>None</code>.</li>
          </ul>
          <p>
            Auto-Fix Errors on this page can repair trailing commas, comments, single quotes, unquoted keys, and those Python literals. The repair stays in this browser. For a page that starts on that repair, use
            <a href="/fix-trailing-comma-json/">Fix trailing commas in JSON</a>.
          </p>
          <h2 id="error-position-heading">Exact error positions</h2>
          <p>
            Validate JSON does not rewrite the input or the result panel. It only updates the status line. When the browser error names a line and column, those numbers are shown and the cursor moves to that line. When the message only names a character position, this page turns that position into a line and column.
          </p>
          <p>
            A walkthrough of the unexpected-token message is on
            <a href="/json-parse-error-unexpected-token/">Fix JSON.parse unexpected token errors</a>.
          </p>
          <h2 id="json-vs-js-heading">JSON versus a JavaScript object literal</h2>
          <table class="comparison">
            <thead>
              <tr><th>JavaScript object literal</th><th>JSON</th></tr>
            </thead>
            <tbody>
              <tr><td><code>{ name: "Ada" }</code></td><td><code>{ "name": "Ada" }</code></td></tr>
              <tr><td><code>{ "ok": true, }</code></td><td><code>{ "ok": true }</code></td></tr>
              <tr><td><code>{ "note": 'hi' }</code></td><td><code>{ "note": "hi" }</code></td></tr>
            </tbody>
          </table>
          <h2 id="validator-examples-heading">Examples</h2>
          <p>This trailing comma is invalid. Validate reports the error and leaves both panels unchanged.</p>
          <figure class="code-figure">
            <figcaption>Invalid: trailing comma</figcaption>
            <pre><code>{ "name": "Ada", }</code></pre>
          </figure>
          <p>This document is valid JSON. Validate reports that no errors were found.</p>
          <figure class="code-figure">
            <figcaption>Valid JSON</figcaption>
            <pre><code>{ "name": "Ada", "ready": true }</code></pre>
          </figure>
          <h2 id="validator-limits-heading">Limits</h2>
          <p>
            A file opened from disk must be 10 MB or smaller. The browser reads it locally. Nothing is uploaded. Pasted text is limited by the tab. Validate does not sort keys or fill the result panel. Beautify JSON and Minify JSON on this page do write a new serialization, with the same number rules as the homepage formatter.
          </p>
        </section>
        <section class="info-section" aria-labelledby="worked-heading">
          <h2 id="worked-heading">Worked example: a missing comma</h2>
          <p>This text is missing the comma after <code>true</code> on line 4:</p>
          <figure class="code-figure">
            <figcaption>Input</figcaption>
            <pre><code>{
  "name": "Ada",
  "roles": ["admin", "editor"],
  "active": true
  "score": 9.5
}</code></pre>
          </figure>
          <p>Validate JSON reports:</p>
          <figure class="code-figure">
            <figcaption>Status line</figcaption>
            <pre><code>Invalid JSON at line 5, column 3: Expected ',' or '}' after property value in JSON at position 70 (line 5 column 3)</code></pre>
          </figure>
          <p>The page selects line 5 in the input box. The comma is missing at the end of line 4, but the parser can only tell something is wrong when it reaches the next key on line 5. So the reported line is the first line that does not fit, and the real mistake is usually just before it. Add the comma, validate again, and the status changes to <strong>Valid JSON. No errors found.</strong></p>
          <p>Auto-Fix Errors cannot repair this one. It reports the same error followed by <em>Auto-fix could not repair this JSON.</em> Auto-Fix repairs trailing commas, comments, single quotes, unquoted keys and Python values. It does not guess where a missing comma or bracket belongs.</p>
        </section>
        <section class="info-section" aria-labelledby="valid-heading">
          <h2 id="valid-heading">What “valid” does and does not mean</h2>
          <ul>
            <li><strong>Any JSON value is valid.</strong> A list such as <code>[1,2,3]</code> and a plain string such as <code>"just a string"</code> both give <em>Valid JSON. No errors found.</em> A JSON document does not have to be an object.</li>
            <li><strong>Repeated keys pass.</strong> <code>{"a":1,"a":2}</code> is accepted. The standard says keys should be unique, but parsers do not reject repeats, and most keep the last value. If duplicates would be a bug in your data, check for them in code.</li>
            <li><strong>Valid is not correct.</strong> Syntax checking does not tell you whether a field has the right type or exists. For that, use the <a href="/json-schema-validator/">JSON Schema Validator</a>.</li>
          </ul>
        </section>
        <section class="info-section" aria-labelledby="validate-code-heading">
          <h2 id="validate-code-heading">Validate JSON in code</h2>
          <figure class="code-figure">
            <figcaption>JavaScript</figcaption>
            <pre><code>function isValidJson(text) {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}</code></pre>
          </figure>
          <figure class="code-figure">
            <figcaption>Python</figcaption>
            <pre><code>import json

def is_valid_json(text):
    try:
        json.loads(text)
        return True
    except json.JSONDecodeError:
        return False</code></pre>
          </figure>
          <figure class="code-figure">
            <figcaption>Command line with jq</figcaption>
            <pre><code>jq empty input.json &amp;&amp; echo valid</code></pre>
          </figure>
          <p>In Python, <code>json.JSONDecodeError</code> has <code>lineno</code> and <code>colno</code> attributes if you want to show the position. In JavaScript the message carries the position in Chrome and Node.js, and its wording changes between engines. See <a href="/json-parse-error-unexpected-token/">the error guide</a> for a table of messages.</p>
        </section>
        <p><em>Last updated 24 December 2026. Written by Syed Fahad Ali. The status lines on this page are the real output of this tool.</em></p>`
  },
  "/json-minifier/": {
    h1: "JSON Minifier",
    lede: "Compress JSON by stripping insignificant whitespace, then read the exact byte and percentage change. The work stays in this browser.",
    faqs: [
      {
        q: "What does minifying remove?",
        a: "Spaces, tabs, and line breaks that sit outside strings. The result is JSON.stringify of the parsed value, with no extra whitespace."
      },
      {
        q: "What does minifying keep?",
        a: "Text inside strings, the order of array items, and the last value of a repeated key. true, false, and null stay. Comments and trailing commas are not valid JSON, so minify does not keep them."
      },
      {
        q: "How is the byte saving calculated?",
        a: "The page counts UTF-8 bytes of the input and of the result panel, then shows the difference and that difference as a percentage of the input size. The percentage uses the absolute difference."
      },
      {
        q: "When should I not minify?",
        a: "Leave the JSON indented when a person still needs to read it, when a diff should show structure, or when a consumer rejects numbers that change after JSON.parse. Integers larger than 9007199254740991 are not safe."
      },
      {
        q: "Does minify upload the JSON?",
        a: "No. Parsing, minifying, copying, downloading, and opening a local file run in this browser."
      },
      {
        q: "Why is the result sometimes larger?",
        a: "JSON.stringify can expand a value the parser normalized, and an already compact document can stay the same size. The savings line reports larger, smaller, or unchanged from the measured bytes."
      },
      {
        q: "Is minified JSON faster to parse?",
        a: "Only slightly, because there is less text to read. The main saving is size in storage or on the wire, and on a compressed connection that saving is small."
      },
      {
        q: "Can I turn minified JSON back into readable text?",
        a: "Yes. Paste it into the pretty print page. The structure and values are the same, so only the layout comes back."
      }
    ],
    article: `
        <section class="info-section" aria-labelledby="minify-strips-heading">
          <h2 id="minify-strips-heading">What minification strips</h2>
          <p>
            Minify JSON parses the text, then writes <code>JSON.stringify</code> of that value with no extra space. Spaces, tabs, and line breaks outside strings are removed. A space inside a string stays. Minify does not repair comments or trailing commas. Those documents fail <code>JSON.parse</code>. Use Auto-Fix Errors first, or open
            <a href="/remove-comments-from-json/">Remove comments from JSON</a>
            when the source is JSONC.
          </p>
          <h2 id="minify-keeps-heading">What minification preserves</h2>
          <ul>
            <li>Characters inside strings, including spaces.</li>
            <li>The order of array items.</li>
            <li>The last value when the same key appears twice.</li>
            <li><code>true</code>, <code>false</code>, and <code>null</code>.</li>
          </ul>
          <p>
            It does not preserve insignificant whitespace. <code>1.0</code> is written as <code>1</code> because <code>JSON.parse</code> already turned it into a number. An integer above <code>9007199254740991</code> can change.
          </p>
          <h2 id="byte-savings-heading">Live byte-size reduction</h2>
          <p>
            The note under the editor measures UTF-8 bytes of the input and of the result panel. The percentage is the absolute difference divided by the input size. Before you minify, the note only reports the input size. After Minify JSON, it says whether the result is smaller, larger, or unchanged.
          </p>
          <h2 id="when-not-heading">When not to minify</h2>
          <ul>
            <li>Someone still needs to read the structure.</li>
            <li>A review diff should show objects and arrays, not one long line.</li>
            <li>A consumer rejects values that change when they pass through <code>JSON.parse</code>.</li>
          </ul>
          <p>
            To indent the result again, use
            <a href="/json-pretty-print/">JSON pretty print</a>.
          </p>
          <h2 id="minifier-examples-heading">Example</h2>
          <figure class="code-figure">
            <figcaption>Before</figcaption>
            <pre><code>{
  "name": "Ada",
  "ready": true
}</code></pre>
          </figure>
          <figure class="code-figure">
            <figcaption>After minify</figcaption>
            <pre><code>{"name":"Ada","ready":true}</code></pre>
          </figure>
        </section>
        <section class="info-section" aria-labelledby="worked-heading">
          <h2 id="worked-heading">Worked example with the real byte count</h2>
          <p>Paste this indented JSON:</p>
          <figure class="code-figure">
            <figcaption>Input</figcaption>
            <pre><code>{
  "user": {
    "id": 42,
    "name": "Ada Lovelace",
    "emails": [
      "ada@example.com",
      "ada@work.example"
    ],
    "active": true,
    "manager": null
  },
  "tags": [
    "math",
    "code"
  ]
}</code></pre>
          </figure>
          <p>Minify JSON writes one line with 7 keys and a depth of 3:</p>
          <figure class="code-figure">
            <figcaption>Result</figcaption>
            <pre><code>{"user":{"id":42,"name":"Ada Lovelace","emails":["ada@example.com","ada@work.example"],"active":true,"manager":null},"tags":["math","code"]}</code></pre>
          </figure>
          <p>The note under the editor reads: <strong>Input 214 bytes. Result 140 bytes. The result is smaller by 74 bytes (34.6%).</strong> Almost all of the saving is indentation and line breaks. The spaces inside <code>"Ada Lovelace"</code> are kept.</p>
          <h2 id="gzip-heading">Does minifying still help if the server compresses?</h2>
          <p>Much less than the first number suggests. I ran a small test on a generated array of 200 user records, each with an id, name, email, flag, score and three tags. Indented with two spaces it was 35,038 bytes, and minified it was 21,437 bytes, 38.8% smaller. After gzip at level 9 the two files were 2,868 and 2,695 bytes, only 6.0% apart.</p>
          <p>Repeated whitespace compresses very well, so on a server that already sends gzip or Brotli the gain from minifying is small. Minifying matters most for data that is not compressed in transit, such as a value stored in a cookie, a URL parameter, a database column or a log line. This is one test with one kind of data. Measure your own payloads before you decide.</p>
        </section>
        <section class="info-section" aria-labelledby="code-heading">
          <h2 id="code-heading">Minify JSON in code</h2>
          <p>To minify inside a build step or a script, use your language's own serializer:</p>
          <figure class="code-figure">
            <figcaption>JavaScript</figcaption>
            <pre><code>const compact = JSON.stringify(JSON.parse(text));</code></pre>
          </figure>
          <figure class="code-figure">
            <figcaption>Python</figcaption>
            <pre><code>import json
compact = json.dumps(json.loads(text), separators=(",", ":"))</code></pre>
          </figure>
          <figure class="code-figure">
            <figcaption>Command line with jq</figcaption>
            <pre><code>jq -c . input.json &gt; output.json</code></pre>
          </figure>
          <p>Python needs the <code>separators</code> argument. Without it, <code>json.dumps</code> writes a space after every comma and colon.</p>
        </section>
        <p><em>Last updated 24 December 2026. Written by Syed Fahad Ali. The example output and byte counts come from this tool. The compression numbers come from one test I ran with Python and gzip level 9.</em></p>`
  },
  "/json-pretty-print/": {
    h1: "JSON Pretty Print",
    lede: "Indent minified or messy JSON with two spaces, four spaces, or a tab. Formatting runs in this browser and does not upload the text.",
    faqs: [
      {
        q: "Which indentation should I use?",
        a: "Two spaces is the default. Four spaces and a tab are in the same control. Choose Beautify JSON after you change it. Ctrl+Enter or Cmd+Enter runs beautify on this page."
      },
      {
        q: "Does pretty print sort keys?",
        a: "No. Key order stays as JSON.parse kept it. To sort object keys, use the alphabetical sort tool. Arrays stay in their original order there too."
      },
      {
        q: "How large a file can I open?",
        a: "A file from disk must be 10 MB or smaller and is read in this browser. A very large paste can slow the tab because parsing and formatting run on the page."
      },
      {
        q: "Does pretty print upload JSON?",
        a: "No. Beautify, minify, validate, copy, download, and opening a local file stay in this browser."
      },
      {
        q: "Why did a number change?",
        a: "Beautify re-serializes the parsed value. 1.0 becomes 1, and an integer above 9007199254740991 can round. The input panel still holds the text you pasted."
      },
      {
        q: "Can I pretty print JSON that has comments?",
        a: "Not until it is valid JSON. Comments, trailing commas, and single quotes fail JSON.parse. Auto-Fix Errors on this page repairs those common cases, then you can beautify the repaired copy."
      },
      {
        q: "Why did my big number change?",
        a: "JavaScript stores numbers as 64-bit floats, so integers above 9007199254740991 can round. Keep ids that large as strings."
      },
      {
        q: "Why are empty lists and objects not expanded?",
        a: "An empty list or object has nothing to indent, so it is written as [] or {} on one line."
      }
    ],
    article: `
        <section class="info-section" aria-labelledby="indent-heading">
          <h2 id="indent-heading">Indentation styles</h2>
          <p>
            The indentation control offers two spaces, four spaces, or a tab. Two spaces is selected when the page opens. Pretty print writes that indent with <code>JSON.stringify</code>. Changing the control does not reformat the result until you choose Beautify JSON, or press Ctrl+Enter or Cmd+Enter.
          </p>
          <h2 id="sort-keys-heading">Key sorting</h2>
          <p>
            This page does not reorder keys. Object key order is the order <code>JSON.parse</code> kept. To sort keys A to Z or Z to A, open
            <a href="/sort-json-keys-alphabetically/">Sort JSON keys alphabetically</a>.
            Arrays keep their order on that page.
          </p>
          <h2 id="large-files-heading">Large files</h2>
          <p>
            A file opened from disk must be 10 MB or smaller. The browser reads it locally. Nothing is uploaded. Very large pasted text can make the tab slow because the whole value is parsed and then serialized on the page. The input stays as you pasted it. The result panel is read-only.
          </p>
          <h2 id="pretty-examples-heading">Example</h2>
          <p>A minified object and the same value with two-space indentation:</p>
          <figure class="code-figure">
            <figcaption>Minified</figcaption>
            <pre><code>{"name":"Ada","address":{"city":"Lahore"}}</code></pre>
          </figure>
          <figure class="code-figure">
            <figcaption>Pretty printed, 2 spaces</figcaption>
            <pre><code>{
  "name": "Ada",
  "address": {
    "city": "Lahore"
  }
}</code></pre>
          </figure>
          <p>
            If the document is invalid, Beautify clears the result and names the line and column. Check it with the
            <a href="/json-validator/">JSON validator</a>
            when you want a status line and no rewritten output.
          </p>
        </section>
        <section class="info-section" aria-labelledby="worked-heading">
          <h2 id="worked-heading">Worked example: what changes and what stays</h2>
          <p>Paste this one-line value. It has an empty list, an empty object, a number written as <code>1.0</code>, a very large integer, an accented letter and an escaped character:</p>
          <figure class="code-figure">
            <figcaption>Input</figcaption>
            <pre><code>{"id":7,"name":"Zoë","tags":[],"meta":{},"price":1.0,"nested":{"list":[1,[2,3],{"k":"v"}]},"big":9007199254740993,"emoji":"\u00e9"}</code></pre>
          </figure>
          <p>Beautify JSON with 2 spaces writes:</p>
          <figure class="code-figure">
            <figcaption>Result</figcaption>
            <pre><code>{
  "id": 7,
  "name": "Zoë",
  "tags": [],
  "meta": {},
  "price": 1,
  "nested": {
    "list": [
      1,
      [
        2,
        3
      ],
      {
        "k": "v"
      }
    ]
  },
  "big": 9007199254740992,
  "emoji": "é"
}</code></pre>
          </figure>
          <ul>
            <li><code>[]</code> and <code>{}</code> stay on one line when they are empty.</li>
            <li><code>1.0</code> became <code>1</code>, and <code>9007199254740993</code> became <code>9007199254740992</code>. JavaScript cannot store integers that large exactly. If a number is an id, keep it as a string in your JSON.</li>
            <li><code>\u00e9</code> was written as the letter é. Both mean the same in JSON, so the data is unchanged.</li>
            <li>Key order stayed as written, and the order of the list items is the same.</li>
          </ul>
          <p>With Indentation set to 4 Spaces, the same value starts like this:</p>
          <figure class="code-figure">
            <figcaption>4 spaces</figcaption>
            <pre><code>{
    "id": 7,
    "name": "Zoë",
    "tags": [],
    "meta": {},
    ...</code></pre>
          </figure>
          <p>With Tab, each level is one tab character. That is why a tab-indented file looks narrower or wider depending on your editor settings.</p>
        </section>
        <section class="info-section" aria-labelledby="code-heading">
          <h2 id="code-heading">Pretty print JSON in code</h2>
          <figure class="code-figure">
            <figcaption>JavaScript</figcaption>
            <pre><code>console.log(JSON.stringify(JSON.parse(text), null, 2));</code></pre>
          </figure>
          <figure class="code-figure">
            <figcaption>Python</figcaption>
            <pre><code>import json
print(json.dumps(json.loads(text), indent=2, ensure_ascii=False))</code></pre>
          </figure>
          <figure class="code-figure">
            <figcaption>Command line with jq</figcaption>
            <pre><code>jq . input.json</code></pre>
          </figure>
          <p>In Python, <code>ensure_ascii=False</code> keeps letters such as é as they are. Without it, Python writes <code>\u00e9</code>. Both are valid JSON, but the second is harder to read.</p>
        </section>
        <section class="info-section" aria-labelledby="tips-heading">
          <h2 id="tips-heading">Tips</h2>
          <ul>
            <li>Press Ctrl+Enter (Cmd+Enter on a Mac) inside the input box to run Beautify.</li>
            <li>Pick the indentation your team's style guide uses. Many JavaScript projects use two spaces, and many Python and Java projects use four.</li>
            <li>If the text is not valid JSON, Beautify clears the result and names the line and column. Use Auto-Fix Errors for comments, single quotes, trailing commas and Python values.</li>
            <li>To view nested data as a tree instead of text, use the <a href="/json-viewer/">JSON Viewer</a>.</li>
          </ul>
        </section>
        <p><em>Last updated 24 December 2026. Written by Syed Fahad Ali. The example output comes from this tool.</em></p>`
  }
};

module.exports = { pages: pages };
