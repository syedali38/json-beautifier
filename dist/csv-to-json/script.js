(function () {
  var MAX_INPUT_CHARS = 12000000;
  var input = document.getElementById("csv-input");
  var output = document.getElementById("json-output");
  var statusMessage = document.getElementById("status-message");
  var count = document.getElementById("preview-count");
  var marks = { auto: "auto", comma: ",", semicolon: ";", tab: "\t", pipe: "|" };

  function showStatus(text, type) {
    statusMessage.textContent = text;
    statusMessage.className = "status" + (type ? " " + type : "");
  }

  function options() {
    return {
      delimiter: marks[document.getElementById("delimiter").value] || "auto",
      headers: document.getElementById("headers-input").checked,
      inferTypes: document.getElementById("infer-input").checked,
      nestDots: document.getElementById("nest-input").checked
    };
  }

  function runConversion() {
    if (input.value.length > MAX_INPUT_CHARS) {
      output.value = "";
      count.textContent = "No rows yet";
      showStatus("This text is longer than 12,000,000 characters. It was not converted, and nothing was uploaded.", "error");
      return null;
    }
    var result = window.CSVToJSON.convertCsvToJson(input.value, options());
    if (!result.ok) {
      output.value = "";
      count.textContent = "No rows yet";
      showStatus(result.error + " Nothing was uploaded.", "error");
      return null;
    }
    output.value = result.json;
    var noun = result.rows === 1 ? "object" : "objects";
    count.textContent = result.rows + " " + noun;
    var status = "Converted " + result.rows + " " + noun + " with a " + result.delimiterLabel + " delimiter. Nothing was uploaded.";
    if (result.headerLooksLikeData) {
      status += " The first row looks like data. Turn off Header row if your file has no header.";
    }
    showStatus(status, "success");
    return result;
  }

  document.getElementById("convert-btn").addEventListener("click", runConversion);

  document.getElementById("copy-btn").addEventListener("click", function () {
    var result = runConversion();
    if (!result) return;
    var text = result.json;
    var done = function () { showStatus("JSON copied. Nothing was uploaded.", "success"); };
    var failed = function () { showStatus("Could not copy from this browser. The result is still in the JSON panel. Nothing was uploaded.", "error"); };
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
    var result = runConversion();
    if (!result) return;
    var blob = new Blob([result.json], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "converted.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showStatus("Downloaded converted.json. Nothing was uploaded.", "success");
  });

  document.getElementById("sample-btn").addEventListener("click", function () {
    input.value = "name,email,age,active,address.city\nAli,ali@example.com,30,true,Karachi\nSara,sara@example.com,27,false,Lahore\n";
    showStatus("Sample CSV loaded in this browser.", "success");
  });

  document.getElementById("clear-btn").addEventListener("click", function () {
    input.value = "";
    output.value = "";
    count.textContent = "No rows yet";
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
      showStatus("File read in this browser. Nothing was uploaded.", "success");
    };
    reader.onerror = function () {
      showStatus("Could not read that file in this browser. Nothing was uploaded.", "error");
    };
    reader.readAsText(file);
  });
})();
