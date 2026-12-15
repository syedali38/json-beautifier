"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { convertJsonToCSharp, pascal } = require("../../json-to-csharp/csharp.js");

const sample = {
  id: 7,
  user_url: "https://example.com/ada",
  createdAt: "2026-12-06T09:00:00Z",
  profile: { displayName: "Ada", age: null },
  scores: [10, 9.5],
  items: [{ sku: "A1", qty: 2 }, { sku: "B2" }],
  mixed: [1, "a"],
  big: 9007199254740991
};

test("pascal case turns JSON keys into C# names", () => {
  assert.equal(pascal("user_url"), "UserUrl");
  assert.equal(pascal("apiKey"), "ApiKey");
  assert.equal(pascal("HTTPStatus"), "HttpStatus");
  assert.equal(pascal("2fa"), "Field2fa");
});

test("default output uses System.Text.Json attributes and nullable types", () => {
  const out = convertJsonToCSharp(sample, {});
  assert.match(out, /using System\.Text\.Json\.Serialization;/);
  assert.match(out, /using System\.Collections\.Generic;/);
  assert.match(out, /using System;/);
  assert.match(out, /public class Root\n\{/);
  assert.match(out, /\[JsonPropertyName\("user_url"\)\]\n    public string UserUrl \{ get; set; \} = string\.Empty;/);
  assert.match(out, /public int Id \{ get; set; \}/);
  assert.match(out, /public long Big \{ get; set; \}/);
  assert.match(out, /public DateTime CreatedAt \{ get; set; \}/);
  assert.match(out, /public List<double> Scores/);
  assert.match(out, /public List<Item> Items \{ get; set; \} = new\(\);/);
  assert.match(out, /public List<object> Mixed/);
  assert.match(out, /public object\? Age \{ get; set; \}/);
  assert.match(out, /public int\? Qty \{ get; set; \}/);
  assert.match(out, /public class Profile/);
});

test("records, Newtonsoft attributes, and arrays", () => {
  const out = convertJsonToCSharp(sample, { style: "record", attributes: "newtonsoft", collection: "array", nullable: false });
  assert.match(out, /using Newtonsoft\.Json;/);
  assert.doesNotMatch(out, /System\.Text\.Json/);
  assert.match(out, /public record Root/);
  assert.match(out, /\[JsonProperty\("id"\)\]\n    public int Id \{ get; init; \}/);
  assert.match(out, /public Item\[\] Items \{ get; init; \}/);
  assert.match(out, /public object Age \{ get; init; \}/);
  assert.doesNotMatch(out, /string\.Empty/);
});

test("no attributes option leaves plain properties", () => {
  const out = convertJsonToCSharp({ a: 1 }, { attributes: "none" });
  assert.doesNotMatch(out, /\[Json/);
  assert.doesNotMatch(out, /using/);
  assert.match(out, /public int A \{ get; set; \}/);
});

test("root arrays and name clashes", () => {
  const list = convertJsonToCSharp([{ a: 1 }], { rootName: "orders" });
  assert.match(list, /Deserialize it as List<OrdersItem>|Deserialize it as List<Order>/);
  const clash = convertJsonToCSharp({ root: { root: 1 } }, {});
  assert.match(clash, /public Root2 RootValue/);
  assert.match(clash, /public class Root2/);
  const ints = convertJsonToCSharp([1, 2, null], {});
  assert.match(ints, /List<int\?>/);
});
