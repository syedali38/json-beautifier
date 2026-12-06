(function () {
  var MAX_INPUT_CHARS = 12000000;
  var input = document.getElementById("json-input");
  var output = document.getElementById("py-output");
  var modeInput = document.getElementById("mode");
  var rootInput = document.getElementById("root-name");
  var nullableInput = document.getElementById("nullable");
  var modeNote = document.getElementById("mode-note");
  var statusMessage = document.getElementById("status-message");
  if (!input || !output || !modeInput) return;

  var notes = {
    pydantic: "Pydantic v2 BaseModel. Nested objects become classes. camelCase and kebab-case keys become snake_case fields with Field(alias=...). Arrays become list[T]. A class that needs an alias also sets populate_by_name.",
    dataclass: "@dataclass classes with snake_case fields. When the JSON key differs, the original key is stored in field metadata. The dataclasses module does not apply that metadata for you.",
    typeddict: "TypedDict. The key is the snake_case name, and there is no alias, so a camelCase JSON key will not match until you rename it. A key missing from some objects in an array uses NotRequired."
  };

  function showStatus(text, type) {
    statusMessage.textContent = text;
    statusMessage.className = "status" + (type ? " " + type : "");
  }

  function rootName() {
    return rootInput && rootInput.value.trim() ? rootInput.value.trim() : "RootModel";
  }

  function fileName() {
    var api = window.JSONForgePython;
    return api.snake(api.pascal(rootName())) + ".py";
  }

  function run() {
    modeNote.textContent = notes[modeInput.value] || notes.pydantic;
    if (input.value.length > MAX_INPUT_CHARS) {
      output.value = "";
      showStatus("This JSON is longer than 12,000,000 characters. Nothing was uploaded.", "error");
      return;
    }
    if (!input.value.trim()) {
      output.value = "";
      showStatus("Paste JSON to convert.", "error");
      return;
    }
    var value;
    try {
      value = JSON.parse(input.value);
    } catch (error) {
      output.value = "";
      showStatus("This JSON is not valid JSON. " + error.message + " Nothing was uploaded.", "error");
      return;
    }
    try {
      output.value = window.JSONForgePython.convertJsonToPython(value, {
        mode: modeInput.value,
        rootName: rootName(),
        nullable: nullableInput.value
      });
    } catch (error) {
      output.value = "";
      showStatus(error.message + " Nothing was uploaded.", "error");
      return;
    }
    showStatus("Python generated in this browser. Nothing was uploaded.", "success");
  }

  input.addEventListener("input", run);
  modeInput.addEventListener("change", run);
  nullableInput.addEventListener("change", run);
  rootInput.addEventListener("input", run);

  document.getElementById("copy-btn").addEventListener("click", function () {
    if (!output.value.trim()) {
      showStatus("Add JSON first. Nothing was uploaded.", "error");
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(output.value).then(function () {
        showStatus("Python copied. Nothing was uploaded.", "success");
      }).catch(function () {
        showStatus("Could not copy. Select the Python and press Ctrl+C. Nothing was uploaded.", "error");
      });
      return;
    }
    showStatus("Could not copy. Select the Python and press Ctrl+C. Nothing was uploaded.", "error");
  });

  document.getElementById("download-btn").addEventListener("click", function () {
    if (!output.value.trim()) {
      showStatus("Add JSON first. Nothing was uploaded.", "error");
      return;
    }
    var blob = new Blob([output.value], { type: "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = fileName();
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showStatus("Download started in this browser. Nothing was uploaded.", "success");
  });

  document.getElementById("clear-btn").addEventListener("click", function () {
    input.value = "";
    output.value = "";
    showStatus("Editor cleared.", "success");
    input.focus();
  });

  document.getElementById("data-file").addEventListener("change", function (event) {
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
      showStatus("File read in this browser. Nothing was uploaded.", "success");
    };
    reader.onerror = function () {
      showStatus("Could not read that file in this browser. Nothing was uploaded.", "error");
    };
    reader.readAsText(file);
  });

  run();
})();
