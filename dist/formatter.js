(function () {
  var root = document.querySelector("[data-formatter]");
  if (!root) return;

  var editor = document.getElementById("json-input");
  var output = document.getElementById("json-output");
  var statusMessage = document.getElementById("status-message");
  var beautifyButton = document.getElementById("beautify-btn");
  var minifyButton = document.getElementById("minify-btn");
  var copyButton = document.getElementById("copy-btn");
  var validateButton = document.getElementById("validate-btn");
  var clearButton = document.getElementById("clear-btn");
  var fixButton = document.getElementById("fix-btn");
  var downloadButton = document.getElementById("download-btn");
  var fileInput = document.getElementById("file-input");
  var indentSelect = document.getElementById("indent-mode");
  var sampleButton = document.getElementById("sample-btn");
  var sampleJson = document.getElementById("sample-json");
  var toast = document.getElementById("fix-toast");
  var statsCaption = document.getElementById("stats-caption");
  var statSize = document.getElementById("stat-size");
  var statLines = document.getElementById("stat-lines");
  var statKeys = document.getElementById("stat-keys");
  var statDepth = document.getElementById("stat-depth");
  var repair = window.JSONForgeRepair;
  var statsTimer = 0;
  var toastTimer = 0;
  var MAX_FILE_BYTES = 10 * 1024 * 1024;

  function showStatus(text, type) {
    if (!statusMessage) return;
    statusMessage.textContent = text;
    statusMessage.className = "status" + (type ? " " + type : "");
  }

  function showToast(text) {
    if (!toast) return;
    toast.hidden = false;
    toast.textContent = text;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.hidden = true;
    }, 6000);
  }

  function hideToast() {
    if (!toast) return;
    toast.hidden = true;
    window.clearTimeout(toastTimer);
  }

  function currentIndent() {
    if (!indentSelect) return 2;
    if (indentSelect.value === "tab") return "\t";
    if (indentSelect.value === "4") return 4;
    return 2;
  }

  function countLines(text) {
    if (!text) return 0;
    var total = 1;
    for (var i = 0; i < text.length; i += 1) {
      if (text.charCodeAt(i) === 10) total += 1;
    }
    return total;
  }

  function byteLength(text) {
    if (!text) return 0;
    if (window.TextEncoder) return new TextEncoder().encode(text).length;
    return text.length;
  }

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + " B";
    var kb = bytes / 1024;
    if (kb < 1024) {
      var rounded = Math.round(kb * 10) / 10;
      return rounded + " KB";
    }
    return Math.round((kb / 1024) * 10) / 10 + " MB";
  }

  function measure(value) {
    var keys = 0;
    var depth = 0;
    var nodes = 0;
    var capped = false;
    function walk(node, level) {
      if (capped || node === null || typeof node !== "object") return;
      nodes += 1;
      if (nodes > 100000) {
        capped = true;
        return;
      }
      if (level > depth) depth = level;
      if (Array.isArray(node)) {
        for (var i = 0; i < node.length; i += 1) walk(node[i], level + 1);
        return;
      }
      var names = Object.keys(node);
      keys += names.length;
      for (var j = 0; j < names.length; j += 1) walk(node[names[j]], level + 1);
    }
    walk(value, 1);
    return { keys: capped ? String(keys) + "+" : String(keys), depth: String(depth) };
  }

  function updateStats() {
    if (!statSize) return;
    var source = output && output.value ? output.value : editor.value;
    if (statsCaption) statsCaption.textContent = output && output.value ? "Result" : "Input";
    statSize.textContent = formatSize(byteLength(source));
    statLines.textContent = String(countLines(source));
    window.clearTimeout(statsTimer);
    statsTimer = window.setTimeout(function () {
      if (!source.trim()) {
        statKeys.textContent = "0";
        statDepth.textContent = "0";
        return;
      }
      try {
        var measured = measure(JSON.parse(source));
        statKeys.textContent = measured.keys;
        statDepth.textContent = measured.depth;
      } catch (error) {
        statKeys.textContent = "-";
        statDepth.textContent = "-";
      }
    }, 120);
    updateSavings();
  }

  function updateSavings() {
    var savings = document.getElementById("minify-savings");
    if (!savings) return;
    var before = byteLength(editor.value);
    var afterText = output && output.value ? output.value : "";
    if (!afterText) {
      savings.textContent = before
        ? "Input is " + before + " bytes. Choose Minify JSON to measure the result."
        : "Paste JSON and choose Minify JSON to see the byte change.";
      return;
    }
    var after = byteLength(afterText);
    var saved = before - after;
    var pct = before === 0 ? 0 : Math.round((Math.abs(saved) / before) * 1000) / 10;
    var direction = saved > 0 ? "smaller" : saved < 0 ? "larger" : "unchanged";
    savings.textContent = "Input " + before + " bytes. Result " + after + " bytes. The result is " + direction + " by " + Math.abs(saved) + " bytes (" + pct + "%).";
  }

  function focusLine(line) {
    if (!line) return;
    var text = editor.value;
    var current = 1;
    var start = 0;
    for (var i = 0; i < text.length && current < line; i += 1) {
      if (text.charCodeAt(i) === 10) {
        current += 1;
        start = i + 1;
      }
    }
    var end = text.indexOf("\n", start);
    if (end === -1) end = text.length;
    editor.focus();
    editor.setSelectionRange(start, end);
  }

  function reportInvalid(raw, error) {
    var loc = repair ? repair.locateError(raw, error) : { line: null, column: null, message: error && error.message ? error.message : "Unknown parsing error" };
    var where = loc.line ? " at line " + loc.line + ", column " + loc.column : "";
    editor.classList.add("editor-error");
    if (loc.line) focusLine(loc.line);
    showStatus("Invalid JSON" + where + ": " + loc.message, "error");
  }

  function parseEditor() {
    var raw = editor.value;
    if (!raw.trim()) return { ok: false, empty: true, raw: raw };
    try {
      return { ok: true, empty: false, raw: raw, value: JSON.parse(raw) };
    } catch (error) {
      return { ok: false, empty: false, raw: raw, error: error };
    }
  }

  function sortValue(value) {
    var control = root.querySelector("#sort-order");
    if (!control || value === null || typeof value !== "object") return value;
    var direction = control.value === "za" ? -1 : 1;

    function walk(node) {
      if (Array.isArray(node)) return node.map(walk);
      if (!node || typeof node !== "object") return node;
      var keys = Object.keys(node).sort(function (a, b) {
        if (a < b) return -direction;
        if (a > b) return direction;
        return 0;
      });
      var sorted = {};
      keys.forEach(function (key) {
        sorted[key] = walk(node[key]);
      });
      return sorted;
    }

    return walk(value);
  }

  function writeOutput(value, message) {
    output.value = JSON.stringify(sortValue(value), null, currentIndent());
    editor.classList.remove("editor-error");
    showStatus(message, "success");
    updateStats();
  }

  function beautify() {
    hideToast();
    var parsed = parseEditor();
    if (parsed.empty) {
      output.value = "";
      showStatus("Please paste some JSON first.", "error");
      updateStats();
      return;
    }
    if (!parsed.ok) {
      output.value = "";
      reportInvalid(parsed.raw, parsed.error);
      updateStats();
      return;
    }
    writeOutput(parsed.value, root.querySelector("#sort-order") ? "JSON keys sorted in this browser. Nothing was uploaded." : "JSON beautified successfully.");
  }

  function minify() {
    hideToast();
    var parsed = parseEditor();
    if (parsed.empty) {
      output.value = "";
      showStatus("Please paste some JSON first.", "error");
      updateStats();
      return;
    }
    if (!parsed.ok) {
      output.value = "";
      reportInvalid(parsed.raw, parsed.error);
      updateStats();
      return;
    }
    output.value = JSON.stringify(sortValue(parsed.value));
    editor.classList.remove("editor-error");
    showStatus("JSON minified successfully.", "success");
    updateStats();
  }

  function autoFix() {
    var parsed = parseEditor();
    if (parsed.empty) {
      showStatus("Please paste some JSON first.", "error");
      return;
    }
    if (parsed.ok) {
      writeOutput(parsed.value, "No common errors found. JSON is already valid.");
      showToast("No common errors found. JSON is already valid.");
      return;
    }
    if (!repair) {
      reportInvalid(parsed.raw, parsed.error);
      return;
    }
    var repaired = repair.repairJson(parsed.raw);
    var changelog = repair.describeFixes(repaired.stats);
    try {
      var value = JSON.parse(repaired.text);
      output.value = JSON.stringify(sortValue(value), null, currentIndent());
      editor.classList.remove("editor-error");
      var message = changelog || "JSON repaired.";
      showStatus(message, "success");
      showToast(message);
      updateStats();
    } catch (error) {
      output.value = "";
      reportInvalid(parsed.raw, parsed.error);
      if (changelog) {
        showStatus(statusMessage.textContent + " Auto-fix tried: " + changelog, "error");
      } else {
        showStatus(statusMessage.textContent + " Auto-fix could not repair this JSON.", "error");
      }
      updateStats();
    }
  }

  function copyUsingTextareaSelection() {
    output.focus();
    output.select();
    try {
      return document.execCommand("copy");
    } catch (error) {
      return false;
    }
  }

  function copyResult() {
    var resultText = output.value;
    if (!resultText.trim()) {
      showStatus("Beautify, minify, or auto-fix JSON first.", "error");
      return;
    }
    function done(ok) {
      if (ok) showStatus("JSON copied to clipboard.", "success");
      else {
        showStatus(
          "Could not copy JSON. Your browser blocked clipboard access. Select the text and press Ctrl+C (or Cmd+C on Mac).",
          "error"
        );
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(resultText).then(function () {
        done(true);
      }).catch(function () {
        done(copyUsingTextareaSelection());
      });
      return;
    }
    done(copyUsingTextareaSelection());
  }

  function downloadResult() {
    var resultText = output.value;
    if (!resultText.trim()) {
      showStatus("Beautify, minify, or auto-fix JSON first.", "error");
      return;
    }
    var blob = new Blob([resultText], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "formatted.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showStatus("Download started in this browser. Nothing was uploaded.", "success");
  }

  function loadFile(file) {
    if (!file) return;
    var name = file.name || "file";
    var type = file.type || "";
    var isJson = /\.jsonc?$/i.test(name) || type === "application/json" || type === "text/json";
    if (!isJson) {
      showStatus("Choose a .json or .jsonc file. Nothing was uploaded.", "error");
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
      editor.value = String(reader.result || "");
      if (fileInput) fileInput.value = "";
      editor.dispatchEvent(new Event("input", { bubbles: true }));
      showStatus("Loaded " + name + " in this browser. Nothing was uploaded.", "success");
    };
    reader.onerror = function () {
      showStatus("Could not read that file in this browser. Nothing was uploaded.", "error");
    };
    reader.readAsText(file);
  }

  if (beautifyButton) beautifyButton.addEventListener("click", beautify);
  if (minifyButton) minifyButton.addEventListener("click", minify);
  if (fixButton) fixButton.addEventListener("click", autoFix);
  if (copyButton) copyButton.addEventListener("click", copyResult);
  if (downloadButton) downloadButton.addEventListener("click", downloadResult);

  function validate() {
    hideToast();
    var parsed = parseEditor();
    if (parsed.empty) {
      showStatus("Please enter JSON to validate.", "error");
      return;
    }
    if (!parsed.ok) {
      reportInvalid(parsed.raw, parsed.error);
      return;
    }
    editor.classList.remove("editor-error");
    showStatus("Valid JSON. No errors found.", "success");
  }

  if (validateButton) validateButton.addEventListener("click", validate);

  if (clearButton) {
    clearButton.addEventListener("click", function () {
      editor.value = "";
      output.value = "";
      if (fileInput) fileInput.value = "";
      editor.classList.remove("editor-error");
      hideToast();
      showStatus("Editor cleared.", "success");
      updateStats();
      editor.focus();
    });
  }

  if (fileInput) {
    fileInput.addEventListener("change", function () {
      var file = fileInput.files && fileInput.files[0];
      if (file) loadFile(file);
    });
  }

  ["dragenter", "dragover"].forEach(function (type) {
    editor.addEventListener(type, function (event) {
      event.preventDefault();
      editor.classList.add("dragover");
    });
  });
  editor.addEventListener("dragleave", function () {
    editor.classList.remove("dragover");
  });
  editor.addEventListener("drop", function (event) {
    event.preventDefault();
    editor.classList.remove("dragover");
    var file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    if (file) loadFile(file);
  });

  editor.addEventListener("input", function () {
    if (output.value) output.value = "";
    editor.classList.remove("editor-error");
    if (output.value === "" && statusMessage && statusMessage.textContent && document.activeElement === editor) {
      showStatus("", "");
    }
    updateStats();
  });

  if (indentSelect) {
    indentSelect.addEventListener("change", function () {
      var parsed = parseEditor();
      if (!parsed.ok) return;
      writeOutput(parsed.value, "Indentation updated.");
    });
  }

  var sortOrder = root.querySelector("#sort-order");
  if (sortOrder) {
    sortOrder.addEventListener("change", function () {
      var parsed = parseEditor();
      if (!parsed.ok) return;
      writeOutput(parsed.value, "JSON keys sorted in this browser. Nothing was uploaded.");
    });
  }

  if (sampleButton && sampleJson) {
    sampleButton.addEventListener("click", function () {
      editor.value = sampleJson.value;
      editor.dispatchEvent(new Event("input", { bubbles: true }));
      showStatus("Example loaded in this browser.", "success");
    });
  }

  var preset = root.getAttribute("data-preset");
  if (preset === "validate" && validateButton) {
    if (beautifyButton) {
      beautifyButton.classList.remove("btn-primary");
      beautifyButton.classList.add("btn-secondary");
    }
    validateButton.classList.remove("btn-secondary");
    validateButton.classList.add("btn-primary");
  }
  if (preset === "minify" && minifyButton) {
    if (beautifyButton) {
      beautifyButton.classList.remove("btn-primary");
      beautifyButton.classList.add("btn-secondary");
    }
    minifyButton.classList.remove("btn-secondary");
    minifyButton.classList.add("btn-primary");
  }

  document.addEventListener("keydown", function (event) {
    if (!(event.ctrlKey || event.metaKey) || event.key !== "Enter") return;
    event.preventDefault();
    if (root.getAttribute("data-primary-action") === "fix") autoFix();
    else if (preset === "minify") minify();
    else if (preset === "validate") validate();
    else beautify();
  });

  updateStats();
})();
