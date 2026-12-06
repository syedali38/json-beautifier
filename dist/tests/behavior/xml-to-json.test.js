const test = require("node:test");
const assert = require("node:assert/strict");
const { DOMParser } = require("@xmldom/xmldom");

global.DOMParser = DOMParser;
const { convertXmlToJson } = require("../../xml-to-json/convert.js");

test("maps attributes with the @ prefix and can omit the prefix", function () {
  var xml = "<user id=\"7\">Ada</user>";
  var prefixed = convertXmlToJson(xml);
  assert.deepEqual(prefixed.value, { user: { "@id": "7", "#text": "Ada" } });
  var plain = convertXmlToJson(xml, { attributePrefix: "" });
  assert.deepEqual(plain.value, { user: { id: "7", "#text": "Ada" } });
});

test("keeps a single element as a value and groups repeated siblings", function () {
  var many = convertXmlToJson("<list><item>a</item><item>b</item></list>");
  assert.deepEqual(many.value, { list: { item: ["a", "b"] } });
  var one = convertXmlToJson("<list><item>a</item></list>");
  assert.deepEqual(one.value, { list: { item: "a" } });
  var forced = convertXmlToJson("<list><item>a</item></list>", { forceArray: true });
  assert.deepEqual(forced.value, { list: { item: ["a"] } });
});

test("reads a CDATA section as text, including markup characters", function () {
  var result = convertXmlToJson("<note><![CDATA[a < b & c]]></note>");
  assert.equal(result.ok, true);
  assert.deepEqual(result.value, { note: "a < b & c" });
});

test("reports malformed XML instead of returning JSON", function () {
  var result = convertXmlToJson("<user><name>Ada</user>");
  assert.equal(result.ok, false);
  assert.equal(result.json, undefined);
  assert.match(result.error, /mismatch|not well-formed|tag/i);
});
