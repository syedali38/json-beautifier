const test = require("node:test");
const assert = require("node:assert/strict");
const repair = require("../../json-repair.js");
const { planFixView, isAcceptedJsonFile } = require("../../json-viewer/fix-view.js");

const pythonDict = "{'name': 'Ali', 'active': True, 'score': None, 'tags': ['dev', 'json'],}";
const jsonc = "{\"a\": 1, // note\n \"b\": [1, 2,],}";

test("Fix & View repairs a Python dict and reports the tree update", function () {
  const plan = planFixView(pythonDict, repair);
  assert.equal(plan.ok, true);
  assert.equal(plan.alreadyValid, false);
  assert.equal(plan.status, "Fixed 1 trailing comma, 7 single-quoted strings, and 2 Python literals. JSON tree updated.");
  assert.deepEqual(plan.value, { name: "Ali", active: true, score: null, tags: ["dev", "json"] });
  assert.equal(plan.text, JSON.stringify(plan.value, null, 2));
});

test("Fix & View strips a JSONC comment and trailing comma", function () {
  const plan = planFixView(jsonc, repair);
  assert.equal(plan.ok, true);
  assert.equal(plan.status, "Fixed 2 trailing commas and 1 comment. JSON tree updated.");
  assert.deepEqual(plan.value, { a: 1, b: [1, 2] });
});

test("Fix & View leaves valid JSON to the normal viewer path", function () {
  const raw = "{\n  \"name\": \"Ada\"\n}";
  const plan = planFixView(raw, repair);
  assert.equal(plan.ok, true);
  assert.equal(plan.alreadyValid, true);
  assert.equal(plan.status, "JSON tree updated.");
  assert.equal(plan.text, undefined);
});

test("Fix & View reports an unrepaired document and does not return replacement text", function () {
  const plan = planFixView("{", repair);
  assert.equal(plan.ok, false);
  assert.equal(plan.text, undefined);
  assert.equal(plan.value, undefined);
  assert.match(plan.status, /^Invalid JSON: /);
  assert.match(plan.status, /Auto-fix could not repair this JSON\.$/);
});

test("Fix & View keeps a repair note when a partial fix still does not parse", function () {
  const plan = planFixView("{'name': ", repair);
  assert.equal(plan.ok, false);
  assert.match(plan.status, /^Invalid JSON: /);
  assert.match(plan.status, /Auto-fix tried: Fixed 1 single-quoted string\.$/);
});

test("file open accepts .json and .jsonc by extension or JSON mime type", function () {
  assert.equal(isAcceptedJsonFile({ name: "data.json", type: "" }), true);
  assert.equal(isAcceptedJsonFile({ name: "config.JSONC", type: "" }), true);
  assert.equal(isAcceptedJsonFile({ name: "notes.txt", type: "application/json" }), true);
  assert.equal(isAcceptedJsonFile({ name: "notes.txt", type: "text/json" }), true);
  assert.equal(isAcceptedJsonFile({ name: "notes.txt", type: "text/plain" }), false);
  assert.equal(isAcceptedJsonFile({ name: "data.json.bak", type: "" }), false);
});
