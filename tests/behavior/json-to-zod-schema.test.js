const test = require("node:test");
const assert = require("node:assert/strict");
const { generateTypes, renderOutput, downloadFileName } = require("../../json-to-typescript/script.js");

const sample = {
  name: "Ada Lovelace",
  active: true,
  score: null,
  tags: ["json", "zod"],
  profile: { city: "London" }
};

const sampleInferOn = [
  'import { z } from "zod";',
  "",
  "export const RootProfileSchema = z.object({",
  '  "city": z.string(),',
  "});",
  "",
  "export type RootProfile = z.infer<typeof RootProfileSchema>;",
  "",
  "export const RootSchema = z.object({",
  '  "name": z.string(),',
  '  "active": z.boolean(),',
  '  "score": z.null(),',
  '  "tags": z.array(z.string()),',
  '  "profile": RootProfileSchema,',
  "});",
  "",
  "export type Root = z.infer<typeof RootSchema>;",
  ""
].join("\n");

const sampleInferOff = [
  'import { z } from "zod";',
  "",
  "export const RootProfileSchema = z.object({",
  '  "city": z.string(),',
  "});",
  "",
  "export const RootSchema = z.object({",
  '  "name": z.string(),',
  '  "active": z.boolean(),',
  '  "score": z.null(),',
  '  "tags": z.array(z.string()),',
  '  "profile": RootProfileSchema,',
  "});",
  ""
].join("\n");

const sampleBoth = [
  'import { z } from "zod";',
  "",
  "export interface RootProfile {",
  "  city: string;",
  "}",
  "",
  "export interface Root {",
  "  name: string;",
  "  active: boolean;",
  "  score: null;",
  "  tags: string[];",
  "  profile: RootProfile;",
  "}",
  "",
  "export const RootProfileSchema = z.object({",
  '  "city": z.string(),',
  "});",
  "",
  "export const RootSchema = z.object({",
  '  "name": z.string(),',
  '  "active": z.boolean(),',
  '  "score": z.null(),',
  '  "tags": z.array(z.string()),',
  '  "profile": RootProfileSchema,',
  "});",
  ""
].join("\n");

function render(value, rootName, zod, interfaces, infer) {
  return renderOutput(generateTypes(value, rootName), rootName, zod, interfaces, infer);
}

test("preloaded sample with Zod and z.infer appends a type for the schema", function () {
  assert.equal(render(sample, "Root", true, false, true), sampleInferOn);
});

test("preloaded sample with z.infer off matches the previous Zod-only output", function () {
  const off = render(sample, "Root", true, false, false);
  const omitted = renderOutput(generateTypes(sample, "Root"), "Root", true, false);
  assert.equal(off, sampleInferOff);
  assert.equal(off, omitted);
  assert.equal(off.includes("z.infer"), false);
});

test("preloaded sample with interfaces skips z.infer so the names are not declared twice", function () {
  const both = render(sample, "Root", true, true, true);
  assert.equal(both, sampleBoth);
  assert.equal(render(sample, "Root", true, true, false), sampleBoth);
  assert.equal(both.includes("z.infer"), false);
  assert.equal(both.includes("export interface Root"), true);
});

test("appends z.infer for nested schemas and keeps optional fields and unions", function () {
  const value = [{ id: 1 }, { id: 2, name: "Ada", extra: ["a", 1] }];
  const without = render(value, "Root", true, false, false);
  const previous = renderOutput(generateTypes(value, "Root"), "Root", true, false);
  const expectedOff = [
    'import { z } from "zod";',
    "",
    "export const RootItemSchema = z.object({",
    '  "id": z.number(),',
    '  "name": z.string().optional(),',
    '  "extra": z.array(z.union([z.number(), z.string()])).optional(),',
    "});",
    "",
    "export const RootSchema = z.array(RootItemSchema);",
    ""
  ].join("\n");
  const expectedOn = [
    'import { z } from "zod";',
    "",
    "export const RootItemSchema = z.object({",
    '  "id": z.number(),',
    '  "name": z.string().optional(),',
    '  "extra": z.array(z.union([z.number(), z.string()])).optional(),',
    "});",
    "",
    "export type RootItem = z.infer<typeof RootItemSchema>;",
    "",
    "export const RootSchema = z.array(RootItemSchema);",
    "",
    "export type Root = z.infer<typeof RootSchema>;",
    ""
  ].join("\n");
  assert.equal(without, expectedOff);
  assert.equal(without, previous);
  assert.equal(render(value, "Root", true, false, true), expectedOn);
});

test("uses the root name and duplicate-name suffixes for inferred types", function () {
  const value = { user: { id: 1 }, User: { id: 2 } };
  const text = render(value, "Account", true, false, true);
  assert.match(text, /export const AccountUserSchema = z\.object\(\{/);
  assert.match(text, /export type AccountUser = z\.infer<typeof AccountUserSchema>;/);
  assert.match(text, /export const AccountUser2Schema = z\.object\(\{/);
  assert.match(text, /export type AccountUser2 = z\.infer<typeof AccountUser2Schema>;/);
  assert.match(text, /export const AccountSchema = z\.object\(\{/);
  assert.match(text, /export type Account = z\.infer<typeof AccountSchema>;/);
  const off = render(value, "Account", true, false, false);
  assert.equal(off.includes("z.infer"), false);
  assert.match(off, /export const AccountUser2Schema = z\.object\(\{/);
});

test("downloads schema.ts for Zod output and types.ts when interfaces are included", function () {
  assert.equal(downloadFileName({ zod: true, interfaces: false, infer: true }), "schema.ts");
  assert.equal(downloadFileName({ zod: true, interfaces: false, infer: false }), "schema.ts");
  assert.equal(downloadFileName({ zod: true, interfaces: true, infer: true }), "types.ts");
  assert.equal(downloadFileName({ zod: false, interfaces: true, infer: false }), "types.ts");
});

test("keeps parenthesised array unions intact when a field mixes array shapes", function () {
  const value = [{ tags: ["admin"] }, { tags: [] }, { tags: ["dev", 7] }];
  const zod = render(value, "Root", true, false, false);
  assert.ok(
    zod.includes('"tags": z.union([z.array(z.union([z.number(), z.string()])), z.array(z.string()), z.array(z.unknown())]),'),
    zod
  );
  const ts = render(value, "Root", false, true, false);
  assert.ok(ts.includes("tags: (number | string)[] | string[] | unknown[];"), ts);
  assert.ok(!/\(number\)|Schema\)\[\]|\(numberSchema/.test(zod + ts));
});

test("a union that ends in an array type is a union, not an array of a union", function () {
  const value = [{ v: null }, { v: ["a"] }];
  const zod = render(value, "Root", true, false, false);
  assert.ok(zod.includes('"v": z.union([z.null(), z.array(z.string())]),'), zod);
});
