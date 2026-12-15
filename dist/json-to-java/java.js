(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.JSONForgeJava = api;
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


  var JAVA_KEYWORDS = ("abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null var record yield").split(" ");

  function camel(name) {
    var p = pascal(name);
    if (!p) return "";
    var out = p.charAt(0).toLowerCase() + p.slice(1);
    if (JAVA_KEYWORDS.indexOf(out) !== -1) out += "Value";
    return out;
  }

  var PRIMS = { int: ["int", "Integer"], long: ["long", "Long"], double: ["double", "Double"], bool: ["boolean", "Boolean"] };

  function typeName(node, flags, boxed) {
    if (node.t === "class") return node.name;
    if (node.t === "list") {
      flags.usesList = true;
      return "List<" + typeName(node.of, flags, true) + ">";
    }
    if (PRIMS[node.t]) return PRIMS[node.t][boxed ? 1 : 0];
    if (node.t === "DateTime" || node.t === "string") return "String";
    return "Object";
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

  function annotation(key, flags) {
    var quoted = JSON.stringify(String(key));
    if (flags.annotations === "gson") return "@SerializedName(" + quoted + ")";
    if (flags.annotations === "none") return "";
    return "@JsonProperty(" + quoted + ")";
  }

  function fieldsOf(node, flags) {
    var used = {};
    return node.fields.map(function (field) {
      var name = unique(camel(field.key) || "field", used);
      var boxed = field.optional || field.nullable;
      return { key: field.key, name: name, type: typeName(field.type, flags, boxed) };
    });
  }

  function cap(name) {
    return name.charAt(0).toUpperCase() + name.slice(1);
  }

  function renderClass(node, flags, nested) {
    var fields = fieldsOf(node, flags);
    var mod = nested ? "public static " : "public ";
    var pad = nested ? "    " : "";
    var lines = [];
    if (flags.style === "record") {
      var params = fields.map(function (f) {
        var a = annotation(f.key, flags);
        return pad + "    " + (a ? a + " " : "") + f.type + " " + f.name;
      });
      lines.push(pad + mod.replace("static ", "") + "record " + node.name + "(");
      lines.push(params.join(",\n"));
      lines.push(pad + ") {");
      lines.push(pad + "}");
      return lines.join("\n");
    }
    if (flags.style === "lombok") {
      lines.push(pad + "@Data");
      lines.push(pad + "@NoArgsConstructor");
    }
    lines.push(pad + mod + "class " + node.name + " {");
    fields.forEach(function (f, i) {
      if (i > 0) lines.push("");
      var a = annotation(f.key, flags);
      if (a) lines.push(pad + "    " + a);
      lines.push(pad + "    private " + f.type + " " + f.name + ";");
    });
    if (flags.style === "pojo") {
      fields.forEach(function (f) {
        var isBool = f.type === "boolean";
        var prefixed = isBool && /^is[A-Z]/.test(f.name);
        var getter = (isBool && !prefixed ? "is" : "get") + cap(f.name);
        var setter = "set" + cap(f.name);
        lines.push("");
        lines.push(pad + "    public " + f.type + " " + getter + "() {");
        lines.push(pad + "        return " + f.name + ";");
        lines.push(pad + "    }");
        lines.push("");
        lines.push(pad + "    public void " + setter + "(" + f.type + " " + f.name + ") {");
        lines.push(pad + "        this." + f.name + " = " + f.name + ";");
        lines.push(pad + "    }");
      });
    }
    lines.push(pad + "}");
    return lines.join("\n");
  }

  function convertJsonToJava(value, options) {
    var settings = options || {};
    var flags = {
      style: settings.style === "record" || settings.style === "lombok" ? settings.style : "pojo",
      annotations: settings.annotations === "gson" || settings.annotations === "none" ? settings.annotations : "jackson",
      usedClasses: {},
      classes: [],
      usesList: false
    };
    var rootName = pascal(settings.rootName || "Root") || "Root";
    var tree = infer(value);
    walk(tree, rootName, flags);
    var rootClass = flags.classes[0] && tree.t === "class" ? flags.classes[0] : null;
    var others = flags.classes.filter(function (node) { return node !== rootClass; });
    var blocks = [];
    var note = "";
    if (rootClass) {
      var body = renderClass(rootClass, flags, false);
      if (others.length) {
        var inner = others.map(function (node) { return renderClass(node, flags, true); }).join("\n\n");
        body = body.replace(/\n\}$/, "\n\n" + inner + "\n}");
        if (flags.style === "record") body = body.replace(/\) \{\n\}$/, ") {\n" + inner + "\n}");
      }
      blocks.push(body);
    } else {
      note = "// The JSON root is not an object. Deserialize it as " + typeName(tree, flags, true) + ".";
      others.forEach(function (node) { blocks.push(renderClass(node, flags, false)); });
    }
    var imports = [];
    if (flags.usesList) imports.push("import java.util.List;");
    if (flags.classes.length && flags.annotations === "jackson") imports.push("import com.fasterxml.jackson.annotation.JsonProperty;");
    if (flags.classes.length && flags.annotations === "gson") imports.push("import com.google.gson.annotations.SerializedName;");
    if (flags.classes.length && flags.style === "lombok") {
      imports.push("import lombok.Data;");
      imports.push("import lombok.NoArgsConstructor;");
    }
    var parts = [];
    if (imports.length) parts.push(imports.join("\n"));
    if (note) parts.push(note);
    parts = parts.concat(blocks);
    return parts.join("\n\n") + "\n";
  }

  return { convertJsonToJava: convertJsonToJava, pascal: pascal, camel: camel };
});
