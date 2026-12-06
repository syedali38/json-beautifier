(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.JSONForgePython = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  var FIELD_KEYWORDS = {
    and: true, as: true, assert: true, async: true, await: true, break: true,
    case: true, class: true, continue: true, def: true, del: true, elif: true,
    else: true, except: true, finally: true, for: true, from: true, global: true,
    if: true, import: true, in: true, is: true, lambda: true, match: true,
    nonlocal: true, not: true, or: true, pass: true, raise: true, return: true,
    try: true, while: true, with: true, yield: true
  };
  var CLASS_KEYWORDS = { None: true, True: true, False: true };

  function pascal(name) {
    var text = String(name || "")
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2");
    var parts = text.replace(/[^A-Za-z0-9]+/g, " ").trim().split(/\s+/);
    var out = "";
    parts.forEach(function (part) {
      if (!part) return;
      out += part.charAt(0).toUpperCase() + part.slice(1);
    });
    if (!out) out = "Value";
    if (/^[0-9]/.test(out)) out = "Model" + out;
    if (CLASS_KEYWORDS[out] || FIELD_KEYWORDS[out]) out += "_";
    return out;
  }

  function snake(name) {
    var text = String(name || "")
      .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
      .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
      .replace(/[^A-Za-z0-9]+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_+|_+$/g, "")
      .toLowerCase();
    if (!text) text = "field";
    if (/^[0-9]/.test(text)) text = "field_" + text;
    if (FIELD_KEYWORDS[text]) text += "_";
    return text;
  }

  function pyString(value) {
    return JSON.stringify(String(value));
  }

  function isPlainObject(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
  }

  function infer(value) {
    if (value === null) return { t: "none" };
    if (typeof value === "boolean") return { t: "bool" };
    if (typeof value === "number") return { t: Number.isInteger(value) ? "int" : "float" };
    if (typeof value === "string") return { t: "str" };
    if (Array.isArray(value)) return inferArray(value);
    if (isPlainObject(value)) return inferObject(value);
    return { t: "any" };
  }

  function inferObject(value) {
    var fields = [];
    Object.keys(value).forEach(function (key) {
      fields.push({ key: key, optional: false, type: infer(value[key]) });
    });
    return { t: "object", fields: fields };
  }

  function inferArray(values) {
    if (!values.length) return { t: "list", of: { t: "any" } };
    if (values.every(isPlainObject)) {
      return { t: "list", of: mergeObjectNodes(values.map(inferObject)) };
    }
    return { t: "list", of: mergeTypes(values.map(infer)) };
  }

  function flatten(node, out) {
    if (!node) return;
    if (node.t === "union") {
      node.options.forEach(function (option) { flatten(option, out); });
      return;
    }
    out.push(node);
  }

  function mergeObjectNodes(objects) {
    var total = objects.length;
    var order = [];
    var map = {};
    objects.forEach(function (obj) {
      var present = {};
      obj.fields.forEach(function (field) {
        present[field.key] = true;
        if (!map[field.key]) {
          map[field.key] = { key: field.key, types: [], count: 0, optional: false };
          order.push(field.key);
        }
        var entry = map[field.key];
        entry.types.push(field.type);
        entry.count += 1;
        if (field.optional) entry.optional = true;
      });
      order.forEach(function (key) {
        if (!present[key]) map[key].optional = true;
      });
    });
    return {
      t: "object",
      fields: order.map(function (key) {
        var entry = map[key];
        return {
          key: entry.key,
          optional: entry.optional || entry.count < total,
          type: mergeTypes(entry.types)
        };
      })
    };
  }

  function mergeTypes(nodes) {
    if (!nodes.length) return { t: "any" };
    if (nodes.length === 1) return nodes[0];
    var flat = [];
    nodes.forEach(function (node) { flatten(node, flat); });
    var objects = [];
    var lists = [];
    var rest = [];
    flat.forEach(function (node) {
      if (node.t === "object") objects.push(node);
      else if (node.t === "list") lists.push(node);
      else rest.push(node);
    });
    if (objects.length) rest.push(mergeObjectNodes(objects));
    if (lists.length) {
      rest.push({ t: "list", of: mergeTypes(lists.map(function (node) { return node.of; })) });
    }
    var hasFloat = rest.some(function (node) { return node.t === "float"; });
    if (hasFloat) rest = rest.filter(function (node) { return node.t !== "int"; });
    var seen = {};
    var unique = [];
    rest.forEach(function (node) {
      if (node.t === "object" || node.t === "list") {
        unique.push(node);
        return;
      }
      if (seen[node.t]) return;
      seen[node.t] = true;
      unique.push(node);
    });
    if (unique.length === 1) return unique[0];
    var rank = { bool: 1, int: 2, float: 3, str: 4, any: 5, none: 6, object: 7, list: 8 };
    unique.sort(function (a, b) { return (rank[a.t] || 9) - (rank[b.t] || 9); });
    return { t: "union", options: unique };
  }

  function splitNone(node) {
    if (!node || node.t === "none") return { nullable: true, type: { t: "any" } };
    if (node.t !== "union") return { nullable: false, type: node };
    var options = node.options.filter(function (option) { return option.t !== "none"; });
    var nullable = options.length !== node.options.length;
    if (!options.length) return { nullable: true, type: { t: "any" } };
    if (options.length === 1) return { nullable: nullable, type: options[0] };
    return { nullable: nullable, type: { t: "union", options: options } };
  }

  function renderType(node, style, flags) {
    if (!node) return "Any";
    if (node.t === "any") {
      flags.Any = true;
      return "Any";
    }
    if (node.t === "str") return "str";
    if (node.t === "int") return "int";
    if (node.t === "float") return "float";
    if (node.t === "bool") return "bool";
    if (node.t === "none") return "None";
    if (node.t === "object") return node.name || "Value";
    if (node.t === "list") return "list[" + renderAnnotated(node.of, style, flags) + "]";
    if (node.t === "union") {
      var parts = node.options.map(function (option) { return renderType(option, style, flags); });
      if (style === "union") return parts.join(" | ");
      if (parts.length === 1) return parts[0];
      flags.Union = true;
      return "Union[" + parts.join(", ") + "]";
    }
    flags.Any = true;
    return "Any";
  }

  function wrapNullable(base, style, flags) {
    if (style === "union") return base + " | None";
    flags.Optional = true;
    return "Optional[" + base + "]";
  }

  function renderAnnotated(node, style, flags) {
    var split = splitNone(node);
    var base = renderType(split.type, style, flags);
    if (!split.nullable) return base;
    return wrapNullable(base, style, flags);
  }

  function uniqueSnake(key, used) {
    var base = snake(key);
    var name = base;
    var n = 2;
    while (used[name]) {
      name = base + "_" + n;
      n += 1;
    }
    used[name] = true;
    return name;
  }

  function prepareFields(node) {
    var used = {};
    var fields = node.fields.map(function (field, index) {
      return { key: field.key, optional: field.optional, type: field.type, index: index };
    });
    fields.sort(function (a, b) {
      return Number(a.optional) - Number(b.optional) || a.index - b.index;
    });
    fields.forEach(function (field) {
      field.pyName = uniqueSnake(field.key, used);
    });
    return fields;
  }

  function renderField(field, mode, style, flags) {
    var annotation = renderAnnotated(field.type, style, flags);
    if (field.optional && mode !== "typeddict" && !splitNone(field.type).nullable) {
      annotation = wrapNullable(annotation, style, flags);
    }
    var alias = field.pyName !== field.key;
    if (mode === "typeddict") {
      if (field.optional) {
        flags.NotRequired = true;
        return field.pyName + ": NotRequired[" + annotation + "]";
      }
      return field.pyName + ": " + annotation;
    }
    if (mode === "pydantic") {
      if (alias) flags.Field = true;
      if (alias && field.optional) {
        return field.pyName + ": " + annotation + " = Field(default=None, alias=" + pyString(field.key) + ")";
      }
      if (alias) return field.pyName + ": " + annotation + " = Field(alias=" + pyString(field.key) + ")";
      if (field.optional) return field.pyName + ": " + annotation + " = None";
      return field.pyName + ": " + annotation;
    }
    if (alias) flags.field = true;
    if (alias && field.optional) {
      return field.pyName + ": " + annotation + " = field(default=None, metadata={\"alias\": " + pyString(field.key) + "})";
    }
    if (alias) return field.pyName + ": " + annotation + " = field(metadata={\"alias\": " + pyString(field.key) + "})";
    if (field.optional) return field.pyName + ": " + annotation + " = None";
    return field.pyName + ": " + annotation;
  }

  function renderClass(node, mode, style, flags) {
    var fields = prepareFields(node);
    var usesAlias = fields.some(function (field) { return field.pyName !== field.key; });
    var lines = [];
    if (mode === "pydantic") {
      flags.BaseModel = true;
      lines.push("class " + node.name + "(BaseModel):");
      if (usesAlias) {
        flags.ConfigDict = true;
        flags.Field = true;
        lines.push("    model_config = ConfigDict(populate_by_name=True)");
        if (fields.length) lines.push("");
      }
    } else if (mode === "dataclass") {
      flags.dataclass = true;
      lines.push("@dataclass");
      lines.push("class " + node.name + ":");
    } else {
      flags.TypedDict = true;
      lines.push("class " + node.name + "(TypedDict):");
    }
    if (!fields.length) {
      lines.push("    pass");
      return lines.join("\n");
    }
    fields.forEach(function (field) {
      lines.push("    " + renderField(field, mode, style, flags));
    });
    return lines.join("\n");
  }

  function renderImports(flags) {
    var typing = [];
    ["Any", "NotRequired", "Optional", "TypedDict", "Union"].forEach(function (name) {
      if (flags[name]) typing.push(name);
    });
    var dataclasses = [];
    if (flags.dataclass) dataclasses.push("dataclass");
    if (flags.field) dataclasses.push("field");
    var pydantic = [];
    if (flags.BaseModel) pydantic.push("BaseModel");
    if (flags.ConfigDict) pydantic.push("ConfigDict");
    if (flags.Field) pydantic.push("Field");
    var stdlib = [];
    if (dataclasses.length) stdlib.push("from dataclasses import " + dataclasses.join(", "));
    if (typing.length) stdlib.push("from typing import " + typing.join(", "));
    var lines = [];
    if (stdlib.length) lines.push(stdlib.join("\n"));
    if (pydantic.length) {
      if (lines.length) lines.push("");
      lines.push("from pydantic import " + pydantic.join(", "));
    }
    return lines.join("\n");
  }

  function assign(node, hint, classes) {
    if (!node) return;
    if (node.t === "list") {
      var next = hint;
      if (node.of && (node.of.t === "object" || node.of.t === "union") && !/Item$/.test(hint)) next = hint + "Item";
      assign(node.of, next, classes);
      return;
    }
    if (node.t === "union") {
      node.options.forEach(function (option) { assign(option, hint, classes); });
      return;
    }
    if (node.t !== "object" || node._named) return;
    node._named = true;
    node.name = allocName(hint, node._used);
    node.fields.forEach(function (field) {
      assign(field.type, pascal(field.key), classes);
    });
    classes.push(node);
  }

  function allocName(hint, used) {
    var base = pascal(hint);
    var name = base;
    var n = 2;
    while (used[name]) {
      name = base + n;
      n += 1;
    }
    used[name] = true;
    return name;
  }

  function convertJsonToPython(value, options) {
    var settings = options || {};
    var mode = settings.mode || "pydantic";
    if (mode !== "pydantic" && mode !== "dataclass" && mode !== "typeddict") {
      throw new Error("Choose Pydantic v2 BaseModel, dataclass, or TypedDict.");
    }
    var style = settings.nullable === "union" ? "union" : "optional";
    var rootLabel = pascal(settings.rootName || "RootModel");
    var used = {};
    var tree = infer(value);
    if (tree.t === "object") tree._used = used;
    function stamp(node) {
      if (!node || node._stamped) return;
      node._stamped = true;
      if (node.t === "object") node._used = used;
      if (node.t === "list") stamp(node.of);
      if (node.t === "union") node.options.forEach(stamp);
      if (node.t === "object") node.fields.forEach(function (field) { stamp(field.type); });
    }
    stamp(tree);
    var classes = [];
    assign(tree, rootLabel, classes);
    var flags = {};
    var rendered = classes.map(function (node) {
      return renderClass(node, mode, style, flags);
    });
    var alias = tree.t === "object" ? "" : rootLabel + " = " + renderAnnotated(tree, style, flags);
    var blocks = [];
    var imports = renderImports(flags);
    if (imports) blocks.push(imports);
    if (rendered.length) blocks.push(rendered.join("\n\n\n"));
    if (alias) blocks.push(alias);
    return blocks.join("\n\n\n") + "\n";
  }

  return { convertJsonToPython: convertJsonToPython, pascal: pascal, snake: snake };
});
