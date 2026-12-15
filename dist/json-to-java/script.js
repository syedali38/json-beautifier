(function () {
  var MAX_INPUT_CHARS = 12000000;
  var input = document.getElementById("json-input");
  var output = document.getElementById("java-output");
  var rootInput = document.getElementById("root-name");
  var styleInput = document.getElementById("type-style");
  var annInput = document.getElementById("annotations");
  var modeNote = document.getElementById("mode-note");
  var statusMessage = document.getElementById("status-message");
  if (!input || !output || !styleInput) return;

  function showStatus(text, type) {
    statusMessage.textContent = text;
    statusMessage.className = "status" + (type ? " " + type : "");
  }

  function rootName() {
    return rootInput && rootInput.value.trim() ? rootInput.value.trim() : "Root";
  }

  function fileName() {
    return (window.JSONForgeJava.pascal(rootName()) || "Root") + ".java";
  }

  function note() {
    var kind = styleInput.value === "record"
      ? "Each object becomes a Java record (Java 16+). Nested types are declared inside the root record."
      : styleInput.value === "lombok"
        ? "Each object becomes a class with Lombok @Data, so getters and setters are generated at compile time."
        : "Each object becomes a POJO with private fields, getters, and setters. Nested types are static classes inside the root.";
    var ann = annInput.value === "gson"
      ? " @SerializedName keeps the original key for Gson."
      : annInput.value === "none"
        ? " No annotations are added, so field names must match the JSON keys or a naming strategy."
        : " @JsonProperty keeps the original key for Jackson.";
    modeNote.textContent = kind + ann + " Optional and null fields use wrapper types such as Integer.";
  }

  function run() {
    note();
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
    output.value = window.JSONForgeJava.convertJsonToJava(value, {
      rootName: rootName(),
      style: styleInput.value,
      annotations: annInput.value
    });
    showStatus("Java generated in this browser. Nothing was uploaded.", "success");
  }

  input.addEventListener("input", run);
  rootInput.addEventListener("input", run);
  styleInput.addEventListener("change", run);
  annInput.addEventListener("change", run);

  document.getElementById("copy-btn").addEventListener("click", function () {
    if (!output.value.trim()) {
      showStatus("Add JSON first. Nothing was uploaded.", "error");
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(output.value).then(function () {
        showStatus("Java copied. Nothing was uploaded.", "success");
      }).catch(function () {
        showStatus("Could not copy. Select the Java and press Ctrl+C. Nothing was uploaded.", "error");
      });
      return;
    }
    showStatus("Could not copy. Select the Java and press Ctrl+C. Nothing was uploaded.", "error");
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
