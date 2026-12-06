(function () {
  var MAX_INPUT_CHARS = 12000000;
  var input = document.getElementById("json-input");
  var pathInput = document.getElementById("path-input");
  var output = document.getElementById("json-output");
  var statusMessage = document.getElementById("status-message");
  var count = document.getElementById("match-count");
  var showPaths = document.getElementById("show-paths");
  var sampleJson = input.value;

  function showStatus(text, type) {
    statusMessage.textContent = text;
    statusMessage.className = "status" + (type ? " " + type : "");
  }

  function clearOutput() {
    output.value = "";
    count.textContent = "No matches yet";
  }

  function run() {
    if (input.value.length > MAX_INPUT_CHARS) {
      clearOutput();
      showStatus("This text is longer than 12,000,000 characters. It was not tested, and nothing was uploaded.", "error");
      return null;
    }
    if (!input.value.trim()) {
      clearOutput();
      showStatus(pathInput.value.trim() ? "Paste JSON to test this expression. Nothing was uploaded." : "", "");
      return null;
    }
    var data;
    try {
      data = JSON.parse(input.value);
    } catch (error) {
      clearOutput();
      showStatus("This JSON is not valid. " + (error && error.message ? error.message : "It could not be parsed.") + " Nothing was uploaded.", "error");
      return null;
    }
    var result = window.JSONPathTester.evaluateJsonPath(data, pathInput.value);
    if (!result.ok) {
      clearOutput();
      showStatus(result.error + " Nothing was uploaded.", "error");
      return null;
    }
    var payload = showPaths.checked ? result.matches : result.values;
    try {
      output.value = JSON.stringify(payload, null, 2);
    } catch (error) {
      clearOutput();
      showStatus("The matches could not be shown as JSON. Nothing was uploaded.", "error");
      return null;
    }
    count.textContent = result.count === 1 ? "1 match" : result.count + " matches";
    var noun = result.count === 1 ? "match" : "matches";
    showStatus("Found " + result.count + " " + noun + ". Nothing was uploaded.", "success");
    return result;
  }

  input.addEventListener("input", run);
  pathInput.addEventListener("input", run);
  showPaths.addEventListener("change", run);

  Array.prototype.forEach.call(document.querySelectorAll(".example"), function (button) {
    button.addEventListener("click", function () {
      pathInput.value = button.getAttribute("data-path") || "";
      run();
      pathInput.focus();
    });
  });

  document.getElementById("copy-btn").addEventListener("click", function () {
    var result = run();
    if (!result) return;
    var text = output.value;
    var done = function () { showStatus("Matches copied. Nothing was uploaded.", "success"); };
    var failed = function () { showStatus("Could not copy from this browser. The result is still in the matches panel. Nothing was uploaded.", "error"); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        if (fallbackCopy(text)) done();
        else failed();
      });
      return;
    }
    if (fallbackCopy(text)) done();
    else failed();
  });

  function fallbackCopy(text) {
    var helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.left = "-9999px";
    document.body.appendChild(helper);
    helper.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (error) { ok = false; }
    document.body.removeChild(helper);
    return ok;
  }

  document.getElementById("download-btn").addEventListener("click", function () {
    var result = run();
    if (!result) return;
    var blob = new Blob([output.value], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "matches.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showStatus("Downloaded matches.json. Nothing was uploaded.", "success");
  });

  document.getElementById("sample-btn").addEventListener("click", function () {
    input.value = sampleJson;
    if (!pathInput.value.trim()) pathInput.value = "$.store.book[*].author";
    run();
  });

  document.getElementById("clear-btn").addEventListener("click", function () {
    input.value = "";
    clearOutput();
    showStatus("", "");
  });

  document.getElementById("file-input").addEventListener("change", function (event) {
    var file = event.target.files && event.target.files[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_INPUT_CHARS) {
      showStatus("That file is larger than 12,000,000 bytes. It was not read, and nothing was uploaded.", "error");
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      input.value = String(reader.result || "");
      run();
    };
    reader.onerror = function () {
      showStatus("Could not read that file in this browser. Nothing was uploaded.", "error");
    };
    reader.readAsText(file);
  });

  run();
})();
