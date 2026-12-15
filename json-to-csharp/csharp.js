(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.JSONForgeCSharp = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  var INT_MIN = -2147483648;
  var INT_MAX = 2147483647;

  function words(name) {
    return String(name || "")
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
      .replace(/[^A-Za-z0-9]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  function pascal(name) {
    var out = words(name).map(function (part) {
      if (part.length > 2 && part === part.toUpperCase()) part = part.charAt(0) + part.slice(1).toLowerCase();
      return part.charAt(0).toUpperCase() + part.slice(1);
    }).join("");
    if (/^[0-9]/.test(out)) out = "Field" + out;
    return out;
  }

  function singular(name) {
    if (/ies$/i.test(name) && name.length > 3) return name.slice(0, -3) + "y";
    if (/(ss|us|is)$/i.test(name)) return name + "Item";
    if (/s$/i.test(name) && name.length > 1) return name.slice(0, -1);
    return name + "Item";
  }

  function unique(base, used) {
    var next = base;
    var n = 2;
    while (used[next]) {
      next = base + n;
      n += 1;
    }
    used[next] = true;
    return next;
  }

  function isISO(value) {
    var match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}):(\d{2})(\.\d{1,9})?(Z|[+-]\d{2}:\d{2})?)?$/.exec(value);
    if (!match) return false;
    var year = Number(match[1]);
    var month = Number(match[2]);
    var day = Number(match[3]);
    if (month < 1 || month > 12) return false;
    var date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return false;
    if (match[4] === undefined) return true;
    return Number(match[4]) <= 23 && Number(match[5]) <= 59 && Number(match[6]) <= 59;
  }

  function isObject(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
  }

  function infer(value) {
    if (value === null) return { t: "object" };
    if (typeof value === "boolean") return { t: "bool" };
    if (typeof value === "number") {
      if (!Number.isInteger(value)) return { t: "double" };
      return { t: value >= INT_MIN && value <= INT_MAX ? "int" : "long" };
    }
    if (typeof value === "string") return { t: isISO(value) ? "DateTime" : "string" };
    if (Array.isArray(value)) return inferArray(value);
    if (isObject(value)) return inferObject(value);
    return { t: "object" };
  }

  function inferObject(value) {
    return {
      t: "class",
      fields: Object.keys(value).map(function (key) {
        var child = value[key];
        return { key: key, optional: false, nullable: child === null, type: infer(child) };
      })
    };
  }

  function inferArray(values) {
    if (!values.length) return { t: "list", of: { t: "object" } };
    if (values.every(isObject)) return { t: "list", of: mergeClasses(values.map(inferObject)) };
    var nonNull = values.filter(function (item) { return item !== null; });
    var of = mergeTypes(nonNull.map(infer));
    if (nonNull.length !== values.length) of = withNull(of);
    return { t: "list", of: of };
  }

  function withNull(node) {
    if (!node || node.t === "object") return { t: "object" };
    var copy = {};
    Object.keys(node).forEach(function (key) { copy[key] = node[key]; });
    copy.nullable = true;
    return copy;
  }

  function mergeClasses(nodes) {
    var total = nodes.length;
    var order = [];
    var map = {};
    nodes.forEach(function (node) {
      var present = {};
      node.fields.forEach(function (field) {
        present[field.key] = true;
        if (!map[field.key]) {
          map[field.key] = { key: field.key, types: [], nulls: 0, count: 0, optional: false };
          order.push(field.key);
        }
        var entry = map[field.key];
        entry.count += 1;
        if (field.optional) entry.optional = true;
        if (field.nullable) entry.nulls += 1;
        else entry.types.push(field.type);
      });
      order.forEach(function (key) {
        if (!present[key]) map[key].optional = true;
      });
    });
    return {
      t: "class",
      fields: order.map(function (key) {
        var entry = map[key];
        return {
          key: key,
          optional: entry.optional || entry.count < total,
          nullable: entry.nulls > 0,
          type: entry.types.length ? mergeTypes(entry.types) : { t: "object" }
        };
      })
    };
  }

  function mergeTypes(nodes) {
    if (!nodes.length) return { t: "object" };
    if (nodes.length === 1) return nodes[0];
    var classes = nodes.filter(function (node) { return node.t === "class"; });
    var lists = nodes.filter(function (node) { return node.t === "list"; });
    var rest = nodes.filter(function (node) { return node.t !== "class" && node.t !== "list"; });
    if ((classes.length && (lists.length || rest.length)) || (lists.length && rest.length)) return { t: "object" };
    if (classes.length) return mergeClasses(classes);
    if (lists.length) return { t: "list", of: mergeTypes(lists.map(function (node) { return node.of; })) };
    var kinds = {};
    rest.forEach(function (node) { kinds[node.t] = true; });
    var names = Object.keys(kinds);
    if (names.length === 1) return { t: names[0] };
    if (kinds.object) return { t: "object" };
    var numeric = names.every(function (name) { return name === "int" || name === "long" || name === "double"; });
    if (numeric) return { t: kinds.double ? "double" : "long" };
    if (names.length === 2 && kinds.string && kinds.DateTime) return { t: "string" };
    return { t: "object" };
  }

  var VALUE_TYPES = { int: true, long: true, double: true, bool: true, DateTime: true };

  function typeName(node, flags, nullable) {
    var text;
    if (node.t === "class") text = node.name;
    else if (node.t === "list") {
      var inner = typeName(node.of, flags, !!node.of.nullable);
      text = flags.collection === "array" ? inner + "[]" : "List<" + inner + ">";
      if (flags.collection !== "array") flags.usesList = true;
    } else {
      if (node.t === "DateTime") flags.usesSystem = true;
      text = node.t;
    }
    if (!nullable) return text;
    if (VALUE_TYPES[node.t]) return text + "?";
    if (flags.nullable) return text + "?";
    return text;
  }

  function walk(node, hint, flags) {
    if (!node) return;
    if (node.t === "list") {
      walk(node.of, singular(hint), flags);
      return;
    }
    if (node.t !== "class" || node.name) return;
    node.name = unique(pascal(hint) || "Item", flags.usedClasses);
    flags.classes.push(node);
    node.fields.forEach(function (field) {
      walk(field.type, pascal(field.key) || "Field", flags);
    });
  }

  function attribute(key, flags) {
    var quoted = JSON.stringify(String(key));
    if (flags.attributes === "newtonsoft") return "[JsonProperty(" + quoted + ")]";
    if (flags.attributes === "none") return "";
    return "[JsonPropertyName(" + quoted + ")]";
  }

  function renderClass(node, flags) {
    var used = {};
    used[node.name] = true;
    var keyword = flags.style === "record" ? "record" : "class";
    var accessor = flags.style === "record" ? "{ get; init; }" : "{ get; set; }";
    var lines = ["public " + keyword + " " + node.name, "{"];
    node.fields.forEach(function (field, index) {
      var base = pascal(field.key) || "Field";
      if (base === node.name) base += "Value";
      var prop = unique(base, used);
      var nullable = field.optional || field.nullable;
      var type = typeName(field.type, flags, nullable);
      if (index > 0) lines.push("");
      var attr = attribute(field.key, flags);
      if (attr) lines.push("    " + attr);
      var init = "";
      if (flags.nullable && !nullable && (field.type.t === "string")) init = " = string.Empty;";
      else if (flags.nullable && !nullable && (field.type.t === "class" || (field.type.t === "list" && flags.collection === "list"))) init = " = new();";
      else if (flags.nullable && !nullable && (field.type.t === "list" || field.type.t === "object")) init = " = default!;";
      lines.push("    public " + type + " " + prop + " " + accessor + init);
    });
    lines.push("}");
    return lines.join("\n");
  }

  function convertJsonToCSharp(value, options) {
    var settings = options || {};
    var flags = {
      style: settings.style === "record" ? "record" : "class",
      attributes: settings.attributes === "newtonsoft" || settings.attributes === "none" ? settings.attributes : "stj",
      collection: settings.collection === "array" ? "array" : "list",
      nullable: settings.nullable !== false,
      usedClasses: {},
      classes: [],
      usesList: false,
      usesSystem: false
    };
    var rootName = pascal(settings.rootName || "Root") || "Root";
    var tree = infer(value);
    walk(tree, rootName, flags);
    var blocks = flags.classes.map(function (node) { return renderClass(node, flags); });
    var note = "";
    if (tree.t !== "class") {
      var rootType = typeName(tree, flags, false);
      note = "// The JSON root is not an object. Deserialize it as " + rootType + ".";
    }
    var usings = [];
    if (flags.usesSystem) usings.push("using System;");
    if (flags.usesList) usings.push("using System.Collections.Generic;");
    if (flags.attributes === "stj" && flags.classes.length) usings.push("using System.Text.Json.Serialization;");
    if (flags.attributes === "newtonsoft" && flags.classes.length) usings.push("using Newtonsoft.Json;");
    var parts = [];
    if (usings.length) parts.push(usings.join("\n"));
    if (note) parts.push(note);
    parts = parts.concat(blocks);
    return parts.join("\n\n") + "\n";
  }

  return { convertJsonToCSharp: convertJsonToCSharp, pascal: pascal };
});
