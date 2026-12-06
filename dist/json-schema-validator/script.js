(function () {
  var MAX_INPUT_CHARS = 12000000;
  var dataInput = document.getElementById("json-input");
  var schemaInput = document.getElementById("schema-input");
  var draftInput = document.getElementById("draft");
  var draftNote = document.getElementById("draft-note");
  var banner = document.getElementById("result-banner");
  var statusMessage = document.getElementById("status-message");
  var sampleSchema = {
    type: "object",
    required: ["user"],
    properties: {
      user: {
        type: "object",
        required: ["email", "age"],
        properties: {
          email: { type: "string", format: "email" },
          age: { type: "integer", minimum: 0, maximum: 120 }
        },
        additionalProperties: false
      }
    }
  };
  var samples = {
    valid: { user: { email: "ada@example.com", age: 36 } },
    invalid: { user: { age: "thirty" } }
  };

  function showStatus(text, type) {
    statusMessage.textContent = text;
    statusMessage.className = "status" + (type ? " " + type : "");
  }

  function showDraft() {
    var info = window.JSONSchemaValidator.draftInfo(draftInput.value);
    draftNote.textContent = info ? info.note : "";
  }

  function addText(parent, className, text) {
    var node = document.createElement(className === "code" ? "code" : "p");
    if (className !== "code") node.className = className;
    node.textContent = text;
    parent.appendChild(node);
    return node;
  }

  function render(result) {
    banner.textContent = "";
    banner.className = "banner";
    if (!result) {
      banner.hidden = true;
      return;
    }
    banner.hidden = false;
    if (!result.ok) {
      banner.classList.add("fail");
      addText(banner, "banner-title", "Cannot validate");
      addText(banner, "banner-reason", result.error + " Nothing was uploaded.");
      return;
    }
    if (result.valid) {
      banner.classList.add("pass");
      addText(banner, "banner-title", "Valid against " + result.draft + ". No errors. Nothing was uploaded.");
      return;
    }
    banner.classList.add("fail");
    addText(banner, "banner-title", result.errors.length === 1 ? "1 error against " + result.draft + "." : result.errors.length + " errors against " + result.draft + ".");
    var list = document.createElement("ul");
    list.className = "error-list";
    result.errors.forEach(function (error) {
      var item = document.createElement("li");
      var path = document.createElement("code");
      path.textContent = error.instancePath;
      var keyword = document.createElement("code");
      keyword.textContent = error.keyword;
      var reason = document.createElement("span");
      reason.textContent = error.message;
      item.appendChild(path);
      item.appendChild(keyword);
      item.appendChild(reason);
      list.appendChild(item);
    });
    banner.appendChild(list);
  }

  function run() {
    if (dataInput.value.length > MAX_INPUT_CHARS || schemaInput.value.length > MAX_INPUT_CHARS) {
      render({ ok: false, error: "This text is longer than 12,000,000 characters." });
      return null;
    }
    var result = window.JSONSchemaValidator.validateDocument(dataInput.value, schemaInput.value, draftInput.value);
    render(result);
    return result;
  }

  function loadSample(kind) {
    draftInput.value = "draft-07";
    dataInput.value = JSON.stringify(samples[kind], null, 2);
    schemaInput.value = JSON.stringify(sampleSchema, null, 2);
    showDraft();
    run();
    showStatus(kind === "valid" ? "Loaded the valid sample in this browser." : "Loaded the invalid sample in this browser.", "success");
  }

  dataInput.addEventListener("input", run);
  schemaInput.addEventListener("input", run);
  draftInput.addEventListener("change", function () {
    showDraft();
    run();
  });
  document.getElementById("valid-sample").addEventListener("click", function () { loadSample("valid"); });
  document.getElementById("invalid-sample").addEventListener("click", function () { loadSample("invalid"); });

  function readFile(input, file) {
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
  }

  document.getElementById("data-file").addEventListener("change", function (event) {
    var file = event.target.files && event.target.files[0];
    event.target.value = "";
    readFile(dataInput, file);
  });
  document.getElementById("schema-file").addEventListener("change", function (event) {
    var file = event.target.files && event.target.files[0];
    event.target.value = "";
    readFile(schemaInput, file);
  });

  showDraft();
  if (!dataInput.value.trim() && !schemaInput.value.trim()) loadSample("valid");
  else run();
})();
