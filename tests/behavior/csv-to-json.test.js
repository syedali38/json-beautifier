const test = require("node:test");
const assert = require("node:assert/strict");
const { convertCsvToJson, detectDelimiter } = require("../../csv-to-json/convert.js");

test("detects comma, semicolon, tab, and pipe", function () {
  assert.equal(detectDelimiter("name,city\nAli,Lahore\n"), ",");
  assert.equal(detectDelimiter("name;city\nAli;Lahore\n"), ";");
  assert.equal(detectDelimiter("name\tcity\nAli\tLahore\n"), "\t");
  assert.equal(detectDelimiter("name|city\nAli|Lahore\n"), "|");
  assert.equal(convertCsvToJson("name;city\nAli;Lahore\n").delimiter, ";");
  var forced = convertCsvToJson("name;city\nAli;Lahore\n", { delimiter: "," });
  assert.equal(forced.value[0]["name;city"], "Ali;Lahore");
});

test("keeps a comma inside a quoted field and unescapes quotes", function () {
  var csv = "name,note\n\"Ali\",\"He said \"\"hi\"\"\"\n\"Sara\",\"Karachi, Pakistan\"\n";
  var result = convertCsvToJson(csv, { inferTypes: false, nestDots: false });
  assert.equal(result.ok, true);
  assert.deepEqual(result.value, [
    { name: "Ali", note: "He said \"hi\"" },
    { name: "Sara", note: "Karachi, Pakistan" }
  ]);
});

test("keeps a line break inside a quoted field", function () {
  var csv = "name,bio\nAli,\"line one\nline two\"\n";
  var result = convertCsvToJson(csv, { nestDots: false });
  assert.equal(result.value[0].bio, "line one\nline two");
});

test("type inference stays off unless enabled", function () {
  var csv = "age,active,empty,code\n30,true,,007\n";
  var plain = convertCsvToJson(csv, { inferTypes: false, nestDots: false });
  assert.deepEqual(plain.value[0], { age: "30", active: "true", empty: "", code: "007" });
  var inferred = convertCsvToJson(csv, { inferTypes: true, nestDots: false });
  assert.deepEqual(inferred.value[0], { age: 30, active: true, empty: "", code: "007" });
});

test("leaves an unsafe integer as a string when inference is on", function () {
  var result = convertCsvToJson("id\n9007199254740993\n", { inferTypes: true, nestDots: false });
  assert.equal(result.value[0].id, "9007199254740993");
});

test("nests dotted headers and can keep them as one key", function () {
  var csv = "name,address.city,plan.seats\nAli,Karachi,3\n";
  var nested = convertCsvToJson(csv, { inferTypes: false, nestDots: true });
  assert.deepEqual(nested.value, [
    { name: "Ali", address: { city: "Karachi" }, plan: { seats: "3" } }
  ]);
  var flat = convertCsvToJson(csv, { inferTypes: false, nestDots: false });
  assert.deepEqual(flat.value, [
    { name: "Ali", "address.city": "Karachi", "plan.seats": "3" }
  ]);
});

test("strips a leading UTF-8 BOM before naming the first header", function () {
  var result = convertCsvToJson("\uFEFFname,city\nAli,Lahore\n", { nestDots: false });
  assert.deepEqual(result.value, [{ name: "Ali", city: "Lahore" }]);
});
