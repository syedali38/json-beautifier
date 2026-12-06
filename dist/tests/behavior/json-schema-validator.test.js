const test = require("node:test");
const assert = require("node:assert/strict");
const { validateJsonSchema, validateDocument } = require("../../json-schema-validator/schema.js");

const userSchema = {
  type: "object",
  required: ["user"],
  properties: {
    user: {
      type: "object",
      required: ["email", "age"],
      properties: {
        email: { type: "string", format: "email" },
        age: { type: "integer", minimum: 0, maximum: 120 }
      },
      additionalProperties: false
    }
  }
};

test("accepts a payload that satisfies the schema", function () {
  ["draft-07", "2020-12"].forEach(function (draft) {
    var result = validateJsonSchema({ user: { email: "ada@example.com", age: 36 } }, userSchema, draft);
    assert.equal(result.ok, true, draft);
    assert.equal(result.valid, true, draft);
    assert.deepEqual(result.errors, []);
  });
});

test("reports a missing required property at its instance path", function () {
  var result = validateJsonSchema({ user: { age: 36 } }, userSchema, "draft-07");
  assert.equal(result.ok, true);
  assert.equal(result.valid, false);
  var missing = result.errors.find(function (error) { return error.keyword === "required"; });
  assert.equal(missing.instancePath, "/user");
  assert.match(missing.message, /email/);
});

test("reports a type mismatch with the value path", function () {
  var result = validateJsonSchema({ user: { email: "ada@example.com", age: "thirty" } }, userSchema, "2020-12");
  var mismatch = result.errors.find(function (error) { return error.keyword === "type"; });
  assert.ok(mismatch);
  assert.equal(mismatch.instancePath, "/user/age");
  assert.match(mismatch.message, /integer/);
  assert.match(mismatch.message, /string/);
});

test("reports enum and range violations together", function () {
  var schema = {
    type: "object",
    properties: {
      role: { type: "string", enum: ["admin", "member"] },
      age: { type: "integer", minimum: 18 },
      code: { type: "string", pattern: "^[A-Z]{3}$" }
    },
    required: ["role", "age", "code"]
  };
  var result = validateJsonSchema({ role: "guest", age: 10, code: "ab" }, schema, "draft-07");
  assert.equal(result.valid, false);
  var keywords = result.errors.map(function (error) { return error.keyword; });
  assert.ok(keywords.indexOf("enum") !== -1);
  assert.ok(keywords.indexOf("minimum") !== -1);
  assert.ok(keywords.indexOf("pattern") !== -1);
  assert.equal(result.errors.find(function (error) { return error.keyword === "enum"; }).instancePath, "/role");
  assert.equal(result.errors.find(function (error) { return error.keyword === "minimum"; }).instancePath, "/age");
  assert.equal(result.errors.find(function (error) { return error.keyword === "pattern"; }).instancePath, "/code");
});

test("reports invalid JSON data and invalid schema text", function () {
  var badData = validateDocument("{", "{}", "draft-07");
  assert.equal(badData.ok, false);
  assert.match(badData.error, /JSON data/);
  assert.match(badData.error, /not valid JSON/);
  var badSchema = validateDocument("{}", "{", "2020-12");
  assert.equal(badSchema.ok, false);
  assert.match(badSchema.error, /JSON schema/);
  assert.match(badSchema.error, /not valid JSON/);
  var badType = validateJsonSchema({}, { type: "date" }, "draft-07");
  assert.equal(badType.ok, false);
  assert.match(badType.error, /schema is not valid/i);
});

test("checks known formats in Draft-07 and does not enforce format in Draft 2020-12", function () {
  var schema = { type: "string", format: "email" };
  var draft07 = validateJsonSchema("not-an-email", schema, "draft-07");
  assert.equal(draft07.valid, false);
  assert.equal(draft07.errors[0].keyword, "format");
  var current = validateJsonSchema("not-an-email", schema, "2020-12");
  assert.equal(current.valid, true);
  assert.deepEqual(current.errors, []);
});
