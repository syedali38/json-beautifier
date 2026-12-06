const test = require("node:test");
const assert = require("node:assert/strict");
const { evaluateJsonPath } = require("../../jsonpath-tester/jsonpath.js");

const store = {
  store: {
    book: [
      { category: "reference", author: "Nigel Rees", title: "Sayings of the Century", price: 8.95 },
      { category: "fiction", author: "Evelyn Waugh", title: "Sword of Honour", price: 12.99 },
      { category: "fiction", author: "Herman Melville", title: "Moby Dick", isbn: "0-553-21311-3", price: 8.99 },
      { category: "fiction", author: "J. R. R. Tolkien", title: "The Lord of the Rings", isbn: "0-395-19395-8", price: 22.99 }
    ],
    bicycle: { color: "red", price: 19.95 }
  }
};

test("reads the root and child paths, including viewer bracket paths", function () {
  var root = evaluateJsonPath(store, "$");
  assert.equal(root.ok, true);
  assert.equal(root.values[0], store);
  assert.deepEqual(evaluateJsonPath(store, "$.store.bicycle.color").values, ["red"]);
  assert.deepEqual(evaluateJsonPath(store, "$.store.book[0].author").values, ["Nigel Rees"]);
  assert.deepEqual(evaluateJsonPath(store, '$["store"]["bicycle"]["color"]').values, ["red"]);
  assert.deepEqual(evaluateJsonPath({ "a b": 1 }, '$["a b"]').matches, [{ path: '$["a b"]', value: 1 }]);
});

test("selects every child with a wildcard", function () {
  var result = evaluateJsonPath(store, "$.store.book[*].author");
  assert.deepEqual(result.values, ["Nigel Rees", "Evelyn Waugh", "Herman Melville", "J. R. R. Tolkien"]);
  assert.deepEqual(result.matches.map(function (match) { return match.path; }), [
    "$.store.book[0].author",
    "$.store.book[1].author",
    "$.store.book[2].author",
    "$.store.book[3].author"
  ]);
});

test("walks every descendant with recursive descent", function () {
  var result = evaluateJsonPath(store, "$..price");
  assert.deepEqual(result.values, [8.95, 12.99, 8.99, 22.99, 19.95]);
  assert.equal(result.matches[0].path, "$.store.book[0].price");
  assert.equal(result.matches[4].path, "$.store.bicycle.price");
});

test("slices arrays and resolves a negative index", function () {
  var result = evaluateJsonPath(store, "$.store.book[0:2]");
  assert.equal(result.count, 2);
  assert.equal(result.values[0].title, "Sayings of the Century");
  assert.equal(result.values[1].title, "Sword of Honour");
  assert.deepEqual(result.matches.map(function (match) { return match.path; }), ["$.store.book[0]", "$.store.book[1]"]);
  var last = evaluateJsonPath(store, "$.store.book[-1:].title");
  assert.deepEqual(last.values, ["The Lord of the Rings"]);
  assert.equal(last.matches[0].path, "$.store.book[3].title");
});

test("filters with a comparison expression", function () {
  var result = evaluateJsonPath(store, "$..book[?(@.price < 10)]");
  assert.equal(result.ok, true);
  assert.deepEqual(result.values.map(function (book) { return book.title; }), ["Sayings of the Century", "Moby Dick"]);
  assert.deepEqual(result.matches.map(function (match) { return match.path; }), ["$.store.book[0]", "$.store.book[2]"]);
});

test("reports an invalid expression instead of matches", function () {
  ["store.book", "$.store.", "$.store.book[?(@.price < )]", "$["].forEach(function (expression) {
    var result = evaluateJsonPath(store, expression);
    assert.equal(result.ok, false, expression);
    assert.equal(result.values, undefined);
    assert.match(result.error, /starts with \$|after the dot|not valid|unclosed|ended|index, a slice/i);
  });
});
