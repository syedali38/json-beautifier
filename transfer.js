(function () {
  var KEY = "jsonforgekit-transfer";

  function readSource(id) {
    if (!id) return "";
    var el = document.getElementById(id);
    if (!el) return "";
    if (typeof el.value === "string") return el.value;
    return el.textContent || "";
  }

  function setStatus(text, type) {
    var status = document.getElementById("status-message");
    if (!status) return;
    status.textContent = text;
    status.className = "status" + (type ? " " + type : "");
  }

  document.addEventListener("click", function (event) {
    var link = event.target.closest("a[data-transfer-source]");
    if (!link) return;
    var text = readSource(link.getAttribute("data-transfer-source")).trim();
    if (!text) text = readSource(link.getAttribute("data-transfer-fallback")).trim();
    if (!text) {
      event.preventDefault();
      setStatus("Add JSON first, then open it in the next tool. Nothing is uploaded.", "error");
      return;
    }
    try {
      sessionStorage.setItem(KEY, text);
    } catch (error) {
      event.preventDefault();
      setStatus("Could not keep this JSON in the browser tab. Copy it and paste it into the next tool. Nothing was uploaded.", "error");
    }
  });

  function acceptTransfer() {
    var target = document.querySelector("[data-accept-transfer]");
    if (!target) return;
    var text = null;
    try {
      text = sessionStorage.getItem(KEY);
    } catch (error) {
      return;
    }
    if (!text) return;
    try {
      sessionStorage.removeItem(KEY);
    } catch (error) {}
    if ("value" in target) target.value = text;
    else target.textContent = text;
    target.dispatchEvent(new Event("input", { bubbles: true }));
    setStatus("JSON loaded from the previous tool in this browser tab. Nothing was uploaded.", "success");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", acceptTransfer);
  } else {
    acceptTransfer();
  }
})();
