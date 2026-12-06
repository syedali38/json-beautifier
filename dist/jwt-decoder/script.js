(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.JSONForgeJwt = api;
  if (typeof document !== "undefined") api.mount();
})(typeof window !== "undefined" ? window : global, function () {
  function decodeBase64Url(input) {
    var text = String(input || "").replace(/-/g, "+").replace(/_/g, "/");
    var pad = text.length % 4;
    if (pad) text += "====".slice(pad);
    var binary = atob(text);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    if (typeof TextDecoder !== "undefined") return new TextDecoder().decode(bytes);
    var chars = "";
    for (var j = 0; j < bytes.length; j += 1) chars += String.fromCharCode(bytes[j]);
    return chars;
  }

  function formatStamp(seconds) {
    var date = new Date(Number(seconds) * 1000);
    if (isNaN(date.getTime())) return null;
    return { local: date.toLocaleString(), utc: date.toUTCString(), ms: date.getTime() };
  }

  function decodeJwt(token) {
    var raw = String(token || "").trim().replace(/^Bearer\s+/i, "");
    if (!raw) return { ok: false, message: "Paste a JWT first. The token stays in this browser." };
    if (raw.length > 100000) return { ok: false, message: "That token is too long to decode here. Nothing was uploaded." };
    var parts = raw.split(".");
    if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
      return { ok: false, message: "A JWT has three parts separated by dots. Nothing was uploaded." };
    }
    var headerText;
    var payloadText;
    try {
      headerText = decodeBase64Url(parts[0]);
      payloadText = decodeBase64Url(parts[1]);
    } catch (error) {
      return { ok: false, message: "The header or payload is not valid base64url. Nothing was uploaded." };
    }
    var header;
    var payload;
    try {
      header = JSON.parse(headerText);
    } catch (error) {
      return { ok: false, message: "The JWT header is not JSON. Nothing was uploaded.", headerText: headerText, payloadText: payloadText, signature: parts[2] };
    }
    try {
      payload = JSON.parse(payloadText);
    } catch (error) {
      return { ok: false, message: "The JWT payload is not JSON. Nothing was uploaded.", header: header, headerText: headerText, payloadText: payloadText, signature: parts[2] };
    }
    return { ok: true, header: header, payload: payload, signature: parts[2] };
  }

  function explainTime(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return "Decoded payload has no object claims.";
    var lines = [];
    if (typeof payload.exp === "number") {
      var exp = formatStamp(payload.exp);
      if (exp) {
        var state = Date.now() >= exp.ms ? "Expired" : "Not expired";
        lines.push(state + ". exp is " + exp.local + " local time (" + exp.utc + ").");
      }
    } else {
      lines.push("This payload has no exp claim.");
    }
    if (typeof payload.nbf === "number") {
      var nbf = formatStamp(payload.nbf);
      if (nbf) {
        var ready = Date.now() >= nbf.ms ? "nbf is already in the past" : "nbf is still in the future";
        lines.push(ready + ": " + nbf.local + " local time (" + nbf.utc + ").");
      }
    }
    if (typeof payload.iat === "number") {
      var iat = formatStamp(payload.iat);
      if (iat) lines.push("Issued at " + iat.local + " local time (" + iat.utc + ").");
    }
    lines.push("The signature was not checked. Nothing was uploaded.");
    return lines.join(" ");
  }

  function mount() {
    var input = document.getElementById("jwt-input");
    var button = document.getElementById("decode-btn");
    var clearButton = document.getElementById("clear-btn");
    var headerOut = document.getElementById("jwt-header");
    var payloadOut = document.getElementById("jwt-payload");
    var signatureOut = document.getElementById("jwt-signature");
    var timeOut = document.getElementById("jwt-time");
    var statusMessage = document.getElementById("status-message");
    if (!input || !button) return;

    function showStatus(text, type) {
      statusMessage.textContent = text;
      statusMessage.className = "status" + (type ? " " + type : "");
    }

    function clearOutputs() {
      headerOut.value = "";
      payloadOut.value = "";
      signatureOut.value = "";
      timeOut.textContent = "";
    }

    function decode() {
      var result = decodeJwt(input.value);
      if (!result.ok) {
        headerOut.value = result.header ? JSON.stringify(result.header, null, 2) : (result.headerText || "");
        payloadOut.value = result.payloadText || "";
        signatureOut.value = result.signature || "";
        timeOut.textContent = "";
        showStatus(result.message, "error");
        return;
      }
      headerOut.value = JSON.stringify(result.header, null, 2);
      payloadOut.value = JSON.stringify(result.payload, null, 2);
      signatureOut.value = result.signature;
      timeOut.textContent = explainTime(result.payload);
      showStatus("JWT decoded in this browser. The token was not uploaded.", "success");
    }

    button.addEventListener("click", decode);
    if (clearButton) {
      clearButton.addEventListener("click", function () {
        input.value = "";
        clearOutputs();
        showStatus("Token cleared from this page.", "success");
        input.focus();
      });
    }
    document.addEventListener("keydown", function (event) {
      if (!(event.ctrlKey || event.metaKey) || event.key !== "Enter") return;
      if (event.target !== input) return;
      event.preventDefault();
      decode();
    });
  }

  return { decodeJwt: decodeJwt, explainTime: explainTime, mount: mount };
});
