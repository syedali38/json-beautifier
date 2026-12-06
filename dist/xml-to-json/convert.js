(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.XMLToJSON = api;
})(typeof window !== "undefined" ? window : global, function () {
  var MAX_INPUT_CHARS = 12000000;
  var ELEMENT = 1;
  var TEXT = 3;
  var CDATA = 4;

  function cleanMessage(text) {
    var flat = String(text || "").replace(/\s+/g, " ").trim();
    var cut = flat.split(/Below is a rendering/i)[0].trim();
    cut = cut.replace(/^This page contains the following errors:\s*/i, "");
    if (!cut) cut = "The XML is not well-formed.";
    if (cut.length > 280) cut = cut.slice(0, 277) + "...";
    return cut;
  }

  function formatException(error) {
    var message = cleanMessage(error && error.message);
    var locator = error && error.locator;
    if (locator && locator.lineNumber && message.indexOf("line") === -1) {
      message += " (line " + locator.lineNumber + ", column " + locator.columnNumber + ")";
    }
    return message;
  }

  function parserFrom(Parser) {
    try {
      return new Parser({
        onError: function () {}
      });
    } catch (error) {
      return new Parser();
    }
  }

  function findParserError(doc) {
    if (!doc || !doc.documentElement) return "The XML is not well-formed.";
    var nodes = doc.getElementsByTagName ? doc.getElementsByTagName("parsererror") : [];
    for (var i = 0; i < nodes.length; i += 1) {
      var ns = nodes[i].namespaceURI || "";
      if (ns === "http://www.w3.org/1999/xhtml") return cleanMessage(nodes[i].textContent);
    }
    var root = doc.documentElement;
    var rootName = String(root.localName || root.nodeName || "").toLowerCase();
    var rootNs = root.namespaceURI || "";
    if (rootName === "parsererror" && rootNs.indexOf("w3.org") !== -1) {
      return cleanMessage(root.textContent);
    }
    return "";
  }

  function parseDocument(source) {
    var Parser = typeof DOMParser !== "undefined" ? DOMParser : null;
    if (!Parser) return { error: "This browser cannot parse XML." };
    var parser = parserFrom(Parser);
    var doc;
    try {
      doc = parser.parseFromString(source, "text/xml");
    } catch (error) {
      return { error: formatException(error) };
    }
    var found = findParserError(doc);
    if (found) return { error: found };
    return { doc: doc };
  }

  function qualifiedName(node) {
    if (node.prefix && node.localName) return node.prefix + ":" + node.localName;
    if (node.localName) return node.localName;
    return node.nodeName || "";
  }

  function attributeName(attr) {
    if (attr.name) return attr.name;
    if (attr.prefix && attr.localName) return attr.prefix + ":" + attr.localName;
    return attr.nodeName || "";
  }

  function isWhitespace(text) {
    return /^[\t\n\r ]*$/.test(text);
  }

  function assignKey(target, key, value) {
    if (Object.prototype.hasOwnProperty.call(target, key)) {
      return { error: "The JSON key \"" + key + "\" is used more than once. Change the attribute prefix or the text key so names do not collide." };
    }
    target[key] = value;
    return { ok: true };
  }

  function convertElement(element, options) {
    var result = Object.create(null);
    var attributes = element.attributes || [];
    for (var a = 0; a < attributes.length; a += 1) {
      var attr = attributes[a];
      var placed = assignKey(result, options.attributePrefix + attributeName(attr), attr.value);
      if (placed.error) return placed;
    }
    var parts = [];
    var nodes = element.childNodes || [];
    for (var n = 0; n < nodes.length; n += 1) {
      var node = nodes[n];
      if (node.nodeType === ELEMENT) parts.push({ kind: "element", node: node });
      else if (node.nodeType === TEXT || node.nodeType === CDATA) {
        parts.push({ kind: "text", cdata: node.nodeType === CDATA, value: node.nodeValue || "" });
      }
    }
    var hasElement = false;
    for (var p = 0; p < parts.length; p += 1) {
      if (parts[p].kind === "element") hasElement = true;
    }
    var text = "";
    var order = [];
    var groups = Object.create(null);
    for (var i = 0; i < parts.length; i += 1) {
      var part = parts[i];
      if (part.kind === "text") {
        if (!part.cdata && hasElement && isWhitespace(part.value)) continue;
        text += part.value;
        continue;
      }
      var name = qualifiedName(part.node);
      var child = convertElement(part.node, options);
      if (child.error) return child;
      if (!Object.prototype.hasOwnProperty.call(groups, name)) {
        groups[name] = [];
        order.push(name);
      }
      groups[name].push(child.value);
    }
    var hasAttr = attributes.length > 0;
    if (text) {
      if (!hasAttr && order.length === 0) return { value: text };
      var textPlaced = assignKey(result, options.textKey, text);
      if (textPlaced.error) return textPlaced;
    }
    for (var g = 0; g < order.length; g += 1) {
      var groupName = order[g];
      var values = groups[groupName];
      var groupValue = !options.forceArray && values.length === 1 ? values[0] : values;
      var groupPlaced = assignKey(result, groupName, groupValue);
      if (groupPlaced.error) return groupPlaced;
    }
    if (!hasAttr && !text && order.length === 0) return { value: "" };
    if (!hasAttr && !text && order.length > 0) return { value: result };
    return { value: result };
  }

  function convertXmlToJson(text, options) {
    var settings = options || {};
    var source = String(text || "");
    if (!source.trim()) return { ok: false, error: "Paste XML to convert." };
    if (source.length > MAX_INPUT_CHARS) {
      return { ok: false, error: "This text is longer than 12,000,000 characters. It was not converted." };
    }
    var attributePrefix = settings.attributePrefix == null ? "@" : String(settings.attributePrefix);
    var textKey = settings.textKey == null ? "#text" : String(settings.textKey);
    if (!textKey) return { ok: false, error: "Enter a text node key." };
    var parsed = parseDocument(source);
    if (parsed.error) return { ok: false, error: parsed.error };
    var root = parsed.doc.documentElement;
    var converted = convertElement(root, {
      attributePrefix: attributePrefix,
      textKey: textKey,
      forceArray: settings.forceArray === true
    });
    if (converted.error) return { ok: false, error: converted.error };
    var wrapped = Object.create(null);
    wrapped[qualifiedName(root)] = converted.value;
    return {
      ok: true,
      json: JSON.stringify(wrapped, null, 2),
      value: JSON.parse(JSON.stringify(wrapped))
    };
  }

  return { convertXmlToJson: convertXmlToJson };
});
