// JSONForgeKit AI chat widget — loads on every page via <script src="/chat.js" defer></script>
(function () {
  var WORKER_URL = "https://jsonforgekit-chat.syedali38.workers.dev";
  var history = [];

  var style = document.createElement("style");
  style.textContent =
    "#jfk-btn{position:fixed;right:18px;bottom:18px;z-index:9999;background:#6d28d9;color:#fff;border:none;border-radius:999px;padding:13px 20px;font:600 15px system-ui;cursor:pointer;box-shadow:0 6px 24px rgba(0,0,0,.25)}" +
    "#jfk-panel{position:fixed;right:18px;bottom:76px;z-index:9999;width:min(370px,calc(100vw - 24px));height:min(540px,calc(100vh - 110px));display:none;flex-direction:column;background:#fff;color:#111;border-radius:16px;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,.3);font-family:system-ui}" +
    "#jfk-head{background:linear-gradient(135deg,#6d28d9,#4c1d95);color:#fff;padding:14px 16px}" +
    "#jfk-head b{display:block;font-size:16px}#jfk-head span{font-size:12px;opacity:.85}" +
    "#jfk-msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f5f3ff}" +
    ".jfk-m{max-width:85%;padding:9px 12px;border-radius:14px;font-size:14px;line-height:1.45;white-space:pre-wrap;word-break:break-word}" +
    ".jfk-bot{background:#fff;border:1px solid #e5e0f5;align-self:flex-start;border-bottom-left-radius:4px}" +
    ".jfk-user{background:#6d28d9;color:#fff;align-self:flex-end;border-bottom-right-radius:4px}" +
    ".jfk-m a{color:#6d28d9;font-weight:600}" +
    "#jfk-row{display:flex;gap:8px;padding:10px;background:#fff;border-top:1px solid #eee}" +
    "#jfk-inp{flex:1;min-width:0;padding:10px 12px;border:1px solid #ddd;border-radius:10px;font-size:14px}" +
    "#jfk-send{background:#6d28d9;color:#fff;border:none;border-radius:10px;padding:10px 16px;font-weight:600;cursor:pointer}" +
    "#jfk-note{font-size:11px;color:#777;padding:0 12px 9px;background:#fff}";
  document.head.appendChild(style);

  var root = document.createElement("div"); root.id="jfk-chat-root"; document.body.appendChild(root);
  root.innerHTML =
    '<button id="jfk-btn">{ } Ask AI</button>' +
    '<div id="jfk-panel"><div id="jfk-head"><b>{ } JSONForgeKit Assistant</b>' +
    "<span>Free JSON tools — 100% in your browser, no uploads</span></div>" +
    '<div id="jfk-msgs"></div>' +
    '<div id="jfk-row"><input id="jfk-inp" placeholder="Ask about JSON tools..." maxlength="1000">' +
    '<button id="jfk-send">Send</button></div>' +
    '<div id="jfk-note">AI assistant — please do not paste secrets or production tokens here.</div></div>';

  var btn = document.getElementById("jfk-btn");
  var panel = document.getElementById("jfk-panel");
  var msgs = document.getElementById("jfk-msgs");
  var inp = document.getElementById("jfk-inp");

  function linkify(text) {
    var esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    return esc.replace(/https:\/\/jsonforgekit\.com[^\s)]*/g, function (u) {
      return '<a href="' + u + '" target="_blank" rel="noopener">' + u + "</a>";
    });
  }
  function add(text, cls) {
    var d = document.createElement("div");
    d.className = "jfk-m " + cls;
    d.innerHTML = linkify(text);
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }

  btn.onclick = function () {
    var open = panel.style.display === "flex";
    panel.style.display = open ? "none" : "flex";
    if (!open && history.length === 0) {
      add("Hi! Ask me about any JSON tool — formatting, fixing errors, JWT decoding, converting to CSV/YAML/TypeScript, and more.", "jfk-bot");
    }
    if (!open) inp.focus();
  };

  function ask() {
    var q = inp.value.trim();
    if (!q) return;
    inp.value = "";
    add(q, "jfk-user");
    history.push({ role: "user", text: q });
    var typing = add("Typing...", "jfk-bot");
    fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ history: history }),
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var reply = data.reply || data.error || "Sorry, something went wrong.";
        typing.innerHTML = linkify(reply);
        history.push({ role: "model", text: reply });
        msgs.scrollTop = msgs.scrollHeight;
      })
      .catch(function () {
        typing.textContent = "Network error. Please try again.";
      });
  }

  document.getElementById("jfk-send").onclick = ask;
  inp.addEventListener("keydown", function (e) { if (e.key === "Enter") ask(); });
})();
