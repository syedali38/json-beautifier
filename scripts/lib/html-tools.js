function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function decodeHtml(value) {
  return String(value)
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(Number(n)); })
    .replace(/&#x([0-9a-f]+);/gi, function (_, n) { return String.fromCharCode(parseInt(n, 16)); })
    .replace(/&amp;/g, "&");
}

function replaceBalanced(html, startRe, tag, replacement) {
  const flags = startRe.flags.includes("g") ? startRe.flags : startRe.flags + "g";
  const re = new RegExp(startRe.source, flags);
  const match = re.exec(html);
  if (!match) return null;
  const start = match.index;
  const open = "<" + tag;
  const close = "</" + tag + ">";
  const lower = html.toLowerCase();
  let depth = 0;
  let i = start;
  while (i < html.length) {
    const nextOpen = lower.indexOf(open, i);
    const nextClose = lower.indexOf(close, i);
    if (nextClose === -1) return null;
    if (nextOpen !== -1 && nextOpen < nextClose) {
      depth += 1;
      i = nextOpen + open.length;
    } else {
      depth -= 1;
      i = nextClose + close.length;
      if (depth === 0) return html.slice(0, start) + replacement + html.slice(i);
    }
  }
  return null;
}

function upsertMarked(html, name, inner, insert) {
  const start = "<!-- generated:" + name + " -->";
  const end = "<!-- /generated:" + name + " -->";
  const wrapped = start + "\n" + inner + "\n" + end;
  const re = new RegExp(start + "[\\s\\S]*?" + end);
  if (re.test(html)) return html.replace(re, wrapped);
  return insert(html, wrapped);
}

function stripMarked(html, name) {
  const start = "<!-- generated:" + name + " -->";
  const end = "<!-- /generated:" + name + " -->";
  return html.replace(new RegExp(start + "[\\s\\S]*?" + end + "\\n?", "g"), "");
}

module.exports = {
  escapeHtml: escapeHtml,
  decodeHtml: decodeHtml,
  replaceBalanced: replaceBalanced,
  upsertMarked: upsertMarked,
  stripMarked: stripMarked
};
