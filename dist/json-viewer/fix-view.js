(function (root) {
  function isAcceptedJsonFile(file) {
    var name = file && file.name ? String(file.name) : "";
    var type = file && file.type ? String(file.type) : "";
    return /\.jsonc?$/i.test(name) || type === "application/json" || type === "text/json";
  }

  function planFixView(raw, repair) {
    var source = raw == null ? "" : String(raw);
    if (!source.trim()) {
      return { ok: false, status: "Paste JSON into the editor first." };
    }
    try {
      JSON.parse(source);
      return { ok: true, alreadyValid: true, status: "JSON tree updated." };
    } catch (error) {
      var details = error && error.message ? error.message : "Unknown parsing error";
      var invalid = "Invalid JSON: " + details;
      if (!repair || typeof repair.repairJson !== "function" || typeof repair.describeFixes !== "function") {
        return { ok: false, status: invalid + " Auto-fix could not repair this JSON." };
      }
      var repaired = repair.repairJson(source);
      var changelog = repair.describeFixes(repaired.stats);
      try {
        var value = JSON.parse(repaired.text);
        return {
          ok: true,
          alreadyValid: false,
          value: value,
          text: JSON.stringify(value, null, 2),
          status: changelog ? changelog + " JSON tree updated." : "JSON tree updated."
        };
      } catch (repairError) {
        var note = changelog
          ? " Auto-fix tried: " + changelog
          : " Auto-fix could not repair this JSON.";
        return { ok: false, status: invalid + note };
      }
    }
  }

  var api = {
    isAcceptedJsonFile: isAcceptedJsonFile,
    planFixView: planFixView
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.JSONForgeViewerFix = api;
})(typeof window !== "undefined" ? window : global);
