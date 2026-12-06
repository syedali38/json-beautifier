(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.JSONPathTester = api;
})(typeof window !== "undefined" ? window : global, function () {
  var MAX_VISITS = 1000000;
  var MAX_MATCHES = 100000;

  function fail(message) {
    throw new Error(message);
  }

  function joinPath(parent, key) {
    if (typeof key === "number") return parent + "[" + key + "]";
    if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key)) return parent + "." + key;
    return parent + "[" + JSON.stringify(key) + "]";
  }

  function isObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function childNodes(node) {
    var value = node.value;
    var nodes = [];
    var index;
    var keys;
    var key;
    if (Array.isArray(value)) {
      for (index = 0; index < value.length; index += 1) {
        nodes.push({ path: node.path + "[" + index + "]", value: value[index] });
      }
      return nodes;
    }
    if (!isObject(value)) return nodes;
    keys = Object.keys(value);
    for (index = 0; index < keys.length; index += 1) {
      key = keys[index];
      nodes.push({ path: joinPath(node.path, key), value: value[key] });
    }
    return nodes;
  }

  function selectName(node, name) {
    var descriptor;
    if (!isObject(node.value)) return [];
    if (!Object.prototype.hasOwnProperty.call(node.value, name)) return [];
    descriptor = Object.getOwnPropertyDescriptor(node.value, name);
    if (!descriptor || !Object.prototype.hasOwnProperty.call(descriptor, "value")) return [];
    return [{ path: joinPath(node.path, name), value: descriptor.value }];
  }

  function selectIndex(node, index) {
    var value = node.value;
    var resolved;
    if (!Array.isArray(value)) return [];
    resolved = index < 0 ? value.length + index : index;
    if (resolved < 0 || resolved >= value.length) return [];
    return [{ path: node.path + "[" + resolved + "]", value: value[resolved] }];
  }

  function sliceIndexes(length, start, end, step) {
    var indexes = [];
    var cursor;
    if (step == null) step = 1;
    if (step === 0) fail("A slice step cannot be 0.");
    if (start == null) start = step < 0 ? length - 1 : 0;
    else if (start < 0) {
      start += length;
      if (start < 0) start = step < 0 ? -1 : 0;
    } else if (start >= length) start = step < 0 ? length - 1 : length;
    if (end == null) end = step < 0 ? -1 : length;
    else if (end < 0) {
      end += length;
      if (end < 0) end = step < 0 ? -1 : 0;
    } else if (end >= length) end = step < 0 ? length - 1 : length;
    if (step > 0) {
      for (cursor = start; cursor < end; cursor += step) indexes.push(cursor);
    } else {
      for (cursor = start; cursor > end; cursor += step) indexes.push(cursor);
    }
    return indexes;
  }

  function selectSlice(node, selector) {
    var indexes;
    var index;
    var nodes = [];
    if (!Array.isArray(node.value)) return nodes;
    indexes = sliceIndexes(node.value.length, selector.start, selector.end, selector.step);
    for (index = 0; index < indexes.length; index += 1) {
      nodes.push({
        path: node.path + "[" + indexes[index] + "]",
        value: node.value[indexes[index]]
      });
    }
    return nodes;
  }

  function sameValue(left, right) {
    if (typeof left !== typeof right) return false;
    if (left === null || right === null || typeof left === "object") return left === right;
    return left === right;
  }

  function compareValues(op, left, right) {
    if (op === "==") return sameValue(left, right);
    if (op === "!=") return !sameValue(left, right);
    if (typeof left === "number" && typeof right === "number") {
      if (op === "<") return left < right;
      if (op === "<=") return left <= right;
      if (op === ">") return left > right;
      if (op === ">=") return left >= right;
    }
    if (typeof left === "string" && typeof right === "string") {
      if (op === "<") return left < right;
      if (op === "<=") return left <= right;
      if (op === ">") return left > right;
      if (op === ">=") return left >= right;
    }
    return false;
  }

  function createParser(source) {
    var i = 0;

    function peek() { return source.charAt(i); }

    function skipWs() {
      while (i < source.length && (source.charAt(i) === " " || source.charAt(i) === "\t" || source.charAt(i) === "\n" || source.charAt(i) === "\r")) i += 1;
    }

    function expectChar(char) {
      skipWs();
      if (source.charAt(i) !== char) {
        if (char === "]") fail("The JSONPath has an unclosed bracket.");
        if (char === ")") fail("The filter expression is not valid.");
        fail("The JSONPath expression ended early.");
      }
      i += 1;
    }

    function parseOptionalInt() {
      var start;
      skipWs();
      if (source.charAt(i) === "-" && !/[0-9]/.test(source.charAt(i + 1))) fail("The index is not valid.");
      if (!/[0-9-]/.test(source.charAt(i))) return null;
      start = i;
      if (source.charAt(i) === "-") i += 1;
      if (source.charAt(i) === "0") {
        i += 1;
        if (/[0-9]/.test(source.charAt(i))) fail("The index is not valid.");
      } else if (/[1-9]/.test(source.charAt(i))) {
        while (/[0-9]/.test(source.charAt(i))) i += 1;
      } else fail("The index is not valid.");
      return Number(source.slice(start, i));
    }

    function parseQuoted() {
      var quote = source.charAt(i);
      var value = "";
      var escaped;
      var hex;
      i += 1;
      while (i < source.length) {
        if (source.charAt(i) === quote) {
          i += 1;
          return value;
        }
        if (source.charAt(i) === "\\") {
          i += 1;
          escaped = source.charAt(i);
          if (!escaped) fail("The quoted name is not closed.");
          if (escaped === "u") {
            hex = source.slice(i + 1, i + 5);
            if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail("The escape in the quoted name is not valid.");
            value += String.fromCharCode(parseInt(hex, 16));
            i += 5;
            continue;
          }
          if (escaped === quote || escaped === "\\" || escaped === "/") value += escaped;
          else if (escaped === "b") value += "\b";
          else if (escaped === "f") value += "\f";
          else if (escaped === "n") value += "\n";
          else if (escaped === "r") value += "\r";
          else if (escaped === "t") value += "\t";
          else fail("The escape in the quoted name is not valid.");
          i += 1;
          continue;
        }
        value += source.charAt(i);
        i += 1;
      }
      fail("The quoted name is not closed.");
    }

    function parseIdent() {
      var start = i;
      if (!/[A-Za-z_$]/.test(source.charAt(i))) fail("Add a name or * after the dot.");
      i += 1;
      while (/[A-Za-z0-9_$]/.test(source.charAt(i))) i += 1;
      return source.slice(start, i);
    }

    function parseSliceOrIndex() {
      var start = parseOptionalInt();
      var end;
      var step;
      skipWs();
      if (source.charAt(i) === ",") fail("Union selectors such as [0,1] are not supported.");
      if (source.charAt(i) === ":") {
        i += 1;
        end = parseOptionalInt();
        step = null;
        skipWs();
        if (source.charAt(i) === ":") {
          i += 1;
          step = parseOptionalInt();
        }
        skipWs();
        expectChar("]");
        return { kind: "slice", start: start, end: end, step: step };
      }
      if (start == null) fail("Enter an index, a slice, a name, *, or a filter.");
      expectChar("]");
      return { kind: "index", index: start };
    }

    function parseNumber() {
      var start = i;
      if (source.charAt(i) === "-") i += 1;
      if (source.charAt(i) === "0") i += 1;
      else if (/[1-9]/.test(source.charAt(i))) {
        while (/[0-9]/.test(source.charAt(i))) i += 1;
      } else fail("The filter expression is not valid.");
      if (source.charAt(i) === ".") {
        i += 1;
        if (!/[0-9]/.test(source.charAt(i))) fail("The filter expression is not valid.");
        while (/[0-9]/.test(source.charAt(i))) i += 1;
      }
      if (source.charAt(i) === "e" || source.charAt(i) === "E") {
        i += 1;
        if (source.charAt(i) === "+" || source.charAt(i) === "-") i += 1;
        if (!/[0-9]/.test(source.charAt(i))) fail("The filter expression is not valid.");
        while (/[0-9]/.test(source.charAt(i))) i += 1;
      }
      return Number(source.slice(start, i));
    }

    function keyword(word) {
      if (source.slice(i, i + word.length) !== word) return false;
      if (/[A-Za-z0-9_$]/.test(source.charAt(i + word.length))) return false;
      i += word.length;
      return true;
    }

    function readCompareOp() {
      var two;
      skipWs();
      two = source.slice(i, i + 2);
      if (two === "<=" || two === ">=" || two === "==" || two === "!=") {
        i += 2;
        return two;
      }
      if (source.charAt(i) === "<" || source.charAt(i) === ">") {
        i += 1;
        return source.charAt(i - 1);
      }
      return "";
    }

    function parseNestedPath() {
      var root = source.charAt(i);
      var segments = [];
      if (root !== "$" && root !== "@") fail("The filter expression is not valid.");
      i += 1;
      while (i < source.length) {
        skipWs();
        if (source.charAt(i) === "." && source.charAt(i + 1) === ".") {
          i += 2;
          segments.push({ mode: "descendant", selector: parseDescendantSelector() });
          continue;
        }
        if (source.charAt(i) === ".") {
          i += 1;
          skipWs();
          if (source.charAt(i) === "*") {
            i += 1;
            segments.push({ mode: "child", selector: { kind: "wildcard" } });
            continue;
          }
          segments.push({ mode: "child", selector: { kind: "name", name: parseIdent() } });
          continue;
        }
        if (source.charAt(i) === "[") {
          segments.push({ mode: "child", selector: parseBracket() });
          continue;
        }
        break;
      }
      return { root: root, segments: segments };
    }

    function parseDescendantSelector() {
      skipWs();
      if (source.charAt(i) === "[") return parseBracket();
      if (source.charAt(i) === "*") {
        i += 1;
        return { kind: "wildcard" };
      }
      if (/[A-Za-z_$]/.test(source.charAt(i))) return { kind: "name", name: parseIdent() };
      fail("Add a name, *, or brackets after ..");
    }

    function parseOr() {
      var left = parseAnd();
      skipWs();
      while (source.slice(i, i + 2) === "||") {
        i += 2;
        left = { type: "or", left: left, right: parseAnd() };
        skipWs();
      }
      return left;
    }

    function parseAnd() {
      var left = parseUnary();
      skipWs();
      while (source.slice(i, i + 2) === "&&") {
        i += 2;
        left = { type: "and", left: left, right: parseUnary() };
        skipWs();
      }
      return left;
    }

    function parseUnary() {
      skipWs();
      if (source.charAt(i) === "!") {
        i += 1;
        return { type: "not", expr: parseUnary() };
      }
      return parseComparison();
    }

    function parseComparison() {
      var left = parsePrimary();
      var op = readCompareOp();
      if (!op) return left;
      return { type: "compare", op: op, left: left, right: parsePrimary() };
    }

    function parsePrimary() {
      skipWs();
      if (source.charAt(i) === "(") {
        i += 1;
        var inner = parseOr();
        skipWs();
        expectChar(")");
        return inner;
      }
      if (source.charAt(i) === "@" || source.charAt(i) === "$") return { type: "path", path: parseNestedPath() };
      if (source.charAt(i) === "'" || source.charAt(i) === "\"") return { type: "literal", value: parseQuoted() };
      if (source.charAt(i) === "-" || /[0-9]/.test(source.charAt(i))) return { type: "literal", value: parseNumber() };
      if (keyword("true")) return { type: "literal", value: true };
      if (keyword("false")) return { type: "literal", value: false };
      if (keyword("null")) return { type: "literal", value: null };
      if (/[A-Za-z_]/.test(source.charAt(i))) fail("Functions such as length() are not supported.");
      fail("The filter expression is not valid.");
    }

    function parseFilter() {
      var expr;
      i += 1;
      skipWs();
      expectChar("(");
      expr = parseOr();
      skipWs();
      expectChar(")");
      skipWs();
      expectChar("]");
      return { kind: "filter", expr: expr };
    }

    function parseBracket() {
      var name;
      expectChar("[");
      skipWs();
      if (source.charAt(i) === "*") {
        i += 1;
        skipWs();
        expectChar("]");
        return { kind: "wildcard" };
      }
      if (source.charAt(i) === "?") return parseFilter();
      if (source.charAt(i) === "'" || source.charAt(i) === "\"") {
        name = parseQuoted();
        skipWs();
        if (source.charAt(i) === ",") fail("Union selectors such as [0,1] are not supported.");
        expectChar("]");
        return { kind: "name", name: name };
      }
      return parseSliceOrIndex();
    }

    function parseMain() {
      var path;
      skipWs();
      if (source.charAt(i) !== "$") fail("A JSONPath expression starts with $.");
      path = parseNestedPath();
      skipWs();
      if (i < source.length) fail("Unexpected " + JSON.stringify(source.charAt(i)) + " in the JSONPath.");
      return path.segments;
    }

    return { parseMain: parseMain, parseNestedPath: parseNestedPath };
  }

  function selectSelector(node, selector, rootValue) {
    if (selector.kind === "name") return selectName(node, selector.name);
    if (selector.kind === "wildcard") return childNodes(node);
    if (selector.kind === "index") return selectIndex(node, selector.index);
    if (selector.kind === "slice") return selectSlice(node, selector);
    if (selector.kind === "filter") return applyFilter(node, selector.expr, rootValue);
    return [];
  }

  function applyFilter(node, expr, rootValue) {
    var children = childNodes(node);
    var matches = [];
    var index;
    for (index = 0; index < children.length; index += 1) {
      if (truthy(expr, children[index], rootValue)) matches.push(children[index]);
    }
    return matches;
  }

  function queryNodes(ast, current, rootValue) {
    if (!ast || ast.type === "literal") return [{ path: "", value: ast ? ast.value : null }];
    if (ast.type === "path") return evalNested(ast.path, current, rootValue);
    return [{ path: "", value: truthy(ast, current, rootValue) }];
  }

  function truthy(ast, current, rootValue) {
    if (ast.type === "or") return truthy(ast.left, current, rootValue) || truthy(ast.right, current, rootValue);
    if (ast.type === "and") return truthy(ast.left, current, rootValue) && truthy(ast.right, current, rootValue);
    if (ast.type === "not") return !truthy(ast.expr, current, rootValue);
    if (ast.type === "compare") return compareAst(ast, current, rootValue);
    if (ast.type === "path") return evalNested(ast.path, current, rootValue).length > 0;
    if (ast.type === "literal") return !(ast.value === false || ast.value === null || ast.value === 0 || ast.value === "");
    return false;
  }

  function compareAst(ast, current, rootValue) {
    var left = queryNodes(ast.left, current, rootValue);
    var right = queryNodes(ast.right, current, rootValue);
    if (left.length !== 1 || right.length !== 1) return false;
    return compareValues(ast.op, left[0].value, right[0].value);
  }

  function evalNested(path, current, rootValue) {
    var start = path.root === "@"
      ? [{ path: current.path, value: current.value }]
      : [{ path: "$", value: rootValue }];
    return applySegments(start, path.segments, rootValue);
  }

  function applyDescendant(node, selector, rootValue, out) {
    var stack = [{ node: node, kids: null, index: 0, selected: false }];
    var visits = 0;
    var frame;
    var chosen;
    var childIndex;
    while (stack.length) {
      frame = stack[stack.length - 1];
      if (!frame.selected) {
        visits += 1;
        if (visits > MAX_VISITS) fail("This query visited more than 1,000,000 nodes. Narrow the path.");
        chosen = selectSelector(frame.node, selector, rootValue);
        for (childIndex = 0; childIndex < chosen.length; childIndex += 1) {
          out.push(chosen[childIndex]);
          if (out.length > MAX_MATCHES) fail("This query matched more than 100,000 values. Narrow the path.");
        }
        frame.kids = childNodes(frame.node);
        frame.selected = true;
        frame.index = 0;
      } else if (frame.index < frame.kids.length) {
        stack.push({ node: frame.kids[frame.index], kids: null, index: 0, selected: false });
        frame.index += 1;
      } else stack.pop();
    }
  }

  function applySegment(node, segment, rootValue) {
    if (segment.mode === "descendant") {
      var found = [];
      applyDescendant(node, segment.selector, rootValue, found);
      return found;
    }
    return selectSelector(node, segment.selector, rootValue);
  }

  function applySegments(nodes, segments, rootValue) {
    var current = nodes;
    var index;
    var segmentIndex;
    var next;
    var selected;
    var matchIndex;
    for (segmentIndex = 0; segmentIndex < segments.length; segmentIndex += 1) {
      next = [];
      for (index = 0; index < current.length; index += 1) {
        selected = applySegment(current[index], segments[segmentIndex], rootValue);
        for (matchIndex = 0; matchIndex < selected.length; matchIndex += 1) {
          next.push(selected[matchIndex]);
          if (next.length > MAX_MATCHES) fail("This query matched more than 100,000 values. Narrow the path.");
        }
      }
      current = next;
    }
    return current;
  }

  function evaluateJsonPath(value, expression) {
    var source = String(expression == null ? "" : expression).trim();
    var parser;
    var segments;
    var matches;
    var values = [];
    var index;
    if (!source) return { ok: false, error: "Enter a JSONPath expression." };
    try {
      parser = createParser(source);
      segments = parser.parseMain();
      matches = applySegments([{ path: "$", value: value }], segments, value);
      for (index = 0; index < matches.length; index += 1) values.push(matches[index].value);
      return { ok: true, count: matches.length, matches: matches, values: values };
    } catch (error) {
      return { ok: false, error: error && error.message ? error.message : "The JSONPath expression is not valid." };
    }
  }

  return { evaluateJsonPath: evaluateJsonPath };
});
