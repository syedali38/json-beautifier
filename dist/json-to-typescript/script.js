(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.JSONForgeTypes = api;
  if (typeof document !== "undefined") api.mount();
})(typeof window !== "undefined" ? window : global, function () {
  function pascal(name) {
    var clean = String(name || "").replace(/[^A-Za-z0-9]+/g, " ").trim();
    if (!clean) return "Value";
    var parts = clean.split(/\s+/);
    var out = "";
    for (var i = 0; i < parts.length; i += 1) {
      var part = parts[i];
      out += part.charAt(0).toUpperCase() + part.slice(1);
    }
    if (!/^[A-Za-z_$]/.test(out)) out = "Value" + out;
    return out;
  }

  function tsKey(key) {
    if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key)) return key;
    return JSON.stringify(key);
  }

  function splitUnion(type) {
    var parts = [];
    var depth = 0;
    var start = 0;
    for (var i = 0; i < type.length; i += 1) {
      var ch = type.charAt(i);
      if (ch === "(") depth += 1;
      else if (ch === ")") depth -= 1;
      else if (depth === 0 && type.substr(i, 3) === " | ") {
        parts.push(type.slice(start, i));
        start = i + 3;
        i += 2;
      }
    }
    parts.push(type.slice(start));
    return parts;
  }

  function unionType(types) {
    var seen = {};
    var list = [];
    types.forEach(function (type) {
      splitUnion(String(type)).forEach(function (part) {
        if (!part || seen[part]) return;
        seen[part] = true;
        list.push(part);
      });
    });
    var rank = { number: 1, string: 2, boolean: 3, null: 4, unknown: 5 };
    list.sort(function (a, b) {
      return (rank[a] || 10) - (rank[b] || 10) || (a < b ? -1 : a > b ? 1 : 0);
    });
    return list.join(" | ") || "unknown";
  }

  function generateTypes(value, rootName) {
    var interfaces = [];
    var used = {};
    function alloc(base) {
      var name = pascal(base);
      var candidate = name;
      var n = 2;
      while (used[candidate]) {
        candidate = name + n;
        n += 1;
      }
      used[candidate] = true;
      return candidate;
    }
    function primitive(item) {
      if (item === null) return "null";
      var kind = typeof item;
      if (kind === "string" || kind === "number" || kind === "boolean") return kind;
      return null;
    }
    function fromValue(item, hint) {
      var simple = primitive(item);
      if (simple) return simple;
      if (Array.isArray(item)) return fromArray(item, hint);
      if (item && typeof item === "object") return fromObject(item, hint);
      return "unknown";
    }
    function emitObject(hint, fields) {
      var name = alloc(hint);
      var rendered = fields.map(function (field) {
        var types = field.values.map(function (item) {
          return fromValue(item, name + pascal(field.key));
        });
        return { key: field.key, optional: field.optional, type: unionType(types) };
      });
      interfaces.push({ name: name, fields: rendered });
      return name;
    }
    function fromObject(obj, hint) {
      var fields = Object.keys(obj).map(function (key) {
        return { key: key, values: [obj[key]], optional: false };
      });
      return emitObject(hint, fields);
    }
    function fromArray(arr, hint) {
      if (!arr.length) return "unknown[]";
      var allObjects = arr.every(function (item) {
        return item !== null && typeof item === "object" && !Array.isArray(item);
      });
      var element;
      if (allObjects) {
        var total = arr.length;
        var map = {};
        var order = [];
        arr.forEach(function (obj) {
          Object.keys(obj).forEach(function (key) {
            if (!map[key]) {
              map[key] = [];
              order.push(key);
            }
            map[key].push(obj[key]);
          });
        });
        var fields = order.map(function (key) {
          return { key: key, values: map[key], optional: map[key].length < total };
        });
        element = emitObject(hint + "Item", fields);
      } else {
        element = unionType(arr.map(function (item) { return fromValue(item, hint + "Item"); }));
      }
      if (element.indexOf(" | ") !== -1) return "(" + element + ")[]";
      return element + "[]";
    }
    var root = fromValue(value, rootName || "Root");
    return { root: root, interfaces: interfaces };
  }

  function zodOf(type, optional) {
    var base;
    var parts = splitUnion(type);
    if (parts.length > 1) {
      base = "z.union([" + parts.map(function (part) { return zodOf(part, false); }).join(", ") + "])";
    } else if (type.slice(-2) === "[]") {
      var inner = type.slice(0, -2);
      if (inner.charAt(0) === "(" && inner.charAt(inner.length - 1) === ")") inner = inner.slice(1, -1);
      base = "z.array(" + zodOf(inner, false) + ")";
    } else if (type === "string" || type === "number" || type === "boolean" || type === "null" || type === "unknown") {
      base = "z." + type + "()";
    } else {
      base = type + "Schema";
    }
    if (optional) base += ".optional()";
    return base;
  }

  function renderOutput(generated, rootName, withZod, withInterfaces, withInfer) {
    if (withInterfaces === undefined) withInterfaces = true;
    var lines = [];
    var emitInfer = !!(withZod && withInfer && !withInterfaces);
    function pushInfer(typeName, schemaName) {
      if (!emitInfer) return;
      lines.push("export type " + typeName + " = z.infer<typeof " + schemaName + ">;");
      lines.push("");
    }
    if (withZod) lines.push('import { z } from "zod";', "");
    if (withInterfaces) {
      generated.interfaces.forEach(function (entry) {
        lines.push("export interface " + entry.name + " {");
        if (!entry.fields.length) lines.push("");
        entry.fields.forEach(function (field) {
          lines.push("  " + tsKey(field.key) + (field.optional ? "?" : "") + ": " + field.type + ";");
        });
        lines.push("}");
        lines.push("");
      });
      if (generated.root !== rootName) {
        lines.push("export type " + rootName + " = " + generated.root + ";");
        lines.push("");
      }
    }
    if (withZod) {
      generated.interfaces.forEach(function (entry) {
        lines.push("export const " + entry.name + "Schema = z.object({");
        entry.fields.forEach(function (field) {
          lines.push("  " + JSON.stringify(field.key) + ": " + zodOf(field.type, field.optional) + ",");
        });
        lines.push("});");
        lines.push("");
        pushInfer(entry.name, entry.name + "Schema");
      });
      if (generated.root !== rootName) {
        lines.push("export const " + rootName + "Schema = " + zodOf(generated.root, false) + ";");
        lines.push("");
        pushInfer(rootName, rootName + "Schema");
      }
    }
    return lines.join("\n").replace(/\n+$/, "\n");
  }

  function downloadFileName(mode) {
    return mode && mode.zod && !mode.interfaces ? "schema.ts" : "types.ts";
  }

  function mount() {
    var editor = document.getElementById("json-input");
    var output = document.getElementById("ts-output");
    var button = document.getElementById("generate-btn");
    var copyButton = document.getElementById("copy-btn");
    var downloadButton = document.getElementById("download-btn");
    var clearButton = document.getElementById("clear-btn");
    var nameInput = document.getElementById("root-name");
    var zodBox = document.getElementById("zod-output");
    var interfacesBox = document.getElementById("ts-output-toggle");
    var inferBox = document.getElementById("zod-infer");
    var statusMessage = document.getElementById("status-message");
    if (!editor || !output || !button) return;

    function outputMode() {
      return {
        zod: !!(zodBox && zodBox.checked),
        interfaces: interfacesBox ? interfacesBox.checked : true,
        infer: !!(inferBox && inferBox.checked)
      };
    }

    function syncInferBox() {
      if (!inferBox) return;
      var zodOn = !!(zodBox && zodBox.checked);
      var interfacesOn = !!(interfacesBox && interfacesBox.checked);
      inferBox.disabled = !zodOn || interfacesOn;
      if (!zodOn) inferBox.title = "Turn on Zod schema to add z.infer types.";
      else if (interfacesOn) inferBox.title = "z.infer types use the same names as the TypeScript interfaces, so they are left out while that option is on.";
      else inferBox.title = "Append export type Name = z.infer<typeof NameSchema> for each schema.";
    }

    function outputLabel(mode) {
      if (mode.zod && mode.interfaces) return "Zod schema and TypeScript";
      if (mode.zod && mode.infer) return "Zod schema and inferred types";
      if (mode.zod) return "Zod schema";
      return "TypeScript";
    }

    function showStatus(text, type) {
      statusMessage.textContent = text;
      statusMessage.className = "status" + (type ? " " + type : "");
    }

    function rootName() {
      var name = pascal(nameInput && nameInput.value ? nameInput.value : "Root");
      return name || "Root";
    }

    function generate() {
      var raw = editor.value;
      if (!raw.trim()) {
        output.value = "";
        showStatus("Paste JSON first.", "error");
        return;
      }
      var value;
      try {
        value = JSON.parse(raw);
      } catch (error) {
        output.value = "";
        var loc = window.JSONForgeRepair ? window.JSONForgeRepair.locateError(raw, error) : null;
        var where = loc && loc.line ? " at line " + loc.line + ", column " + loc.column : "";
        var details = loc && loc.message ? loc.message : "Unknown parsing error";
        showStatus("Invalid JSON" + where + ": " + details, "error");
        return;
      }
      var mode = outputMode();
      if (!mode.zod && !mode.interfaces) {
        output.value = "";
        showStatus("Choose Zod schema, TypeScript interfaces, or both.", "error");
        return;
      }
      var name = rootName();
      output.value = renderOutput(generateTypes(value, name), name, mode.zod, mode.interfaces, mode.infer);
      var skipped = mode.zod && mode.interfaces && mode.infer
        ? " z.infer types were left out so they do not reuse the interface names."
        : "";
      showStatus(outputLabel(mode) + " generated in this browser." + skipped + " Nothing was uploaded.", "success");
    }

    syncInferBox();
    if (zodBox) zodBox.addEventListener("change", syncInferBox);
    if (interfacesBox) interfacesBox.addEventListener("change", syncInferBox);
    button.addEventListener("click", generate);
    if (copyButton) {
      copyButton.addEventListener("click", function () {
        if (!output.value.trim()) {
          showStatus("Generate the schema first.", "error");
          return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(output.value).then(function () {
            showStatus(outputLabel(outputMode()) + " copied to clipboard.", "success");
          }).catch(function () {
            showStatus("Could not copy. Select the result and press Ctrl+C (or Cmd+C on Mac).", "error");
          });
          return;
        }
        showStatus("Could not copy. Select the result and press Ctrl+C (or Cmd+C on Mac).", "error");
      });
    }
    if (downloadButton) {
      downloadButton.addEventListener("click", function () {
        if (!output.value.trim()) {
          showStatus("Generate the schema first.", "error");
          return;
        }
        var mode = outputMode();
        var blob = new Blob([output.value], { type: "text/plain;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = url;
        link.download = downloadFileName(mode);
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        showStatus("Download started in this browser. Nothing was uploaded.", "success");
      });
    }
    if (clearButton) {
      clearButton.addEventListener("click", function () {
        editor.value = "";
        output.value = "";
        showStatus("Editor cleared.", "success");
        editor.focus();
      });
    }
    document.addEventListener("keydown", function (event) {
      if (!(event.ctrlKey || event.metaKey) || event.key !== "Enter") return;
      if (event.target !== editor) return;
      event.preventDefault();
      generate();
    });
  }

  return { generateTypes: generateTypes, renderOutput: renderOutput, downloadFileName: downloadFileName, mount: mount };
});
