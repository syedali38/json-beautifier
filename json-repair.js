(function (root) {
  function lineColAt(text, index) {
    var line = 1;
    var column = 1;
    var end = Math.max(0, Math.min(index, text.length));
    for (var i = 0; i < end; i += 1) {
      var code = text.charCodeAt(i);
      if (code === 10) {
        line += 1;
        column = 1;
        continue;
      }
      if (code === 13) {
        if (text.charCodeAt(i + 1) === 10) continue;
        line += 1;
        column = 1;
        continue;
      }
      column += 1;
    }
    return { line: line, column: column };
  }

  function findSyntaxIndex(text) {
    var i = 0;
    var n = text.length;

    function skipWs() {
      while (i < n) {
        var c = text.charAt(i);
        if (c !== " " && c !== "\n" && c !== "\r" && c !== "\t") break;
        i += 1;
      }
    }

    function parseLiteral(word) {
      if (text.substr(i, word.length) !== word) return false;
      var after = text.charAt(i + word.length);
      if (after && /[A-Za-z0-9_]/.test(after)) return false;
      i += word.length;
      return true;
    }

    function parseString() {
      i += 1;
      while (i < n) {
        var c = text.charAt(i);
        if (c === "\\") {
          if (i + 1 >= n) return false;
          i += 2;
          continue;
        }
        if (c === '"') {
          i += 1;
          return true;
        }
        if (text.charCodeAt(i) < 32) return false;
        i += 1;
      }
      return false;
    }

    function parseNumber() {
      var start = i;
      if (text.charAt(i) === "-") i += 1;
      if (text.charAt(i) === "0") i += 1;
      else if (text.charAt(i) >= "1" && text.charAt(i) <= "9") {
        while (text.charAt(i) >= "0" && text.charAt(i) <= "9") i += 1;
      } else return false;
      if (text.charAt(i) === ".") {
        i += 1;
        if (!(text.charAt(i) >= "0" && text.charAt(i) <= "9")) return false;
        while (text.charAt(i) >= "0" && text.charAt(i) <= "9") i += 1;
      }
      if (text.charAt(i) === "e" || text.charAt(i) === "E") {
        i += 1;
        if (text.charAt(i) === "+" || text.charAt(i) === "-") i += 1;
        if (!(text.charAt(i) >= "0" && text.charAt(i) <= "9")) return false;
        while (text.charAt(i) >= "0" && text.charAt(i) <= "9") i += 1;
      }
      return i > start;
    }

    function parseValue() {
      skipWs();
      if (i >= n) return false;
      var c = text.charAt(i);
      if (c === "{") return parseObject();
      if (c === "[") return parseArray();
      if (c === '"') return parseString();
      if (c === "t") return parseLiteral("true");
      if (c === "f") return parseLiteral("false");
      if (c === "n") return parseLiteral("null");
      if (c === "-" || (c >= "0" && c <= "9")) return parseNumber();
      return false;
    }

    function parseObject() {
      i += 1;
      skipWs();
      if (text.charAt(i) === "}") {
        i += 1;
        return true;
      }
      while (i < n) {
        skipWs();
        if (text.charAt(i) !== '"') return false;
        if (!parseString()) return false;
        skipWs();
        if (text.charAt(i) !== ":") return false;
        i += 1;
        if (!parseValue()) return false;
        skipWs();
        if (text.charAt(i) === ",") {
          i += 1;
          continue;
        }
        if (text.charAt(i) === "}") {
          i += 1;
          return true;
        }
        return false;
      }
      return false;
    }

    function parseArray() {
      i += 1;
      skipWs();
      if (text.charAt(i) === "]") {
        i += 1;
        return true;
      }
      while (i < n) {
        if (!parseValue()) return false;
        skipWs();
        if (text.charAt(i) === ",") {
          i += 1;
          continue;
        }
        if (text.charAt(i) === "]") {
          i += 1;
          return true;
        }
        return false;
      }
      return false;
    }

    if (!parseValue()) return i;
    skipWs();
    if (i < n) return i;
    return null;
  }

  function locateError(text, error) {
    var source = String(text || "");
    var message = error && error.message ? String(error.message) : "Unknown parsing error";
    var lineCol = /line\s+(\d+)\s+column\s+(\d+)/i.exec(message);
    if (lineCol) {
      return { line: Number(lineCol[1]), column: Number(lineCol[2]), message: message };
    }
    var position = /position\s+(\d+)/i.exec(message);
    var index = position ? Number(position[1]) : findSyntaxIndex(source);
    if (index === null || index === undefined) return { line: null, column: null, message: message };
    var at = lineColAt(source, index);
    return { line: at.line, column: at.column, message: message };
  }

  function isIdentStart(c) {
    return (c >= "A" && c <= "Z") || (c >= "a" && c <= "z") || c === "_" || c === "$";
  }

  function isIdentPart(c) {
    return isIdentStart(c) || (c >= "0" && c <= "9") || c === "-";
  }

  function repairJson(input) {
    var source = String(input || "");
    var stats = {
      trailingCommas: 0,
      singleQuotes: 0,
      comments: 0,
      unquotedKeys: 0,
      pythonLiterals: 0,
      bom: 0
    };
    if (source.charCodeAt(0) === 0xfeff) {
      stats.bom = 1;
      source = source.slice(1);
    }

    var n = source.length;
    var out = [];
    var i = 0;

    function nextSignificant(from) {
      var j = from;
      while (j < n) {
        var c = source.charAt(j);
        if (c === " " || c === "\n" || c === "\r" || c === "\t") {
          j += 1;
          continue;
        }
        if (c === "/" && source.charAt(j + 1) === "/") {
          j += 2;
          while (j < n && source.charAt(j) !== "\n") j += 1;
          continue;
        }
        if (c === "/" && source.charAt(j + 1) === "*") {
          j += 2;
          while (j < n && !(source.charAt(j) === "*" && source.charAt(j + 1) === "/")) j += 1;
          if (j < n) j += 2;
          continue;
        }
        return c;
      }
      return "";
    }

    function readDouble(from) {
      var j = from + 1;
      while (j < n) {
        if (source.charAt(j) === "\\") {
          j += 2;
          continue;
        }
        if (source.charAt(j) === '"') {
          j += 1;
          break;
        }
        j += 1;
      }
      return { raw: source.slice(from, j), next: j };
    }

    function readSingle(from) {
      var j = from + 1;
      var chars = [];
      while (j < n) {
        var c = source.charAt(j);
        if (c === "\\") {
          var nch = source.charAt(j + 1);
          if (nch === "u" && /^[0-9a-fA-F]{4}/.test(source.slice(j + 2, j + 6))) {
            chars.push(String.fromCharCode(parseInt(source.slice(j + 2, j + 6), 16)));
            j += 6;
            continue;
          }
          if (nch === "n") chars.push("\n");
          else if (nch === "r") chars.push("\r");
          else if (nch === "t") chars.push("\t");
          else if (nch) chars.push(nch);
          j += nch ? 2 : 1;
          continue;
        }
        if (c === "'") {
          j += 1;
          break;
        }
        chars.push(c);
        j += 1;
      }
      return { raw: JSON.stringify(chars.join("")), next: j };
    }

    function readIdent(from) {
      var j = from + 1;
      while (j < n && isIdentPart(source.charAt(j))) j += 1;
      return { raw: source.slice(from, j), next: j };
    }

    function readNumber(from) {
      var j = from;
      if (source.charAt(j) === "-") j += 1;
      if (source.charAt(j) === "0") j += 1;
      else while (j < n && source.charAt(j) >= "0" && source.charAt(j) <= "9") j += 1;
      if (source.charAt(j) === "." && source.charAt(j + 1) >= "0" && source.charAt(j + 1) <= "9") {
        j += 1;
        while (j < n && source.charAt(j) >= "0" && source.charAt(j) <= "9") j += 1;
      }
      if (source.charAt(j) === "e" || source.charAt(j) === "E") {
        var k = j + 1;
        if (source.charAt(k) === "+" || source.charAt(k) === "-") k += 1;
        if (source.charAt(k) >= "0" && source.charAt(k) <= "9") {
          j = k + 1;
          while (j < n && source.charAt(j) >= "0" && source.charAt(j) <= "9") j += 1;
        }
      }
      return { raw: source.slice(from, j), next: j };
    }

    while (i < n) {
      var c = source.charAt(i);
      if (c === "/" && source.charAt(i + 1) === "/") {
        stats.comments += 1;
        i += 2;
        while (i < n && source.charAt(i) !== "\n") i += 1;
        continue;
      }
      if (c === "/" && source.charAt(i + 1) === "*") {
        stats.comments += 1;
        i += 2;
        while (i < n && !(source.charAt(i) === "*" && source.charAt(i + 1) === "/")) i += 1;
        i = Math.min(n, i + 2);
        continue;
      }
      if (c === '"') {
        var doubled = readDouble(i);
        out.push(doubled.raw);
        i = doubled.next;
        continue;
      }
      if (c === "'") {
        stats.singleQuotes += 1;
        var single = readSingle(i);
        out.push(single.raw);
        i = single.next;
        continue;
      }
      if (c === ",") {
        if (nextSignificant(i + 1) === "}" || nextSignificant(i + 1) === "]") {
          stats.trailingCommas += 1;
          i += 1;
          continue;
        }
        out.push(c);
        i += 1;
        continue;
      }
      if (isIdentStart(c)) {
        var ident = readIdent(i);
        if (nextSignificant(ident.next) === ":") {
          stats.unquotedKeys += 1;
          out.push(JSON.stringify(ident.raw));
        } else if (ident.raw === "True" || ident.raw === "False" || ident.raw === "None") {
          stats.pythonLiterals += 1;
          out.push(ident.raw === "True" ? "true" : ident.raw === "False" ? "false" : "null");
        } else {
          out.push(ident.raw);
        }
        i = ident.next;
        continue;
      }
      if (c === "-" || (c >= "0" && c <= "9")) {
        if (c === "-" && !(source.charAt(i + 1) >= "0" && source.charAt(i + 1) <= "9")) {
          out.push(c);
          i += 1;
          continue;
        }
        var number = readNumber(i);
        if (nextSignificant(number.next) === ":") {
          stats.unquotedKeys += 1;
          out.push(JSON.stringify(number.raw));
        } else {
          out.push(number.raw);
        }
        i = number.next;
        continue;
      }
      out.push(c);
      i += 1;
    }

    return { text: out.join(""), stats: stats };
  }

  function describeFixes(stats) {
    var parts = [];
    function add(count, one, many) {
      if (!count) return;
      parts.push(count + " " + (count === 1 ? one : many));
    }
    add(stats.trailingCommas, "trailing comma", "trailing commas");
    add(stats.singleQuotes, "single-quoted string", "single-quoted strings");
    add(stats.comments, "comment", "comments");
    add(stats.unquotedKeys, "unquoted key", "unquoted keys");
    add(stats.pythonLiterals, "Python literal", "Python literals");
    add(stats.bom, "leading BOM", "leading BOMs");
    if (!parts.length) return "";
    if (parts.length === 1) return "Fixed " + parts[0] + ".";
    if (parts.length === 2) return "Fixed " + parts[0] + " and " + parts[1] + ".";
    return "Fixed " + parts.slice(0, -1).join(", ") + ", and " + parts[parts.length - 1] + ".";
  }

  var api = {
    repairJson: repairJson,
    describeFixes: describeFixes,
    locateError: locateError,
    lineColAt: lineColAt
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.JSONForgeRepair = api;
})(typeof window !== "undefined" ? window : global);
