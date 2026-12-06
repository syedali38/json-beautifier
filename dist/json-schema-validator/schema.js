(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.JSONSchemaValidator = api;
})(typeof window !== "undefined" ? window : global, function () {
  var MAX_INPUT_CHARS = 12000000;
  var MAX_REF_DEPTH = 32;
  var TYPES = { string: 1, number: 1, integer: 1, boolean: 1, null: 1, object: 1, array: 1 };
  var DRAFTS = {
    "draft-07": {
      id: "draft-07",
      label: "Draft-07",
      note: "Draft-07 checks type, enum, const, required, properties, patternProperties, additionalProperties, items, additionalItems, dependencies, minimum, maximum, exclusiveMinimum, exclusiveMaximum, multipleOf, minLength, maxLength, pattern, minItems, maxItems, uniqueItems, minProperties, maxProperties, allOf, anyOf, oneOf, not, if, then, else, and a local $ref. Keywords beside $ref are ignored. String formats that are checked: email, date, date-time, uri, uuid, and ipv4. Any other format is ignored. prefixItems is not a Draft-07 keyword and is ignored. The selector on this page chooses the dialect. A $schema URL in the document does not."
    },
    "2020-12": {
      id: "2020-12",
      label: "Draft 2020-12",
      note: "Draft 2020-12 checks type, enum, const, required, properties, patternProperties, additionalProperties, prefixItems, items, dependentRequired, minimum, maximum, exclusiveMinimum, exclusiveMaximum, multipleOf, minLength, maxLength, pattern, minItems, maxItems, uniqueItems, minProperties, maxProperties, allOf, anyOf, oneOf, not, if, then, else, and a local $ref. Keywords beside $ref are also checked. format is not enforced. additionalItems and dependencies are not Draft 2020-12 keywords and are ignored. The selector on this page chooses the dialect. A $schema URL in the document does not."
    }
  };

  function fail(message) {
    var error = new Error(message);
    error.schemaError = true;
    throw error;
  }

  function isObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function typeName(value) {
    if (value === null) return "null";
    if (Array.isArray(value)) return "array";
    if (typeof value === "number") return Number.isInteger(value) ? "integer" : "number";
    return typeof value;
  }

  function matchesType(value, type) {
    if (type === "integer") return typeof value === "number" && Number.isInteger(value);
    if (type === "number") return typeof value === "number";
    if (type === "object") return isObject(value);
    if (type === "array") return Array.isArray(value);
    if (type === "null") return value === null;
    return typeof value === type;
  }

  function same(left, right) {
    var leftKeys;
    var rightKeys;
    var index;
    if (left === right) return true;
    if (left === null || right === null || typeof left !== "object" || typeof right !== "object") return false;
    if (Array.isArray(left) !== Array.isArray(right)) return false;
    if (Array.isArray(left)) {
      if (left.length !== right.length) return false;
      for (index = 0; index < left.length; index += 1) {
        if (!same(left[index], right[index])) return false;
      }
      return true;
    }
    leftKeys = Object.keys(left);
    rightKeys = Object.keys(right);
    if (leftKeys.length !== rightKeys.length) return false;
    for (index = 0; index < leftKeys.length; index += 1) {
      if (!Object.prototype.hasOwnProperty.call(right, leftKeys[index])) return false;
      if (!same(left[leftKeys[index]], right[leftKeys[index]])) return false;
    }
    return true;
  }

  function pointer(parent, token) {
    var text = String(token).replace(/~/g, "~0").replace(/\//g, "~1");
    if (parent === "/") return "/" + text;
    return parent + "/" + text;
  }

  function quote(value) {
    return JSON.stringify(value);
  }

  function add(ctx, path, keyword, message) {
    ctx.errors.push({ instancePath: path, keyword: keyword, message: message });
  }

  function compilePattern(pattern) {
    try {
      return new RegExp(pattern, "u");
    } catch (error) {
      try {
        return new RegExp(pattern);
      } catch (fallback) {
        fail("The pattern " + pattern + " is not a valid regular expression in this browser.");
      }
    }
  }

  function decodeToken(token) {
    return token.replace(/~1/g, "/").replace(/~0/g, "~");
  }

  function resolveRef(ref, ctx) {
    var pointerText;
    var parts;
    var node;
    var index;
    var token;
    if (typeof ref !== "string" || ref.charAt(0) !== "#") {
      fail("Only a local $ref that starts with # is resolved. This page does not load an external schema.");
    }
    pointerText = ref.slice(1);
    if (pointerText === "") return ctx.root;
    if (pointerText.charAt(0) !== "/") fail("A $ref must be a JSON pointer such as #/$defs/name.");
    parts = pointerText.split("/").slice(1);
    node = ctx.root;
    for (index = 0; index < parts.length; index += 1) {
      token = decodeToken(parts[index]);
      if (Array.isArray(node) && /^(0|[1-9]\d*)$/.test(token) && Number(token) < node.length) node = node[Number(token)];
      else if (isObject(node) && Object.prototype.hasOwnProperty.call(node, token)) node = node[token];
      else fail("The $ref " + ref + " does not point at a schema in this document.");
    }
    return node;
  }

  function isolated(ctx, fn) {
    var start = ctx.errors.length;
    fn();
    return ctx.errors.splice(start);
  }

  function assertNumberKeyword(value, name) {
    if (typeof value !== "number") fail("The " + name + " keyword must be a number in Draft-07 and Draft 2020-12.");
  }

  function checkFormat(value, format) {
    if (format === "email") return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    if (format === "date") return validDate(value);
    if (format === "date-time") return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(value) && validDate(value.slice(0, 10));
    if (format === "uuid") return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
    if (format === "ipv4") return validIpv4(value);
    if (format === "uri") {
      try {
        return Boolean(new URL(value).protocol);
      } catch (error) {
        return false;
      }
    }
    return null;
  }

  function validDate(value) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    var date;
    if (!match) return false;
    date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    return date.getUTCFullYear() === Number(match[1]) && date.getUTCMonth() === Number(match[2]) - 1 && date.getUTCDate() === Number(match[3]);
  }

  function validIpv4(value) {
    var parts = value.split(".");
    var index;
    if (parts.length !== 4) return false;
    for (index = 0; index < 4; index += 1) {
      if (!/^(0|[1-9]\d{0,2})$/.test(parts[index])) return false;
      if (Number(parts[index]) > 255) return false;
    }
    return true;
  }

  function previewList(values) {
    var shown = values.slice(0, 8).map(quote).join(", ");
    if (values.length > 8) shown += ", and " + (values.length - 8) + " more";
    return shown;
  }

  function applyKeywords(instance, schema, ctx, path) {
    var types;
    var index;
    var matched;
    var keys;
    var patternKeys;
    var seen;
    var regexes;
    if (schema.type !== undefined) {
      types = Array.isArray(schema.type) ? schema.type : [schema.type];
      if (!types.length) fail("The type keyword must name at least one type.");
      for (index = 0; index < types.length; index += 1) {
        if (!TYPES[types[index]]) fail("The type keyword contains an unknown type.");
      }
      matched = false;
      for (index = 0; index < types.length; index += 1) {
        if (matchesType(instance, types[index])) matched = true;
      }
      if (!matched) add(ctx, path, "type", "Expected " + types.join(" or ") + " but received " + typeName(instance) + ".");
    }
    if (schema.enum !== undefined) {
      if (!Array.isArray(schema.enum) || !schema.enum.length) fail("The enum keyword must be a non-empty array.");
      matched = false;
      for (index = 0; index < schema.enum.length; index += 1) {
        if (same(schema.enum[index], instance)) matched = true;
      }
      if (!matched) add(ctx, path, "enum", "Expected one of " + previewList(schema.enum) + ".");
    }
    if (Object.prototype.hasOwnProperty.call(schema, "const") && !same(schema.const, instance)) {
      add(ctx, path, "const", "Expected " + quote(schema.const) + ".");
    }
    if (typeof instance === "number") applyNumeric(instance, schema, ctx, path);
    if (typeof instance === "string") applyString(instance, schema, ctx, path);
    if (Array.isArray(instance)) applyArray(instance, schema, ctx, path);
    if (isObject(instance)) applyObject(instance, schema, ctx, path);
    if (schema.allOf !== undefined) applyAllOf(instance, schema.allOf, ctx, path);
    if (schema.anyOf !== undefined) applyAnyOf(instance, schema.anyOf, ctx, path);
    if (schema.oneOf !== undefined) applyOneOf(instance, schema.oneOf, ctx, path);
    if (schema.not !== undefined) applyNot(instance, schema.not, ctx, path);
    if (schema.if !== undefined) applyIf(instance, schema, ctx, path);
  }

  function applyNumeric(instance, schema, ctx, path) {
    var quotient;
    if (schema.minimum !== undefined) {
      assertNumberKeyword(schema.minimum, "minimum");
      if (instance < schema.minimum) add(ctx, path, "minimum", "Expected a number greater than or equal to " + schema.minimum + ".");
    }
    if (schema.maximum !== undefined) {
      assertNumberKeyword(schema.maximum, "maximum");
      if (instance > schema.maximum) add(ctx, path, "maximum", "Expected a number less than or equal to " + schema.maximum + ".");
    }
    if (schema.exclusiveMinimum !== undefined) {
      assertNumberKeyword(schema.exclusiveMinimum, "exclusiveMinimum");
      if (instance <= schema.exclusiveMinimum) add(ctx, path, "exclusiveMinimum", "Expected a number greater than " + schema.exclusiveMinimum + ".");
    }
    if (schema.exclusiveMaximum !== undefined) {
      assertNumberKeyword(schema.exclusiveMaximum, "exclusiveMaximum");
      if (instance >= schema.exclusiveMaximum) add(ctx, path, "exclusiveMaximum", "Expected a number less than " + schema.exclusiveMaximum + ".");
    }
    if (schema.multipleOf !== undefined) {
      assertNumberKeyword(schema.multipleOf, "multipleOf");
      if (schema.multipleOf <= 0) fail("The multipleOf keyword must be greater than 0.");
      quotient = instance / schema.multipleOf;
      if (Math.abs(quotient - Math.round(quotient)) > 1e-8) add(ctx, path, "multipleOf", "Expected a multiple of " + schema.multipleOf + ".");
    }
  }

  function applyString(instance, schema, ctx, path) {
    var formatResult;
    if (schema.minLength !== undefined) {
      if (typeof schema.minLength !== "number") fail("The minLength keyword must be a number.");
      if (instance.length < schema.minLength) add(ctx, path, "minLength", "Expected a string with at least " + schema.minLength + " characters.");
    }
    if (schema.maxLength !== undefined) {
      if (typeof schema.maxLength !== "number") fail("The maxLength keyword must be a number.");
      if (instance.length > schema.maxLength) add(ctx, path, "maxLength", "Expected a string with at most " + schema.maxLength + " characters.");
    }
    if (schema.pattern !== undefined) {
      if (typeof schema.pattern !== "string") fail("The pattern keyword must be a string.");
      if (!compilePattern(schema.pattern).test(instance)) add(ctx, path, "pattern", "Expected a string matching /" + schema.pattern + "/.");
    }
    if (ctx.draft === "draft-07" && typeof schema.format === "string") {
      formatResult = checkFormat(instance, schema.format);
      if (formatResult === false) add(ctx, path, "format", "Expected a string in " + schema.format + " format.");
    }
  }

  function applyArray(instance, schema, ctx, path) {
    var index;
    var prefix;
    if (schema.minItems !== undefined) {
      if (typeof schema.minItems !== "number") fail("The minItems keyword must be a number.");
      if (instance.length < schema.minItems) add(ctx, path, "minItems", "Expected an array with at least " + schema.minItems + " items.");
    }
    if (schema.maxItems !== undefined) {
      if (typeof schema.maxItems !== "number") fail("The maxItems keyword must be a number.");
      if (instance.length > schema.maxItems) add(ctx, path, "maxItems", "Expected an array with at most " + schema.maxItems + " items.");
    }
    if (schema.uniqueItems === true) {
      for (index = 0; index < instance.length; index += 1) {
        for (var later = index + 1; later < instance.length; later += 1) {
          if (same(instance[index], instance[later])) {
            add(ctx, path, "uniqueItems", "Expected every array item to be unique.");
            index = instance.length;
            break;
          }
        }
      }
    }
    if (ctx.draft === "draft-07") applyDraft07Items(instance, schema, ctx, path);
    else apply2020Items(instance, schema, ctx, path);
  }

  function applyDraft07Items(instance, schema, ctx, path) {
    var index;
    if (schema.items === undefined) return;
    if (Array.isArray(schema.items)) {
      for (index = 0; index < instance.length; index += 1) {
        if (index < schema.items.length) validateSchema(instance[index], schema.items[index], ctx, pointer(path, index));
        else if (schema.additionalItems === false) add(ctx, pointer(path, index), "additionalItems", "Array item " + index + " is not allowed.");
        else if (schema.additionalItems !== undefined && schema.additionalItems !== true) validateSchema(instance[index], schema.additionalItems, ctx, pointer(path, index));
      }
      return;
    }
    for (index = 0; index < instance.length; index += 1) validateSchema(instance[index], schema.items, ctx, pointer(path, index));
  }

  function apply2020Items(instance, schema, ctx, path) {
    var prefix = [];
    var index;
    if (schema.prefixItems !== undefined) {
      if (!Array.isArray(schema.prefixItems)) fail("In Draft 2020-12, prefixItems must be an array of schemas.");
      prefix = schema.prefixItems;
    }
    if (schema.items !== undefined && schema.items !== true && schema.items !== false && !isObject(schema.items)) {
      fail("In Draft 2020-12, items must be a schema object or a boolean. Use prefixItems for positional items.");
    }
    for (index = 0; index < instance.length; index += 1) {
      if (index < prefix.length) validateSchema(instance[index], prefix[index], ctx, pointer(path, index));
      else if (schema.items === false) add(ctx, pointer(path, index), "items", "Array item " + index + " is not allowed.");
      else if (schema.items !== undefined && schema.items !== true) validateSchema(instance[index], schema.items, ctx, pointer(path, index));
    }
  }

  function applyObject(instance, schema, ctx, path) {
    var keys = Object.keys(instance);
    var defined = [];
    var patterns = [];
    var index;
    var key;
    var patternIndex;
    var matchedByPattern;
    if (schema.minProperties !== undefined) {
      if (typeof schema.minProperties !== "number") fail("The minProperties keyword must be a number.");
      if (keys.length < schema.minProperties) add(ctx, path, "minProperties", "Expected an object with at least " + schema.minProperties + " properties.");
    }
    if (schema.maxProperties !== undefined) {
      if (typeof schema.maxProperties !== "number") fail("The maxProperties keyword must be a number.");
      if (keys.length > schema.maxProperties) add(ctx, path, "maxProperties", "Expected an object with at most " + schema.maxProperties + " properties.");
    }
    if (schema.required !== undefined) {
      if (!Array.isArray(schema.required)) fail("The required keyword must be an array of strings.");
      for (index = 0; index < schema.required.length; index += 1) {
        if (typeof schema.required[index] !== "string") fail("The required keyword must be an array of strings.");
        if (!Object.prototype.hasOwnProperty.call(instance, schema.required[index])) {
          add(ctx, path, "required", "Missing required property " + quote(schema.required[index]) + ".");
        }
      }
    }
    if (schema.properties !== undefined) {
      if (!isObject(schema.properties)) fail("The properties keyword must be an object.");
      defined = Object.keys(schema.properties);
      for (index = 0; index < defined.length; index += 1) {
        key = defined[index];
        if (Object.prototype.hasOwnProperty.call(instance, key)) validateSchema(instance[key], schema.properties[key], ctx, pointer(path, key));
      }
    }
    if (schema.patternProperties !== undefined) {
      if (!isObject(schema.patternProperties)) fail("The patternProperties keyword must be an object.");
      Object.keys(schema.patternProperties).forEach(function (pattern) {
        patterns.push({ regex: compilePattern(pattern), schema: schema.patternProperties[pattern] });
      });
      for (index = 0; index < keys.length; index += 1) {
        for (patternIndex = 0; patternIndex < patterns.length; patternIndex += 1) {
          if (patterns[patternIndex].regex.test(keys[index])) validateSchema(instance[keys[index]], patterns[patternIndex].schema, ctx, pointer(path, keys[index]));
        }
      }
    }
    if (schema.additionalProperties !== undefined) {
      for (index = 0; index < keys.length; index += 1) {
        key = keys[index];
        if (defined.indexOf(key) !== -1) continue;
        matchedByPattern = false;
        for (patternIndex = 0; patternIndex < patterns.length; patternIndex += 1) {
          if (patterns[patternIndex].regex.test(key)) matchedByPattern = true;
        }
        if (matchedByPattern) continue;
        if (schema.additionalProperties === false) add(ctx, pointer(path, key), "additionalProperties", "Property " + quote(key) + " is not allowed.");
        else if (schema.additionalProperties !== true) validateSchema(instance[key], schema.additionalProperties, ctx, pointer(path, key));
      }
    }
    if (ctx.draft === "draft-07" && schema.dependencies !== undefined) applyDependencies(instance, schema.dependencies, ctx, path);
    if (ctx.draft === "2020-12" && schema.dependentRequired !== undefined) applyDependentRequired(instance, schema.dependentRequired, ctx, path);
  }

  function applyDependencies(instance, dependencies, ctx, path) {
    var names;
    var index;
    var dep;
    var depIndex;
    if (!isObject(dependencies)) fail("The dependencies keyword must be an object.");
    names = Object.keys(dependencies);
    for (index = 0; index < names.length; index += 1) {
      if (!Object.prototype.hasOwnProperty.call(instance, names[index])) continue;
      dep = dependencies[names[index]];
      if (Array.isArray(dep)) {
        for (depIndex = 0; depIndex < dep.length; depIndex += 1) {
          if (!Object.prototype.hasOwnProperty.call(instance, dep[depIndex])) add(ctx, path, "dependencies", "Property " + quote(names[index]) + " requires " + quote(dep[depIndex]) + ".");
        }
      } else validateSchema(instance, dep, ctx, path);
    }
  }

  function applyDependentRequired(instance, dependencies, ctx, path) {
    var names;
    var index;
    var dep;
    var depIndex;
    if (!isObject(dependencies)) fail("The dependentRequired keyword must be an object.");
    names = Object.keys(dependencies);
    for (index = 0; index < names.length; index += 1) {
      if (!Object.prototype.hasOwnProperty.call(instance, names[index])) continue;
      dep = dependencies[names[index]];
      if (!Array.isArray(dep)) fail("Each dependentRequired entry must be an array of strings.");
      for (depIndex = 0; depIndex < dep.length; depIndex += 1) {
        if (!Object.prototype.hasOwnProperty.call(instance, dep[depIndex])) add(ctx, path, "dependentRequired", "Property " + quote(names[index]) + " requires " + quote(dep[depIndex]) + ".");
      }
    }
  }

  function applyAllOf(instance, list, ctx, path) {
    var index;
    if (!Array.isArray(list)) fail("The allOf keyword must be an array of schemas.");
    for (index = 0; index < list.length; index += 1) validateSchema(instance, list[index], ctx, path);
  }

  function applyAnyOf(instance, list, ctx, path) {
    var index;
    var branch;
    if (!Array.isArray(list) || !list.length) fail("The anyOf keyword must be a non-empty array of schemas.");
    for (index = 0; index < list.length; index += 1) {
      branch = isolated(ctx, function () { validateSchema(instance, list[index], ctx, path); });
      if (!branch.length) return;
    }
    add(ctx, path, "anyOf", "The value did not match any schema in anyOf.");
  }

  function applyOneOf(instance, list, ctx, path) {
    var index;
    var matches = 0;
    var branch;
    if (!Array.isArray(list) || !list.length) fail("The oneOf keyword must be a non-empty array of schemas.");
    for (index = 0; index < list.length; index += 1) {
      branch = isolated(ctx, function () { validateSchema(instance, list[index], ctx, path); });
      if (!branch.length) matches += 1;
    }
    if (matches !== 1) add(ctx, path, "oneOf", "Expected the value to match exactly one schema in oneOf. It matched " + matches + ".");
  }

  function applyNot(instance, schema, ctx, path) {
    var branch = isolated(ctx, function () { validateSchema(instance, schema, ctx, path); });
    if (!branch.length) add(ctx, path, "not", "The value matches a schema it must not match.");
  }

  function applyIf(instance, schema, ctx, path) {
    var branch = isolated(ctx, function () { validateSchema(instance, schema.if, ctx, path); });
    if (!branch.length) {
      if (schema.then !== undefined) validateSchema(instance, schema.then, ctx, path);
    } else if (schema.else !== undefined) validateSchema(instance, schema.else, ctx, path);
  }

  function validateSchema(instance, schema, ctx, path) {
    var target;
    if (schema === true) return;
    if (schema === false) {
      add(ctx, path, "false", "No value is allowed here.");
      return;
    }
    if (!isObject(schema)) fail("Each schema must be an object or a boolean.");
    if (typeof schema.$ref === "string") {
      if (ctx.depth >= MAX_REF_DEPTH) fail("A $ref chain is deeper than " + MAX_REF_DEPTH + ".");
      target = resolveRef(schema.$ref, ctx);
      ctx.depth += 1;
      validateSchema(instance, target, ctx, path);
      ctx.depth -= 1;
      if (ctx.draft === "draft-07") return;
    }
    applyKeywords(instance, schema, ctx, path);
  }

  function parseJson(text, label) {
    var source = String(text == null ? "" : text);
    if (!source.trim()) return { ok: false, error: "Paste " + label + " to validate." };
    if (source.length > MAX_INPUT_CHARS) return { ok: false, error: "This " + label + " is longer than 12,000,000 characters." };
    try {
      return { ok: true, value: JSON.parse(source) };
    } catch (error) {
      return { ok: false, error: "This " + label + " is not valid JSON. " + (error && error.message ? error.message : "It could not be parsed.") };
    }
  }

  function validateJsonSchema(data, schema, draft) {
    var info = DRAFTS[draft];
    var ctx;
    if (!info) return { ok: false, error: "Choose Draft-07 or Draft 2020-12." };
    try {
      ctx = { draft: draft, root: schema, errors: [], depth: 0 };
      validateSchema(data, schema, ctx, "/");
      return { ok: true, valid: ctx.errors.length === 0, draft: info.label, errors: ctx.errors };
    } catch (error) {
      return { ok: false, error: "The schema is not valid. " + (error && error.message ? error.message : "It could not be checked.") };
    }
  }

  function validateDocument(dataText, schemaText, draft) {
    var data = parseJson(dataText, "JSON data");
    var schema;
    if (!data.ok) return data;
    schema = parseJson(schemaText, "JSON schema");
    if (!schema.ok) return schema;
    return validateJsonSchema(data.value, schema.value, draft);
  }

  function draftInfo(draft) {
    return DRAFTS[draft] || null;
  }

  return {
    parseJson: parseJson,
    validateJsonSchema: validateJsonSchema,
    validateDocument: validateDocument,
    draftInfo: draftInfo
  };
});
