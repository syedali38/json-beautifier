(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.JSONForgeGo = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  var INITIALISMS = { API: true, HTTP: true, ID: true, JSON: true, URL: true };

  function words(name) {
    return String(name || "")
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
      .replace(/[^A-Za-z0-9]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  function goName(name) {
    var parts = words(name);
    if (!parts.length) return "";
    var out = parts.map(function (part) {
      var upper = part.toUpperCase();
      if (INITIALISMS[upper]) return upper;
      return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
    }).join("");
    if (/^[0-9]/.test(out)) out = "Field" + out;
    return out;
  }

  function uniqueGo(name, used) {
    var base = goName(name) || "Field";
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
    var hour = Number(match[4]);
    var minute = Number(match[5]);
    var second = Number(match[6]);
    return hour <= 23 && minute <= 59 && second <= 59;
  }

  function isObject(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
  }

  function infer(value) {
    if (value === null) return { t: "any" };
    if (typeof value === "boolean") return { t: "bool" };
    if (typeof value === "number") return { t: Number.isInteger(value) ? "int64" : "float64" };
    if (typeof value === "string") return { t: isISO(value) ? "time" : "string" };
    if (Array.isArray(value)) return inferArray(value);
    if (isObject(value)) return inferObject(value);
    return { t: "any" };
  }

  function inferObject(value) {
    var fields = [];
    Object.keys(value).forEach(function (key) {
      var child = value[key];
      fields.push({
        key: key,
        optional: false,
        nullable: child === null,
        type: child === null ? { t: "any" } : infer(child)
      });
    });
    return { t: "struct", fields: fields };
  }

  function inferArray(values) {
    if (!values.length) return { t: "slice", of: { t: "any" } };
    if (values.every(isObject)) return { t: "slice", of: mergeStructs(values.map(inferObject)) };
    var nonNull = values.filter(function (item) { return item !== null; });
    if (nonNull.length !== values.length) return { t: "slice", of: { t: "any" } };
    return { t: "slice", of: mergeTypes(nonNull.map(infer)) };
  }

  function mergeStructs(structs) {
    var total = structs.length;
    var order = [];
    var map = {};
    structs.forEach(function (node) {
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
      t: "struct",
      fields: order.map(function (key) {
        var entry = map[key];
        return {
          key: entry.key,
          optional: entry.optional || entry.count < total,
          nullable: entry.nulls > 0 || entry.types.length === 0,
          type: entry.types.length ? mergeTypes(entry.types) : { t: "any" }
        };
      })
    };
  }

  function mergeTypes(nodes) {
    if (!nodes.length) return { t: "any" };
    if (nodes.length === 1) return nodes[0];
    var structs = [];
    var slices = [];
    var rest = [];
    nodes.forEach(function (node) {
      if (!node) return;
      if (node.t === "struct") structs.push(node);
      else if (node.t === "slice") slices.push(node);
      else rest.push(node);
    });
    if ((structs.length && (slices.length || rest.length)) || (slices.length && rest.length)) return { t: "any" };
    if (structs.length) return mergeStructs(structs);
    if (slices.length) return { t: "slice", of: mergeTypes(slices.map(function (node) { return node.of; })) };
    var seen = {};
    var unique = [];
    rest.forEach(function (node) {
      if (seen[node.t]) return;
      seen[node.t] = true;
      unique.push(node);
    });
    function has(kind) {
      return unique.some(function (node) { return node.t === kind; });
    }
    if (has("any")) return { t: "any" };
    if (has("int64") && has("float64")) unique = unique.filter(function (node) { return node.t !== "int64"; });
    if (has("time") && has("string")) unique = unique.filter(function (node) { return node.t !== "time"; });
    if (unique.length === 1) return unique[0];
    return { t: "any" };
  }

  function structTag(key, omitempty) {
    var body = "json:" + JSON.stringify(String(key) + (omitempty ? ",omitempty" : ""));
    if (body.indexOf("`") !== -1) return JSON.stringify(body);
    return "`" + body + "`";
  }

  function pad(text, width) {
    var out = text;
    while (out.length < width) out += " ";
    return out;
  }

  function prepare(node) {
    var used = {};
    return node.fields.map(function (field) {
      return {
        key: field.key,
        optional: field.optional,
        nullable: field.nullable,
        type: field.type,
        goName: uniqueGo(field.key, used)
      };
    });
  }

  function emptyName(flags) {
    return flags.emptyType === "interface{}" ? "interface{}" : "any";
  }

  function sliceHint(hint) {
    if (!hint) return "FieldItem";
    return /Item$/.test(hint) ? hint : hint + "Item";
  }

  function describe(node, inline, hint, indent, flags) {
    if (!node) return { inline: false, text: emptyName(flags) };
    if (node.t === "struct" && inline) {
      var prepared = prepare(node);
      if (!prepared.length) return { inline: false, text: "struct{}" };
      return {
        inline: true,
        open: "struct {",
        body: renderFields(prepared, indent + "\t", true, flags),
        close: "}"
      };
    }
    if (node.t === "struct") return { inline: false, text: node.name || "Field" };
    if (node.t === "slice") {
      var inner = describe(node.of, inline, sliceHint(hint), indent, flags);
      if (inner.inline) {
        return { inline: true, open: "[]" + inner.open, body: inner.body, close: inner.close };
      }
      return { inline: false, text: "[]" + inner.text };
    }
    if (node.t === "time") {
      flags.time = true;
      return { inline: false, text: "time.Time" };
    }
    if (node.t === "any") return { inline: false, text: emptyName(flags) };
    if (node.t === "int64" || node.t === "float64" || node.t === "bool" || node.t === "string") {
      return { inline: false, text: node.t };
    }
    return { inline: false, text: emptyName(flags) };
  }

  function applyPointer(desc, makePointer, node) {
    if (!makePointer || !node || node.t === "any") return desc;
    if (desc.inline) {
      return { inline: true, open: "*" + desc.open, body: desc.body, close: desc.close };
    }
    return { inline: false, text: "*" + desc.text };
  }

  function renderFields(fields, indent, inline, flags) {
    var described = fields.map(function (field) {
      var hint = goName(field.key) || "Field";
      var desc = describe(field.type, inline, hint, indent, flags);
      desc = applyPointer(desc, field.optional || field.nullable, field.type);
      return { field: field, desc: desc };
    });
    var nameWidth = 0;
    var typeWidth = 0;
    described.forEach(function (item) {
      if (item.field.goName.length > nameWidth) nameWidth = item.field.goName.length;
      if (!item.desc.inline && item.desc.text.length > typeWidth) typeWidth = item.desc.text.length;
    });
    var lines = [];
    described.forEach(function (item) {
      var omit = flags.omitempty && (item.field.optional || item.field.nullable);
      var tag = structTag(item.field.key, omit);
      if (!item.desc.inline) {
        lines.push(indent + pad(item.field.goName, nameWidth) + " " + pad(item.desc.text, typeWidth) + " " + tag);
        return;
      }
      lines.push(indent + item.field.goName + " " + item.desc.open);
      item.desc.body.forEach(function (line) { lines.push(line); });
      lines.push(indent + item.desc.close + " " + tag);
    });
    return lines;
  }

  function renderStruct(node, flags) {
    var lines = renderFields(prepare(node), "\t", flags.inline, flags);
    if (!lines.length) return "type " + node.name + " struct{}";
    return "type " + node.name + " struct {\n" + lines.join("\n") + "\n}";
  }

  function formatAlias(name, desc) {
    if (!desc.inline) return "type " + name + " " + desc.text;
    var lines = ["type " + name + " " + desc.open];
    desc.body.forEach(function (line) { lines.push(line); });
    lines.push(desc.close);
    return lines.join("\n");
  }

  function walkNamed(node, hint, flags) {
    if (!node) return;
    if (node.t === "slice") {
      walkNamed(node.of, sliceHint(hint), flags);
      return;
    }
    if (node.t !== "struct" || node._walked) return;
    node._walked = true;
    node.fields.forEach(function (field) {
      walkNamed(field.type, goName(field.key) || "Field", flags);
    });
    node.name = uniqueGo(hint || "AutoGenerated", flags.used);
    flags.structs.push(node);
  }

  function convertJsonToGo(value, options) {
    var settings = options || {};
    var flags = {
      inline: !!settings.inline,
      omitempty: settings.omitempty !== false,
      emptyType: settings.emptyType === "interface" ? "interface{}" : "any",
      used: {},
      structs: [],
      time: false
    };
    var root = goName(settings.rootName || "AutoGenerated") || "AutoGenerated";
    var tree = infer(value);
    if (tree.t !== "struct") flags.used[root] = true;
    if (!flags.inline) walkNamed(tree, root, flags);
    else if (tree.t === "struct") tree.name = uniqueGo(root, flags.used);

    var blocks = [];
    if (tree.t === "struct") {
      if (flags.inline) blocks.push(renderStruct(tree, flags));
      else flags.structs.forEach(function (node) { blocks.push(renderStruct(node, flags)); });
    } else {
      blocks.push(formatAlias(root, describe(tree, flags.inline, root, "", flags)));
      if (!flags.inline && flags.structs.length) {
        var aliases = blocks.pop();
        flags.structs.forEach(function (node) { blocks.push(renderStruct(node, flags)); });
        blocks.push(aliases);
      }
    }

    var header = ["package main"];
    if (flags.time) header.push("import \"time\"");
    return header.concat(blocks).join("\n\n") + "\n";
  }

  return { convertJsonToGo: convertJsonToGo, goName: goName };
});
