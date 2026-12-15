(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CSVToJSON = api;
})(typeof window !== "undefined" ? window : global, function () {
  var CANDIDATES = [",", ";", "\t", "|"];
  var LABELS = { ",": "comma", ";": "semicolon", "\t": "tab", "|": "pipe" };

  function stripBom(text) {
    if (text.charCodeAt(0) === 0xfeff) return text.slice(1);
    return text;
  }

  function detectDelimiter(text) {
    var source = stripBom(String(text || ""));
    var inQuotes = false;
    var counts = { ",": 0, ";": 0, "\t": 0, "|": 0 };
    for (var i = 0; i < source.length; i += 1) {
      var char = source.charAt(i);
      if (inQuotes) {
        if (char === "\"") {
          if (source.charAt(i + 1) === "\"") {
            i += 1;
            continue;
          }
          inQuotes = false;
        }
        continue;
      }
      if (char === "\"") {
        inQuotes = true;
        continue;
      }
      if (char === "\n" || char === "\r") break;
      if (Object.prototype.hasOwnProperty.call(counts, char)) counts[char] += 1;
    }
    var best = ",";
    var bestCount = -1;
    for (var c = 0; c < CANDIDATES.length; c += 1) {
      var mark = CANDIDATES[c];
      if (counts[mark] > bestCount) {
        best = mark;
        bestCount = counts[mark];
      }
    }
    return best;
  }

  function parseCsv(text, delimiter) {
    var source = stripBom(String(text || ""));
    var rows = [];
    var row = [];
    var field = "";
    var inQuotes = false;
    var line = 1;
    for (var i = 0; i < source.length; i += 1) {
      var char = source.charAt(i);
      if (inQuotes) {
        if (char === "\"") {
          if (source.charAt(i + 1) === "\"") {
            field += "\"";
            i += 1;
            continue;
          }
          inQuotes = false;
          continue;
        }
        if (char === "\n") line += 1;
        else if (char === "\r") {
          line += 1;
          if (source.charAt(i + 1) === "\n") i += 1;
        }
        field += char === "\r" ? "\n" : char;
        continue;
      }
      if (char === "\"") {
        if (field.length > 0) return { error: "Unexpected quote on line " + line + "." };
        inQuotes = true;
        continue;
      }
      if (char === delimiter) {
        row.push(field);
        field = "";
        continue;
      }
      if (char === "\n" || char === "\r") {
        if (char === "\r" && source.charAt(i + 1) === "\n") i += 1;
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        line += 1;
        continue;
      }
      field += char;
    }
    if (inQuotes) return { error: "A quoted field is missing its closing quote." };
    if (field.length > 0 || row.length > 0) {
      row.push(field);
      rows.push(row);
    }
    return { rows: rows };
  }

  function inferValue(text) {
    if (text === "true") return true;
    if (text === "false") return false;
    if (text === "null") return null;
    if (text === "") return "";
    if (!/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(text)) return text;
    if (/^-?(?:0|[1-9]\d*)$/.test(text)) {
      var integer = Number(text);
      if (!Number.isSafeInteger(integer)) return text;
      return integer;
    }
    var number = Number(text);
    if (!Number.isFinite(number)) return text;
    return number;
  }

  function isObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function placeValue(target, header, value, nestDots) {
    if (!nestDots || header.indexOf(".") === -1) {
      target[header] = value;
      return { ok: true };
    }
    var parts = header.split(".");
    for (var i = 0; i < parts.length; i += 1) {
      if (parts[i].length === 0) {
        return { error: "Header \"" + header + "\" has an empty name between dots." };
      }
    }
    var current = target;
    for (var p = 0; p < parts.length - 1; p += 1) {
      var key = parts[p];
      if (!Object.prototype.hasOwnProperty.call(current, key)) current[key] = Object.create(null);
      else if (!isObject(current[key])) {
        return { error: "Header \"" + header + "\" needs an object at \"" + key + "\", but that name already holds a value." };
      }
      current = current[key];
    }
    var last = parts[parts.length - 1];
    if (Object.prototype.hasOwnProperty.call(current, last) && isObject(current[last])) {
      return { error: "Header \"" + header + "\" would replace an object already created by another dotted header." };
    }
    current[last] = value;
    return { ok: true };
  }

  function blankRow(row) {
    return row.length === 1 && row[0] === "";
  }

  function headerCellIsNumber(text) {
    return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(String(text).trim());
  }

  function headersLookLikeData(row) {
    return row.length > 0 && row.every(headerCellIsNumber);
  }

  function rowsToValue(rows, options) {
    if (!rows.length) return { error: "This CSV has no rows." };
    var headers;
    var dataRows;
    if (options.headers) {
      headers = rows[0].map(function (cell, index) {
        return cell === "" ? "column" + (index + 1) : cell;
      });
      dataRows = rows.slice(1);
    } else {
      var width = 0;
      rows.forEach(function (row) {
        if (row.length > width) width = row.length;
      });
      headers = [];
      for (var i = 0; i < width; i += 1) headers.push("column" + (i + 1));
      dataRows = rows;
    }
    var seen = Object.create(null);
    for (var h = 0; h < headers.length; h += 1) {
      if (seen[headers[h]]) {
        return { error: "Header \"" + headers[h] + "\" is repeated. Rename one column so values are not overwritten." };
      }
      seen[headers[h]] = true;
    }
    var objects = [];
    for (var r = 0; r < dataRows.length; r += 1) {
      var record = dataRows[r];
      if (blankRow(record) && headers.length !== 1) continue;
      if (record.length !== headers.length) {
        var rowNumber = options.headers ? r + 2 : r + 1;
        return { error: "Row " + rowNumber + " has " + record.length + " fields and the header has " + headers.length + "." };
      }
      var obj = Object.create(null);
      for (var c = 0; c < headers.length; c += 1) {
        var cell = options.inferTypes ? inferValue(record[c]) : record[c];
        var placed = placeValue(obj, headers[c], cell, options.nestDots);
        if (placed.error) return placed;
      }
      objects.push(obj);
    }
    return { objects: objects };
  }

  function convertCsvToJson(text, options) {
    var settings = options || {};
    var source = String(text || "");
    if (stripBom(source).trim() === "") return { ok: false, error: "Paste CSV to convert." };
    var requested = settings.delimiter == null || settings.delimiter === "auto" ? "auto" : settings.delimiter;
    if (requested !== "auto" && CANDIDATES.indexOf(requested) === -1) {
      return { ok: false, error: "Choose a comma, semicolon, tab, or pipe delimiter." };
    }
    var delimiter = requested === "auto" ? detectDelimiter(source) : requested;
    var parsed = parseCsv(source, delimiter);
    if (parsed.error) return { ok: false, error: parsed.error };
    var useHeaders = settings.headers !== false;
    var built = rowsToValue(parsed.rows, {
      headers: useHeaders,
      inferTypes: settings.inferTypes === true,
      nestDots: settings.nestDots !== false
    });
    if (built.error) return { ok: false, error: built.error };
    return {
      ok: true,
      delimiter: delimiter,
      delimiterLabel: LABELS[delimiter],
      rows: built.objects.length,
      headerLooksLikeData: useHeaders && headersLookLikeData(parsed.rows[0]),
      value: JSON.parse(JSON.stringify(built.objects)),
      json: JSON.stringify(built.objects, null, 2)
    };
  }

  return {
    detectDelimiter: detectDelimiter,
    parseCsv: parseCsv,
    convertCsvToJson: convertCsvToJson
  };
});
