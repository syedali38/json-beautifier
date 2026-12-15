"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { convertJsonToJava, camel } = require("../../json-to-java/java.js");

const sample = {
  id: 7,
  user_url: "https://example.com/ada",
  isActive: true,
  done: false,
  createdAt: "2026-12-06T09:00:00Z",
  profile: { displayName: "Ada", age: null },
  scores: [10, 9.5],
  items: [{ sku: "A1", qty: 2 }, { sku: "B2" }],
  big: 9007199254740991,
  class: "x"
};

test("camel case avoids Java keywords", () => {
  assert.equal(camel("user_url"), "userUrl");
  assert.equal(camel("class"), "classValue");
  assert.equal(camel("new"), "newValue");
});

test("default POJO uses Jackson annotations, wrappers, and getters", () => {
  const out = convertJsonToJava(sample, {});
  assert.match(out, /import java\.util\.List;/);
  assert.match(out, /import com\.fasterxml\.jackson\.annotation\.JsonProperty;/);
  assert.match(out, /public class Root \{/);
  assert.match(out, /@JsonProperty\("user_url"\)\n    private String userUrl;/);
  assert.match(out, /private int id;/);
  assert.match(out, /private long big;/);
  assert.match(out, /private String createdAt;/);
  assert.match(out, /private List<Double> scores;/);
  assert.match(out, /private List<Item> items;/);
  assert.match(out, /@JsonProperty\("class"\)\n    private String classValue;/);
  assert.match(out, /public static class Profile \{/);
  assert.match(out, /private Object age;/);
  assert.match(out, /private Integer qty;/);
  assert.match(out, /public boolean getIsActive\(\)/);
  assert.match(out, /public boolean isDone\(\)/);
  assert.match(out, /public void setUserUrl\(String userUrl\)/);
});

test("Lombok and Gson output", () => {
  const out = convertJsonToJava(sample, { style: "lombok", annotations: "gson" });
  assert.match(out, /import com\.google\.gson\.annotations\.SerializedName;/);
  assert.match(out, /import lombok\.Data;/);
  assert.match(out, /@Data\n@NoArgsConstructor\npublic class Root/);
  assert.match(out, /@SerializedName\("user_url"\)/);
  assert.doesNotMatch(out, /public int getId/);
});

test("records nest inside the root record", () => {
  const out = convertJsonToJava(sample, { style: "record" });
  assert.match(out, /public record Root\(\n    @JsonProperty\("id"\) int id,/);
  assert.match(out, /    public record Item\(\n        @JsonProperty\("sku"\) String sku,\n        @JsonProperty\("qty"\) Integer qty\n    \) \{/);
});

test("no annotations and root arrays", () => {
  const plain = convertJsonToJava({ a: 1 }, { annotations: "none" });
  assert.doesNotMatch(plain, /@|import/);
  const list = convertJsonToJava([{ a: 1 }], {});
  assert.match(list, /Deserialize it as List<RootItem>/);
  assert.match(list, /public class RootItem/);
});
