"use strict";

const catalog = require("./operations.json");

function parseParameters(core, input, name) {
  const raw = input(name);
  if (!raw) return {};
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    core.setFailed(
      `Action failed with error Error: ${name} must be a JSON object.`,
    );
    return null;
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    core.setFailed(
      `Action failed with error Error: ${name} must be a JSON object.`,
    );
    return null;
  }
  return value;
}

function fail(core, message) {
  core.setFailed(`Action failed with error Error: ${message}`);
  return null;
}

function createCatalogRequest(core, input, url, namespace, operationName) {
  if (!Object.hasOwn(catalog, namespace)) {
    return fail(core, "The namespace input is not supported.");
  }
  if (!Object.hasOwn(catalog[namespace], operationName)) {
    return fail(
      core,
      "The operation input is not supported for this namespace.",
    );
  }
  const operation = catalog[namespace][operationName];
  const pathParams = parseParameters(core, input, "path_parameters");
  if (!pathParams) return null;
  const queryParams = parseParameters(core, input, "query_parameters");
  if (!queryParams) return null;

  for (const [location, values] of [
    ["path", pathParams],
    ["query", queryParams],
  ]) {
    const supported = operation.parameters.filter(
      (parameter) => parameter.in === location,
    );
    for (const name of Object.keys(values)) {
      if (!supported.some((parameter) => parameter.name === name)) {
        return fail(
          core,
          `The ${name} ${location} parameter is not supported for this operation.`,
        );
      }
    }
    for (const parameter of supported) {
      if (!Object.hasOwn(values, parameter.name)) {
        if (parameter.required) {
          return fail(
            core,
            `The ${parameter.name} ${location} parameter is required.`,
          );
        }
        continue;
      }
      const value = values[parameter.name];
      if (
        typeof value !== parameter.type ||
        (parameter.type === "string" &&
          parameter.minLength &&
          value.length < parameter.minLength) ||
        (parameter.enum && !parameter.enum.includes(value)) ||
        (location === "path" &&
          (value === "" || value === "." || value === ".."))
      ) {
        return fail(
          core,
          `The ${parameter.name} ${location} parameter is invalid.`,
        );
      }
    }
  }

  let path = operation.path;
  for (const [name, value] of Object.entries(pathParams)) {
    path = path.replace(`{${name}}`, encodeURIComponent(value));
  }
  url.pathname = `${url.pathname.replace(/\/+$/, "")}${path}`;
  for (const [name, value] of Object.entries(queryParams)) {
    url.searchParams.set(name, String(value));
  }

  const clientTz = input("client_tz");
  if (
    clientTz &&
    !operation.parameters.some(
      (p) => p.in === "header" && p.name === "client_tz",
    )
  ) {
    return fail(
      core,
      "The client_tz input is not supported for this operation.",
    );
  }
  if (/[\r\n]/.test(clientTz)) {
    return fail(core, "The client_tz input must not contain line breaks.");
  }
  const rawBody = input("body");
  if (operation.body?.required && !rawBody.trim()) {
    return fail(core, "A JSON body is required for this operation.");
  }
  if (!operation.body && rawBody) {
    return fail(core, "The body input is not supported for this operation.");
  }
  let body;
  if (rawBody) {
    let parsed;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return fail(core, "The body input must be valid JSON.");
    }
    if (
      (parsed === null && !operation.body.nullable) ||
      (parsed !== null &&
        operation.body.type === "object" &&
        (typeof parsed !== "object" || Array.isArray(parsed))) ||
      (parsed !== null &&
        operation.body.type === "array" &&
        !Array.isArray(parsed))
    ) {
      return fail(
        core,
        "The body input does not match the operation's JSON type.",
      );
    }
    body = JSON.stringify(parsed);
  }
  return {
    method: operation.method,
    body,
    clientTz,
    responseType: operation.response,
    returnsTask: operation.returnsTask === true,
  };
}

module.exports = { catalog, createCatalogRequest };
