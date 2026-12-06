const test = require("node:test");
const assert = require("node:assert/strict");
const { convertJsonToPython } = require("../../json-to-python/python.js");

const nested = {
  userName: "Ada",
  profile: { displayName: "Ada", city: "London" },
  tags: ["json", "python"],
  scores: [10, 9.5],
  codes: [1, "A"]
};

test("writes a Pydantic v2 model with aliases and list types", function () {
  const python = convertJsonToPython(nested, { mode: "pydantic", rootName: "RootModel", nullable: "optional" });
  assert.match(python, /from pydantic import BaseModel, ConfigDict, Field/);
  assert.match(python, /class Profile\(BaseModel\):/);
  assert.match(python, /model_config = ConfigDict\(populate_by_name=True\)/);
  assert.match(python, /display_name: str = Field\(alias="displayName"\)/);
  assert.match(python, /class RootModel\(BaseModel\):/);
  assert.match(python, /user_name: str = Field\(alias="userName"\)/);
  assert.match(python, /profile: Profile/);
  assert.match(python, /tags: list\[str\]/);
  assert.match(python, /scores: list\[float\]/);
  assert.match(python, /codes: list\[Union\[int, str\]\]/);
});

test("writes a dataclass with snake_case fields and alias metadata", function () {
  const python = convertJsonToPython(nested, { mode: "dataclass", rootName: "RootModel", nullable: "optional" });
  assert.match(python, /from dataclasses import dataclass, field/);
  assert.match(python, /@dataclass\nclass RootModel:/);
  assert.match(python, /user_name: str = field\(metadata=\{"alias": "userName"\}\)/);
  assert.match(python, /tags: list\[str\]/);
  assert.doesNotMatch(python, /BaseModel|Field\(/);
});

test("writes a TypedDict with snake_case keys", function () {
  const python = convertJsonToPython(nested, { mode: "typeddict", rootName: "RootModel", nullable: "optional" });
  assert.match(python, /from typing import TypedDict/);
  assert.match(python, /class Profile\(TypedDict\):/);
  assert.match(python, /display_name: str/);
  assert.match(python, /class RootModel\(TypedDict\):/);
  assert.match(python, /user_name: str/);
  assert.match(python, /tags: list\[str\]/);
  assert.doesNotMatch(python, /Field\(|@dataclass/);
});

test("extracts a nested class and a list item class", function () {
  const python = convertJsonToPython({
    user: { email: "ada@example.com" },
    items: [{ sku: "A1" }, { sku: "B2" }]
  }, { mode: "pydantic", rootName: "RootModel", nullable: "optional" });
  assert.match(python, /class User\(BaseModel\):/);
  assert.match(python, /email: str/);
  assert.match(python, /class ItemsItem\(BaseModel\):/);
  assert.match(python, /user: User/);
  assert.match(python, /items: list\[ItemsItem\]/);
});

test("marks null and missing fields as optional", function () {
  const rows = [{ name: "Ada", age: 36, sku: "A1", qty: 2 }, { name: "Bea", age: null, sku: "B2" }];
  const optional = convertJsonToPython(rows, { mode: "pydantic", rootName: "RootModel", nullable: "optional" });
  assert.match(optional, /class RootModelItem\(BaseModel\):/);
  assert.match(optional, /name: str/);
  assert.match(optional, /age: Optional\[int\]/);
  assert.match(optional, /qty: Optional\[int\] = None/);
  assert.match(optional, /RootModel = list\[RootModelItem\]/);
  const union = convertJsonToPython(rows, { mode: "pydantic", rootName: "RootModel", nullable: "union" });
  assert.match(union, /age: int \| None/);
  assert.match(union, /qty: int \| None = None/);
  assert.doesNotMatch(union, /Optional\[/);
  const typed = convertJsonToPython(rows, { mode: "typeddict", rootName: "RootModel", nullable: "optional" });
  assert.match(typed, /age: Optional\[int\]/);
  assert.match(typed, /qty: NotRequired\[int\]/);
});

test("escapes Python keywords in field names", function () {
  const value = { class: "admin", from: 1 };
  const pydantic = convertJsonToPython(value, { mode: "pydantic", rootName: "RootModel", nullable: "optional" });
  assert.match(pydantic, /class_: str = Field\(alias="class"\)/);
  assert.match(pydantic, /from_: int = Field\(alias="from"\)/);
  const dataclass = convertJsonToPython(value, { mode: "dataclass", rootName: "RootModel", nullable: "optional" });
  assert.match(dataclass, /class_: str = field\(metadata=\{"alias": "class"\}\)/);
  assert.match(dataclass, /from_: int = field\(metadata=\{"alias": "from"\}\)/);
  const typed = convertJsonToPython(value, { mode: "typeddict", rootName: "RootModel", nullable: "optional" });
  assert.match(typed, /class_: str/);
  assert.match(typed, /from_: int/);
  assert.doesNotMatch(typed, /\n    class: |\n    from: /);
});
