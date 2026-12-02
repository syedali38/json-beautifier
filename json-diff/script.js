(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.JSONForgeDiff = api;
  if (typeof document !== "undefined") api.mount();
})(typeof window !== "undefined" ? window : global, function () {
  var MAX_DIFFS = 400;
  var MAX_NODES = 20000;

  function isObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function joinPath(parent, key) {
    if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key)) return parent + "." + key;
    return parent + "[" + JSON.stringify(key) + "]";
  }

  function sameKeySet(a, b) {
    if (a.length !== b.length) return false;
    var seen = {};
    for (var i = 0; i < a.length; i += 1) seen[a[i]] = true;
    for (var j = 0; j < b.length; j += 1) if (!seen[b[j]]) return false;
    return true;
  }

  function sameOrder(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
    return true;
  }

  function preview(value) {
    var text;
    try {
      text = JSON.stringify(value);
    } catch (error) {
      text = String(value);
    }
    if (text.length > 180) return text.slice(0, 177) + "...";
    return text;
  }

  function compareValues(a, b, ignoreKeyOrder) {
    var out = [];
    var state = { nodes: 0, capped: false };
    function compare(left, right, path) {
      if (out.length >= MAX_DIFFS || state.nodes > MAX_NODES) {
        state.capped = true;
        return;
      }
      state.nodes += 1;
      if (Array.isArray(left) || Array.isArray(right)) {
        if (!(Array.isArray(left) && Array.isArray(right))) {
          out.push({ type: "modified", path: path, before: left, after: right });
          return;
        }
        var length = Math.max(left.length, right.length);
        for (var i = 0; i < length; i += 1) {
          var itemPath = path + "[" + i + "]";
          if (i >= left.length) out.push({ type: "added", path: itemPath, value: right[i] });
          else if (i >= right.length) out.push({ type: "removed", path: itemPath, value: left[i] });
          else compare(left[i], right[i], itemPath);
        }
        return;
      }
      if (isObject(left) && isObject(right)) {
        var leftKeys = Object.keys(left);
        var rightKeys = Object.keys(right);
        var seen = {};
        for (var k = 0; k < leftKeys.length; k += 1) {
          var key = leftKeys[k];
          seen[key] = true;
          var child = joinPath(path, key);
          if (!Object.prototype.hasOwnProperty.call(right, key)) {
            out.push({ type: "removed", path: child, value: left[key] });
          } else {
            compare(left[key], right[key], child);
          }
        }
        for (var r = 0; r < rightKeys.length; r += 1) {
          if (seen[rightKeys[r]]) continue;
          out.push({ type: "added", path: joinPath(path, rightKeys[r]), value: right[rightKeys[r]] });
        }
        if (!ignoreKeyOrder && sameKeySet(leftKeys, rightKeys) && !sameOrder(leftKeys, rightKeys)) {
          out.push({ type: "modified", path: path, order: true, before: leftKeys, after: rightKeys });
        }
        return;
      }
      if (!Object.is(left, right)) {
        out.push({ type: "modified", path: path, before: left, after: right });
      }
    }
    compare(a, b, "$");
    return { changes: out, capped: state.capped };
  }

  function mount() {
    var original = document.getElementById("json-original");
    var modified = document.getElementById("json-modified");
    var button = document.getElementById("compare-btn");
    var clearButton = document.getElementById("clear-btn");
    var sampleButton = document.getElementById("sample-btn");
    var orderBox = document.getElementById("ignore-order");
    var list = document.getElementById("diff-output");
    var statusMessage = document.getElementById("status-message");
    if (!original || !modified || !button || !list) return;

    function showStatus(text, type) {
      statusMessage.textContent = text;
      statusMessage.className = "status" + (type ? " " + type : "");
    }

    function parsePane(el, label) {
      var raw = el.value;
      if (!raw.trim()) return { ok: false, message: "Paste JSON into " + label + "." };
      try {
        return { ok: true, value: JSON.parse(raw) };
      } catch (error) {
        var loc = window.JSONForgeRepair ? window.JSONForgeRepair.locateError(raw, error) : null;
        var where = loc && loc.line ? " at line " + loc.line + ", column " + loc.column : "";
        var details = loc && loc.message ? loc.message : "Unknown parsing error";
        return { ok: false, message: label + " is invalid JSON" + where + ": " + details };
      }
    }

    function render(result) {
      list.replaceChildren();
      if (!result.changes.length) {
        var same = document.createElement("li");
        same.className = "diff-added";
        same.textContent = "No differences. These JSON values match.";
        list.appendChild(same);
        return;
      }
      result.changes.forEach(function (change) {
        var item = document.createElement("li");
        item.className = "diff-" + change.type;
        if (change.type === "added") item.textContent = "Added " + change.path + ": " + preview(change.value);
        else if (change.type === "removed") item.textContent = "Removed " + change.path + ": " + preview(change.value);
        else if (change.order) item.textContent = "Key order differs at " + change.path;
        else item.textContent = "Modified " + change.path + ": " + preview(change.before) + " → " + preview(change.after);
        list.appendChild(item);
      });
    }

    function compare() {
      var left = parsePane(original, "Original JSON");
      if (!left.ok) {
        list.replaceChildren();
        showStatus(left.message, "error");
        return;
      }
      var right = parsePane(modified, "Modified JSON");
      if (!right.ok) {
        list.replaceChildren();
        showStatus(right.message, "error");
        return;
      }
      var result = compareValues(left.value, right.value, !orderBox || orderBox.checked);
      render(result);
      var noun = result.changes.length === 1 ? "difference" : "differences";
      var message = result.changes.length
        ? "Found " + result.changes.length + " " + noun + "."
        : "No differences. These JSON values match.";
      if (result.capped) message += " Comparison stopped early because the JSON is very large.";
      showStatus(message + " Nothing was uploaded.", result.changes.length ? "success" : "success");
    }

    button.addEventListener("click", compare);
    if (clearButton) {
      clearButton.addEventListener("click", function () {
        original.value = "";
        modified.value = "";
        list.replaceChildren();
        showStatus("Both editors cleared.", "success");
        original.focus();
      });
    }
    if (sampleButton) {
      sampleButton.addEventListener("click", function () {
        original.value = '{\n  "name": "Ada",\n  "role": "dev"\n}';
        modified.value = '{\n  "role": "admin",\n  "name": "Ada",\n  "city": "Quetta"\n}';
        compare();
      });
    }

    var MAX_FILE_BYTES = 10 * 1024 * 1024;

    function readJsonFile(file, textarea) {
      if (!file || !textarea) return;
      var name = file.name || "file";
      var type = file.type || "";
      var isJson = /\.json$/i.test(name) || type === "application/json" || type === "text/json";
      if (!isJson) {
        showStatus("Choose a .json file. Nothing was uploaded.", "error");
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        showStatus("That file is larger than 10 MB. Nothing was uploaded.", "error");
        return;
      }
      if (file.size === 0) {
        showStatus("That file is empty. Nothing was uploaded.", "error");
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        textarea.value = String(reader.result || "");
        showStatus("Loaded " + name + " in this browser. Nothing was uploaded.", "success");
      };
      reader.onerror = function () {
        showStatus("Could not read that file in this browser. Nothing was uploaded.", "error");
      };
      reader.readAsText(file);
    }

    function bindFile(input, textarea) {
      if (!input || !textarea) return;
      input.addEventListener("change", function () {
        var file = input.files && input.files[0];
        input.value = "";
        if (file) readJsonFile(file, textarea);
      });
      ["dragenter", "dragover"].forEach(function (type) {
        textarea.addEventListener(type, function (event) {
          event.preventDefault();
          textarea.classList.add("dragover");
        });
      });
      textarea.addEventListener("dragleave", function () {
        textarea.classList.remove("dragover");
      });
      textarea.addEventListener("drop", function (event) {
        event.preventDefault();
        textarea.classList.remove("dragover");
        var file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
        if (file) readJsonFile(file, textarea);
      });
    }

    bindFile(document.getElementById("file-original"), original);
    bindFile(document.getElementById("file-modified"), modified);

    var downloadButton = document.getElementById("download-diff");
    if (downloadButton) {
      downloadButton.addEventListener("click", function () {
        if (!list.children.length) {
          showStatus("Compare the two JSON values before downloading a report.", "error");
          return;
        }
        var text = Array.prototype.map.call(list.children, function (item) {
          return item.textContent;
        }).join("\n") + "\n";
        var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = url;
        link.download = "json-diff-report.txt";
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        showStatus("Diff report downloaded from this browser. Nothing was uploaded.", "success");
      });
    }
    document.addEventListener("keydown", function (event) {
      if (!(event.ctrlKey || event.metaKey) || event.key !== "Enter") return;
      if (event.target !== original && event.target !== modified) return;
      event.preventDefault();
      compare();
    });
  }

  return { compareValues: compareValues, mount: mount };
});
