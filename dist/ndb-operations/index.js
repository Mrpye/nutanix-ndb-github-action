/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ({

/***/ 2613:
/***/ ((module) => {

module.exports = require("assert");

/***/ }),

/***/ 5317:
/***/ ((module) => {

module.exports = require("child_process");

/***/ }),

/***/ 6982:
/***/ ((module) => {

module.exports = require("crypto");

/***/ }),

/***/ 4434:
/***/ ((module) => {

module.exports = require("events");

/***/ }),

/***/ 9896:
/***/ ((module) => {

module.exports = require("fs");

/***/ }),

/***/ 8611:
/***/ ((module) => {

module.exports = require("http");

/***/ }),

/***/ 5692:
/***/ ((module) => {

module.exports = require("https");

/***/ }),

/***/ 9278:
/***/ ((module) => {

module.exports = require("net");

/***/ }),

/***/ 4589:
/***/ ((module) => {

module.exports = require("node:assert");

/***/ }),

/***/ 6698:
/***/ ((module) => {

module.exports = require("node:async_hooks");

/***/ }),

/***/ 4573:
/***/ ((module) => {

module.exports = require("node:buffer");

/***/ }),

/***/ 7540:
/***/ ((module) => {

module.exports = require("node:console");

/***/ }),

/***/ 7598:
/***/ ((module) => {

module.exports = require("node:crypto");

/***/ }),

/***/ 3053:
/***/ ((module) => {

module.exports = require("node:diagnostics_channel");

/***/ }),

/***/ 610:
/***/ ((module) => {

module.exports = require("node:dns");

/***/ }),

/***/ 8474:
/***/ ((module) => {

module.exports = require("node:events");

/***/ }),

/***/ 7067:
/***/ ((module) => {

module.exports = require("node:http");

/***/ }),

/***/ 2467:
/***/ ((module) => {

module.exports = require("node:http2");

/***/ }),

/***/ 4708:
/***/ ((module) => {

module.exports = require("node:https");

/***/ }),

/***/ 7030:
/***/ ((module) => {

module.exports = require("node:net");

/***/ }),

/***/ 643:
/***/ ((module) => {

module.exports = require("node:perf_hooks");

/***/ }),

/***/ 1792:
/***/ ((module) => {

module.exports = require("node:querystring");

/***/ }),

/***/ 7075:
/***/ ((module) => {

module.exports = require("node:stream");

/***/ }),

/***/ 1692:
/***/ ((module) => {

module.exports = require("node:tls");

/***/ }),

/***/ 3136:
/***/ ((module) => {

module.exports = require("node:url");

/***/ }),

/***/ 7975:
/***/ ((module) => {

module.exports = require("node:util");

/***/ }),

/***/ 3429:
/***/ ((module) => {

module.exports = require("node:util/types");

/***/ }),

/***/ 5919:
/***/ ((module) => {

module.exports = require("node:worker_threads");

/***/ }),

/***/ 8522:
/***/ ((module) => {

module.exports = require("node:zlib");

/***/ }),

/***/ 857:
/***/ ((module) => {

module.exports = require("os");

/***/ }),

/***/ 6928:
/***/ ((module) => {

module.exports = require("path");

/***/ }),

/***/ 3193:
/***/ ((module) => {

module.exports = require("string_decoder");

/***/ }),

/***/ 3557:
/***/ ((module) => {

module.exports = require("timers");

/***/ }),

/***/ 4756:
/***/ ((module) => {

module.exports = require("tls");

/***/ }),

/***/ 9023:
/***/ ((module) => {

module.exports = require("util");

/***/ }),

/***/ 531:
/***/ ((module, __unused_webpack_exports, __nccwpck_require__) => {



const catalog = __nccwpck_require__(5963);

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


/***/ }),

/***/ 2116:
/***/ ((module, __unused_webpack_exports, __nccwpck_require__) => {



/**
 * GitHub Action entry point for Nutanix NDB database and database server operations.
 * It validates action inputs, sends one API request, and publishes the JSON
 * response without logging credentials, request bodies, or response data.
 */
const http = __nccwpck_require__(7067);
const https = __nccwpck_require__(4708);
const { catalog, createCatalogRequest } = __nccwpck_require__(531);

// Describe the supported endpoints and their operation-specific inputs.
const operations = {
  list: {
    method: "GET",
    query: [
      "value_type",
      "value",
      "detailed",
      "load_dbserver_cluster",
      "order_by_dbserver_cluster",
      "order_by_dbserver_logical_cluster",
      "time_zone",
    ],
  },
  provision: { method: "POST", body: "required" },
  get: {
    method: "GET",
    id: true,
    query: ["value_type", "detailed", "load_dbserver_cluster", "time_zone"],
  },
  update: {
    method: "PATCH",
    id: true,
    body: "required",
    query: ["set_lcm_config", "unset_lcm_config"],
  },
  deregister: { method: "DELETE", id: true, body: "optional" },
  dbservers_list: {
    method: "GET",
    path: "/dbservers",
    query: [
      "value_type",
      "value",
      "load_dbserver_cluster",
      "load_databases",
      "load_clones",
      "detailed",
      "load_metrics",
      "time_zone",
    ],
  },
  dbservers_provision: {
    method: "POST",
    path: "/dbservers/provision",
    body: "required",
  },
  dbservers_register: {
    method: "POST",
    path: "/dbservers/register",
    body: "optional",
  },
  dbservers_get: {
    method: "GET",
    dbserverId: true,
    query: [
      "value_type",
      "load_dbserver_cluster",
      "load_databases",
      "load_clones",
      "load_metrics",
      "detailed",
      "curator",
      "time_zone",
    ],
  },
  dbservers_update: {
    method: "PUT",
    dbserverId: true,
    body: "required",
    query: ["set_lcm_config", "unset_lcm_config"],
  },
  dbservers_deregister: {
    method: "DELETE",
    dbserverId: true,
    body: "required",
  },
  dbservers_patch: {
    method: "POST",
    dbserverId: true,
    body: "optional",
    suffix: "/patch",
  },
};
const queryInputs = [
  ...new Set(
    Object.values(operations).flatMap((operation) => operation.query || []),
  ),
];
const booleanInputs = new Set([
  "detailed",
  "load_dbserver_cluster",
  "order_by_dbserver_cluster",
  "order_by_dbserver_logical_cluster",
  "set_lcm_config",
  "unset_lcm_config",
  "load_databases",
  "load_clones",
  "load_metrics",
  "curator",
]);

/**
 * Report an expected failure and return a sentinel that stops the action.
 * @param {object} core GitHub Actions core API.
 * @param {string} message Safe error description.
 * @returns {null}
 */
function fail(core, message) {
  const err = new Error(message);
  core.setFailed(`Action failed with error ${err}`);
  return null;
}

function createHeaders(core, body, authorization, username, password) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    headers["Content-Length"] = Buffer.byteLength(body);
  }
  if (authorization) {
    headers.Authorization = authorization;
  } else if (username) {
    headers.Authorization = `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`;
    core.setSecret(headers.Authorization);
  }
  return headers;
}

/**
 * Read and validate action inputs, then construct the NDB request.
 * @returns {Promise<object|null>} Request options, or null after reporting an error.
 */
async function createRequestOptions() {
  const core = await __nccwpck_require__.e(/* import() */ 421).then(__nccwpck_require__.bind(__nccwpck_require__, 6421));
  // Preserve whitespace in inputs, including credentials and lookup values.
  const input = (name) => core.getInput(name, { trimWhitespace: false });
  const username = input("username");
  const password = input("password");
  const authorization = input("authorization");
  for (const secret of [username, password, authorization]) {
    if (secret) core.setSecret(secret);
  }

  // Restrict the API URL before constructing paths or sending credentials.
  const baseUrl = input("base_url").trim();
  if (!baseUrl) return fail(core, "The base_url input is required.");

  let url;
  try {
    url = new URL(baseUrl);
  } catch {
    return fail(core, "The base_url input must be a valid HTTP or HTTPS URL.");
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    return fail(
      core,
      "The base_url input must be an HTTP or HTTPS URL without credentials, query, or fragment.",
    );
  }

  if ((username && !password) || (!username && password)) {
    return fail(
      core,
      "Both username and password are required for Basic authentication.",
    );
  }
  if (authorization && username) {
    return fail(
      core,
      "Use either authorization or username and password, not both.",
    );
  }
  if ((authorization || username) && url.protocol !== "https:") {
    return fail(core, "Authentication requires an HTTPS base_url.");
  }
  if (/[\r\n]/.test(authorization)) {
    return fail(core, "The authorization input must not contain line breaks.");
  }

  // Optionally allow self-signed or otherwise untrusted TLS certificates.
  const ignoreSslErrors = input("ignore_ssl_errors") || "false";
  if (ignoreSslErrors !== "true" && ignoreSslErrors !== "false") {
    return fail(core, "The ignore_ssl_errors input must be true or false.");
  }

  // Select an endpoint and validate its identifier and query parameters.
  const namespaceInput = input("namespace");
  const namespace = namespaceInput || "database";
  if (!Object.hasOwn(catalog, namespace)) {
    return fail(core, "The namespace input is not supported.");
  }
  const requestedOperation = input("operation") || "list";
  if (
    namespaceInput === "database" &&
    requestedOperation.startsWith("dbservers_")
  ) {
    return fail(
      core,
      "The operation input is not supported for the database namespace.",
    );
  }
  const operationName =
    namespace === "dbserver" && !requestedOperation.startsWith("dbservers_")
      ? `dbservers_${requestedOperation}`
      : requestedOperation;
  const legacyOperation =
    (namespace === "database" || namespace === "dbserver") &&
    Object.hasOwn(operations, operationName);
  if (!legacyOperation) {
    for (const name of ["database_id", "dbserver_id", ...queryInputs]) {
      if (input(name)) {
        return fail(
          core,
          `The ${name} input is not supported for this operation; use path_parameters or query_parameters.`,
        );
      }
    }
    const request = createCatalogRequest(
      core,
      input,
      url,
      namespace,
      requestedOperation,
    );
    if (!request) return null;
    const headers = createHeaders(
      core,
      request.body,
      authorization,
      username,
      password,
    );
    if (request.clientTz) headers.client_tz = request.clientTz;
    return {
      url,
      headers,
      method: request.method,
      body: request.body,
      operation: requestedOperation,
      namespace,
      generic: true,
      responseType: request.responseType,
      returnsTask: request.returnsTask,
      ignoreSslErrors: ignoreSslErrors === "true",
    };
  }
  for (const name of ["path_parameters", "query_parameters", "client_tz"]) {
    if (input(name))
      return fail(
        core,
        `The ${name} input is not supported for this operation.`,
      );
  }
  if (!Object.hasOwn(operations, operationName)) {
    return fail(
      core,
      "The operation input must be a supported database or database server operation.",
    );
  }
  const operation = operations[operationName];
  const databaseId = input("database_id");
  if (
    operation.id &&
    (!databaseId.trim() || databaseId === "." || databaseId === "..")
  ) {
    return fail(core, "A valid database_id is required for this operation.");
  }
  if (!operation.id && databaseId) {
    return fail(
      core,
      "The database_id input is not supported for this operation.",
    );
  }
  const dbserverId = input("dbserver_id");
  if (
    operation.dbserverId &&
    (!dbserverId.trim() || dbserverId === "." || dbserverId === "..")
  ) {
    return fail(core, "A valid dbserver_id is required for this operation.");
  }
  if (!operation.dbserverId && dbserverId) {
    return fail(
      core,
      "The dbserver_id input is not supported for this operation.",
    );
  }
  const suffix = operation.id
    ? `/${encodeURIComponent(databaseId)}`
    : operationName === "provision"
      ? "/provision"
      : "";
  const path =
    operation.path ||
    (operation.dbserverId
      ? `/dbservers/${encodeURIComponent(dbserverId)}${operation.suffix || ""}`
      : `/databases${suffix}`);
  url.pathname = `${url.pathname.replace(/\/+$/, "")}${path}`;
  for (const name of queryInputs) {
    const value = input(name);
    if (!value) continue;
    if (!operation.query?.includes(name)) {
      return fail(
        core,
        `The ${name} input is not supported for this operation.`,
      );
    }
    if (booleanInputs.has(name) && value !== "true" && value !== "false") {
      return fail(core, `The ${name} input must be true or false.`);
    }
    if (
      operationName === "get" &&
      name === "value_type" &&
      !["id", "name", "database-name"].includes(value)
    ) {
      return fail(
        core,
        "The value_type input must be id, name, or database-name for get.",
      );
    }
    if (
      operationName === "dbservers_get" &&
      name === "value_type" &&
      ![
        "id",
        "ip",
        "name",
        "vm-cluster-name",
        "vm-cluster-uuid",
        "dbserver-cluster-id",
        "nx-cluster-id",
        "fqdn",
      ].includes(value)
    ) {
      return fail(core, "The value_type input is not valid for dbservers_get.");
    }
    url.searchParams.set(name, value);
  }

  // Database server register and patch also accept a JSON null body.
  const rawBody = input("body");
  if (operation.body === "required" && !rawBody.trim()) {
    return fail(core, "A JSON object body is required for this operation.");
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
      return fail(core, "The body input must be a valid JSON object.");
    }
    if (
      (parsed === null &&
        !["dbservers_register", "dbservers_patch"].includes(operationName)) ||
      (parsed !== null && (typeof parsed !== "object" || Array.isArray(parsed)))
    ) {
      return fail(
        core,
        "The body input must be a valid JSON object, or null when supported.",
      );
    }
    body = JSON.stringify(parsed);
  }

  // Build headers after validation and mask the derived Basic credential too.
  const headers = createHeaders(core, body, authorization, username, password);
  return {
    url,
    headers,
    method: operation.method,
    body,
    operation: operationName,
    ignoreSslErrors: ignoreSslErrors === "true",
  };
}

/**
 * Send a timed NDB request and validate the shape of its JSON response.
 * @param {object} options Validated request options.
 * @returns {Promise<object|object[]|null>} Parsed response, or null after reporting an error.
 */
async function fetchDatabases({
  url,
  headers,
  method,
  body,
  operation,
  ignoreSslErrors,
  generic,
  responseType,
}) {
  const core = await __nccwpck_require__.e(/* import() */ 421).then(__nccwpck_require__.bind(__nccwpck_require__, 6421));
  return new Promise((resolve) => {
    let settled = false;
    const failRequest = (message) => {
      if (settled) return;
      settled = true;
      resolve(fail(core, message));
    };
    const transport = url.protocol === "https:" ? https : http;
    // Only applies to HTTPS; disables certificate validation when requested.
    const tlsOptions = {};
    if (ignoreSslErrors && url.protocol === "https:") {
      core.warning(
        "SSL certificate validation is disabled by the ignore_ssl_errors input.",
      );
      tlsOptions.rejectUnauthorized = false;
    }
    const signal = AbortSignal.timeout(30000);
    const request = transport.request(
      url,
      { method, headers, signal, ...tlsOptions },
      (response) => {
        if (
          generic
            ? response.statusCode < 200 || response.statusCode >= 300
            : response.statusCode !== 200
        ) {
          response.resume();
          failRequest(`NDB returned HTTP ${response.statusCode}.`);
          return;
        }
        // Collect the response without exposing its contents in logs or errors.
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("error", () =>
          failRequest("Failed to read the NDB response."),
        );
        response.on("aborted", () =>
          failRequest(
            signal.aborted
              ? "Request timed out."
              : "The NDB response was interrupted.",
          ),
        );
        response.on("end", () => {
          if (generic) {
            const text = Buffer.concat(chunks).toString("utf8");
            let value;
            if (!text && responseType === "any") {
              value = "";
            } else {
              try {
                value = JSON.parse(text);
              } catch {
                const contentType = response.headers["content-type"] || "";
                if (
                  responseType !== "any" ||
                  /(?:application\/json|\+json)(?:\s*;|$)/i.test(contentType)
                ) {
                  failRequest("NDB returned invalid JSON.");
                  return;
                }
                value = text;
              }
            }
            if (
              (responseType === "array" && !Array.isArray(value)) ||
              (responseType === "object" &&
                (!value || typeof value !== "object" || Array.isArray(value)))
            ) {
              failRequest(
                `NDB returned JSON that is not ${responseType === "array" ? "an array" : "an object"}.`,
              );
              return;
            }
            if (!settled) {
              settled = true;
              resolve({ value });
            }
            return;
          }
          let databases;
          try {
            databases = JSON.parse(Buffer.concat(chunks).toString("utf8"));
          } catch {
            failRequest("NDB returned invalid JSON.");
            return;
          }
          if (
            (operation === "list" || operation === "dbservers_list") &&
            !Array.isArray(databases)
          ) {
            failRequest(
              operation === "list"
                ? "NDB returned JSON that is not an array of databases."
                : "NDB returned JSON that is not an array of database servers.",
            );
            return;
          }
          if (
            operation !== "list" &&
            operation !== "dbservers_list" &&
            (!databases ||
              typeof databases !== "object" ||
              Array.isArray(databases))
          ) {
            failRequest("NDB returned JSON that is not an object.");
            return;
          }
          if (!settled) {
            settled = true;
            resolve(databases);
          }
        });
      },
    );
    request.on("error", (error) => {
      failRequest(
        signal.aborted
          ? "Request timed out."
          : `NDB request failed${error.code && /^[A-Z0-9_]+$/.test(error.code) ? ` (${error.code})` : ""}.`,
      );
    });
    request.end(body);
  });
}

/**
 * Execute the action and report failures as GitHub Actions annotations.
 * @returns {Promise<void>}
 */
async function main() {
  const core = await __nccwpck_require__.e(/* import() */ 421).then(__nccwpck_require__.bind(__nccwpck_require__, 6421));
  try {
    if (!process.env.GITHUB_OUTPUT) {
      fail(core, "GITHUB_OUTPUT is not set.");
      return;
    }
    core.debug("Validating NDB action inputs.");
    const options = await createRequestOptions();
    if (!options) return;
    const resource = options.generic
      ? options.namespace
      : options.operation.startsWith("dbservers_")
        ? "database server"
        : "database";
    core.info(`Running NDB ${resource} ${options.operation} operation.`);
    const result = await fetchDatabases(options);
    if (result === null) return;

    // Keep response data in the output file rather than the workflow log.
    core.setOutput(
      !options.generic && options.operation === "list" ? "databases" : "result",
      JSON.stringify(options.generic ? result.value : result),
    );

    core.info("NDB response saved to the action output.");
    if (
      options.returnsTask ||
      (!options.generic &&
        (options.operation === "provision" ||
          options.operation === "deregister" ||
          [
            "dbservers_provision",
            "dbservers_register",
            "dbservers_deregister",
            "dbservers_patch",
          ].includes(options.operation)))
    ) {
      core.notice(
        "The NDB request succeeded; the returned task may still be running.",
      );
    }
  } catch (err) {
    core.setFailed(`Action failed with error ${err}`);
  }
}

if (require.main === require.cache[eval('__filename')]) main();

module.exports = { createRequestOptions, fetchDatabases };


/***/ }),

/***/ 5963:
/***/ ((module) => {

module.exports = /*#__PURE__*/JSON.parse('{"log":{"create":{"path":"/logs","method":"POST","operationId":"write_log","parameters":[],"body":{"required":true,"type":"object","nullable":false},"response":"object"},"list":{"path":"/logs","method":"GET","operationId":"read_logs","parameters":[{"name":"date","in":"query","required":false,"type":"string"}],"body":null,"response":"array"}},"alert":{"list":{"path":"/alerts","method":"GET","operationId":"get_all_alerts","parameters":[{"name":"client_tz","in":"header","required":false,"type":"string"},{"name":"resolved","in":"query","required":false,"type":"string"},{"name":"timeInterval","in":"query","required":false,"type":"string"},{"name":"summary","in":"query","required":false,"type":"string"}],"body":null,"response":"array"},"update_bulk":{"path":"/alerts","method":"PUT","operationId":"update_alerts_bulk","parameters":[],"body":{"required":false,"type":"array","nullable":false},"response":"array"},"get":{"path":"/alerts/{alertId}","method":"GET","operationId":"get_alert_by_id","parameters":[{"name":"client_tz","in":"header","required":false,"type":"string"},{"name":"alertId","in":"path","required":true,"type":"string"}],"body":null,"response":"object"},"update":{"path":"/alerts/{alertId}","method":"PUT","operationId":"update_alert","parameters":[{"name":"alertId","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":false},"response":"object"},"list_policies":{"path":"/alerts/policy","method":"GET","operationId":"get_all_alert_policies","parameters":[{"name":"client_tz","in":"header","required":false,"type":"string"}],"body":null,"response":"array"},"get_policy_by_name":{"path":"/alerts/policy/name/{alertPolicyName}","method":"GET","operationId":"get_alert_policy_by_name","parameters":[{"name":"client_tz","in":"header","required":false,"type":"string"},{"name":"alertPolicyName","in":"path","required":true,"type":"string"}],"body":null,"response":"object"},"get_policy":{"path":"/alerts/policy/{alertPolicyId}","method":"GET","operationId":"get_alert_policy_by_id","parameters":[{"name":"client_tz","in":"header","required":false,"type":"string"},{"name":"alertPolicyId","in":"path","required":true,"type":"string"}],"body":null,"response":"object"},"update_policy":{"path":"/alerts/policy/{alertPolicyId}","method":"PUT","operationId":"update_alert_policy","parameters":[{"name":"alertPolicyId","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":false},"response":"object"},"get_purge_interval":{"path":"/alerts/purgeInterval","method":"GET","operationId":"get_purge_policy","parameters":[{"name":"authorization","in":"header","required":false,"type":"string"}],"body":null,"response":"object"},"update_purge_interval":{"path":"/alerts/purgeInterval","method":"PUT","operationId":"update_purge_policy","parameters":[{"name":"authorization","in":"header","required":false,"type":"string"}],"body":{"required":false,"type":"object","nullable":false},"response":"object"}},"clone":{"list":{"path":"/clones","method":"GET","operationId":"get_all_clones","parameters":[{"name":"value_type","in":"query","required":false,"type":"string"},{"name":"value","in":"query","required":false,"type":"string"},{"name":"detailed","in":"query","required":false,"type":"boolean"},{"name":"any_status","in":"query","required":false,"type":"boolean"},{"name":"load_dbserver_cluster","in":"query","required":false,"type":"boolean"},{"name":"order_by_dbserver_cluster","in":"query","required":false,"type":"boolean"},{"name":"order_by_dbserver_logical_cluster","in":"query","required":false,"type":"boolean"},{"name":"time_zone","in":"query","required":false,"type":"string"}],"body":null,"response":"array"},"get":{"path":"/clones/{clone_id}","method":"GET","operationId":"get_clone","parameters":[{"name":"clone_id","in":"path","required":true,"type":"string"},{"name":"value_type","in":"query","required":false,"type":"string","enum":["id","name","database-name"]},{"name":"detailed","in":"query","required":false,"type":"boolean"},{"name":"any_status","in":"query","required":false,"type":"boolean"},{"name":"load_dbserver_cluster","in":"query","required":false,"type":"boolean"},{"name":"time_zone","in":"query","required":false,"type":"string"}],"body":null,"response":"object"},"deregister":{"path":"/clones/{clone_id}","method":"DELETE","operationId":"deregister_clone","parameters":[{"name":"clone_id","in":"path","required":true,"type":"string"},{"name":"delete_tm","in":"query","required":false,"type":"string"}],"body":{"required":false,"type":"object","nullable":false},"response":"object","returnsTask":true},"update":{"path":"/clones/{clone_id}","method":"PATCH","operationId":"update_clone","parameters":[{"name":"clone_id","in":"path","required":true,"type":"string"},{"name":"set_lcm_config","in":"query","required":false,"type":"boolean"},{"name":"unset_lcm_config","in":"query","required":false,"type":"boolean"}],"body":{"required":false,"type":"object","nullable":true},"response":"object"},"refresh":{"path":"/clones/{clone_id}/refresh","method":"POST","operationId":"push_refresh_clone_work","parameters":[{"name":"clone_id","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":false},"response":"object","returnsTask":true},"refresh_input_file":{"path":"/clones/refresh/{database_engine}/input-file","method":"GET","operationId":"get_input_file_for_clone_refresh_operation","parameters":[{"name":"database_engine","in":"path","required":true,"type":"string","enum":["oracle_database","postgres_database","sqlserver_database","mariadb_database","mysql_database","saphana_database","mongodb_database"]}],"body":null,"response":"object"}},"cluster":{"list":{"path":"/clusters","method":"GET","operationId":"get_all_clusters","parameters":[{"name":"include_management_server_info","in":"query","required":false,"type":"boolean"}],"body":null,"response":"array"},"get":{"path":"/clusters/{cluster_id}","method":"GET","operationId":"get_cluster","parameters":[{"name":"cluster_id","in":"path","required":true,"type":"string"}],"body":null,"response":"object"},"update":{"path":"/clusters/{cluster_id}","method":"PUT","operationId":"update_cluster","parameters":[{"name":"cluster_id","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":true},"response":"any"},"delete":{"path":"/clusters/{cluster_id}","method":"DELETE","operationId":"delete_cluster","parameters":[{"name":"cluster_id","in":"path","required":true,"type":"string"}],"body":null,"response":"any"},"get_by_name":{"path":"/clusters/name/{cluster_name}","method":"GET","operationId":"get_cluster_by_name","parameters":[{"name":"cluster_name","in":"path","required":true,"type":"string"}],"body":null,"response":"object"},"supported_clouds":{"path":"/clusters/supported-clouds","method":"GET","operationId":"get_all_supported_cloud_types","parameters":[],"body":null,"response":"array"}},"database":{"list":{"path":"/databases","method":"GET","operationId":"get_all_databases","parameters":[{"name":"value_type","in":"query","required":false,"type":"string"},{"name":"value","in":"query","required":false,"type":"string"},{"name":"detailed","in":"query","required":false,"type":"boolean"},{"name":"load_dbserver_cluster","in":"query","required":false,"type":"boolean"},{"name":"order_by_dbserver_cluster","in":"query","required":false,"type":"boolean"},{"name":"order_by_dbserver_logical_cluster","in":"query","required":false,"type":"boolean"},{"name":"time_zone","in":"query","required":false,"type":"string"}],"body":null,"response":"array"},"provision":{"path":"/databases/provision","method":"POST","operationId":"push_provision_work","parameters":[],"body":{"required":true,"type":"object","nullable":false},"response":"object","returnsTask":true},"register":{"path":"/databases/register","method":"POST","operationId":"push_register_database","parameters":[],"body":{"required":false,"type":"object","nullable":false},"response":"object","returnsTask":true},"get":{"path":"/databases/{database_id}","method":"GET","operationId":"get_database","parameters":[{"name":"database_id","in":"path","required":true,"type":"string"},{"name":"value_type","in":"query","required":false,"type":"string","enum":["id","name","database-name"]},{"name":"detailed","in":"query","required":false,"type":"boolean"},{"name":"load_dbserver_cluster","in":"query","required":false,"type":"boolean"},{"name":"time_zone","in":"query","required":false,"type":"string"}],"body":null,"response":"object"},"deregister":{"path":"/databases/{database_id}","method":"DELETE","operationId":"deregister_database","parameters":[{"name":"database_id","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":false},"response":"object","returnsTask":true},"update":{"path":"/databases/{database_id}","method":"PATCH","operationId":"update_database","parameters":[{"name":"database_id","in":"path","required":true,"type":"string"},{"name":"set_lcm_config","in":"query","required":false,"type":"boolean"},{"name":"unset_lcm_config","in":"query","required":false,"type":"boolean"}],"body":{"required":true,"type":"object","nullable":false},"response":"object"},"restore":{"path":"/databases/{database_id}/restore","method":"POST","operationId":"push_restore_database","parameters":[{"name":"database_id","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":false},"response":"object","returnsTask":true},"provision_input_file":{"path":"/app_types/{database_engine}/provision/input-file","method":"GET","operationId":"get_input_file_for_provision_application","parameters":[{"name":"database_engine","in":"path","required":true,"type":"string","enum":["oracle_database","postgres_database","sqlserver_database","mariadb_database","mysql_database","saphana_database","mongodb_database"]},{"name":"category","in":"query","required":true,"type":"string","enum":["db_server;database"]}],"body":null,"response":"object"},"register_input_file":{"path":"/app_types/{database_engine}/register/input-file","method":"GET","operationId":"get_input_file_for_add_application","parameters":[{"name":"database_engine","in":"path","required":true,"type":"string","enum":["oracle_database","postgres_database","sqlserver_database","mariadb_database","mysql_database","saphana_database","mongodb_database"]},{"name":"category","in":"query","required":true,"type":"string","enum":["db_server;database"]},{"name":"entity_type","in":"query","required":false,"type":"string"}],"body":null,"response":"object"}},"dbserver":{"list":{"path":"/dbservers","method":"GET","operationId":"get_all_db_servers","parameters":[{"name":"value_type","in":"query","required":false,"type":"string"},{"name":"value","in":"query","required":false,"type":"string"},{"name":"load_dbserver_cluster","in":"query","required":false,"type":"boolean"},{"name":"load_databases","in":"query","required":false,"type":"boolean"},{"name":"load_clones","in":"query","required":false,"type":"boolean"},{"name":"detailed","in":"query","required":false,"type":"boolean"},{"name":"load_metrics","in":"query","required":false,"type":"boolean"},{"name":"time_zone","in":"query","required":false,"type":"string"}],"body":null,"response":"array"},"provision":{"path":"/dbservers/provision","method":"POST","operationId":"provision_db_server","parameters":[],"body":{"required":true,"type":"object","nullable":false},"response":"object","returnsTask":true},"register":{"path":"/dbservers/register","method":"POST","operationId":"register_db_server","parameters":[],"body":{"required":false,"type":"object","nullable":true},"response":"object","returnsTask":true},"get":{"path":"/dbservers/{dbserver_id}","method":"GET","operationId":"get_db_server","parameters":[{"name":"dbserver_id","in":"path","required":true,"type":"string"},{"name":"value_type","in":"query","required":false,"type":"string","enum":["id","ip","name","vm-cluster-name","vm-cluster-uuid","dbserver-cluster-id","nx-cluster-id","fqdn"]},{"name":"load_dbserver_cluster","in":"query","required":false,"type":"boolean"},{"name":"load_databases","in":"query","required":false,"type":"boolean"},{"name":"load_clones","in":"query","required":false,"type":"boolean"},{"name":"load_metrics","in":"query","required":false,"type":"boolean"},{"name":"detailed","in":"query","required":false,"type":"boolean"},{"name":"curator","in":"query","required":false,"type":"boolean"},{"name":"time_zone","in":"query","required":false,"type":"string"}],"body":null,"response":"object"},"update":{"path":"/dbservers/{dbserver_id}","method":"PUT","operationId":"update_database_server","parameters":[{"name":"dbserver_id","in":"path","required":true,"type":"string"},{"name":"set_lcm_config","in":"query","required":false,"type":"boolean"},{"name":"unset_lcm_config","in":"query","required":false,"type":"boolean"}],"body":{"required":true,"type":"object","nullable":false},"response":"object"},"deregister":{"path":"/dbservers/{dbserver_id}","method":"DELETE","operationId":"deregister_host","parameters":[{"name":"dbserver_id","in":"path","required":true,"type":"string"}],"body":{"required":true,"type":"object","nullable":false},"response":"object","returnsTask":true},"patch":{"path":"/dbservers/{dbserver_id}/patch","method":"POST","operationId":"patch_db_server","parameters":[{"name":"dbserver_id","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":true},"response":"object","returnsTask":true}},"dbserver_cluster":{"list":{"path":"/dpcs","method":"GET","operationId":"get_all_db_server_clusters","parameters":[{"name":"value_type","in":"query","required":false,"type":"string","enum":["id"]},{"name":"value","in":"query","required":false,"type":"string"},{"name":"load_databases","in":"query","required":false,"type":"boolean"},{"name":"load_clones","in":"query","required":false,"type":"boolean"},{"name":"load_metrics","in":"query","required":false,"type":"boolean"},{"name":"detailed","in":"query","required":false,"type":"boolean"},{"name":"any_status","in":"query","required":false,"type":"boolean"},{"name":"time_zone","in":"query","required":false,"type":"string"}],"body":null,"response":"array"},"provision":{"path":"/dpcs/provision","method":"POST","operationId":"provision_db_server_cluster","parameters":[],"body":{"required":false,"type":"object","nullable":true},"response":"object","returnsTask":true},"register":{"path":"/dpcs/register","method":"POST","operationId":"register_db_server_cluster","parameters":[],"body":{"required":false,"type":"object","nullable":true},"response":"object","returnsTask":true},"get":{"path":"/dpcs/{dbserver_cluster_id}","method":"GET","operationId":"get_db_server_cluster","parameters":[{"name":"dbserver_cluster_id","in":"path","required":true,"type":"string"},{"name":"value_type","in":"query","required":false,"type":"string","enum":["id"]},{"name":"load_databases","in":"query","required":false,"type":"boolean"},{"name":"load_clones","in":"query","required":false,"type":"boolean"},{"name":"load_metrics","in":"query","required":false,"type":"boolean"},{"name":"detailed","in":"query","required":false,"type":"boolean"},{"name":"any_status","in":"query","required":false,"type":"boolean"},{"name":"time_zone","in":"query","required":false,"type":"string"}],"body":null,"response":"object"},"update":{"path":"/dpcs/{dbserver_cluster_id}","method":"PUT","operationId":"update_db_server_cluster_partially","parameters":[{"name":"dbserver_cluster_id","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":true},"response":"object"},"deregister":{"path":"/dpcs/{dbserver_cluster_id}","method":"DELETE","operationId":"deregister_db_server_cluster","parameters":[{"name":"dbserver_cluster_id","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":false},"response":"object","returnsTask":true},"patch":{"path":"/dpcs/{dbserver_cluster_id}/patch","method":"POST","operationId":"patch_db_server_cluster","parameters":[{"name":"dbserver_cluster_id","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":true},"response":"object","returnsTask":true}},"operation":{"list":{"path":"/operations","method":"GET","operationId":"get_all_operations","parameters":[{"name":"client_tz","in":"header","required":false,"type":"string"},{"name":"days","in":"query","required":false,"type":"string"},{"name":"sysOps","in":"query","required":false,"type":"string"},{"name":"scheduledOps","in":"query","required":false,"type":"string"},{"name":"internalOps","in":"query","required":false,"type":"string"}],"body":null,"response":"array"},"short_info":{"path":"/operations/short-info","method":"GET","operationId":"get_era_operations_short_info","parameters":[{"name":"dbserver_id","in":"query","required":false,"type":"string"},{"name":"era_server","in":"query","required":false,"type":"boolean"},{"name":"ip","in":"query","required":false,"type":"string"},{"name":"client_id","in":"query","required":false,"type":"string"},{"name":"status","in":"query","required":false,"type":"string"},{"name":"type","in":"query","required":false,"type":"string"},{"name":"hide_subops","in":"query","required":false,"type":"boolean"},{"name":"system_triggered","in":"query","required":false,"type":"boolean"},{"name":"user_triggered","in":"query","required":false,"type":"boolean"},{"name":"scheduled","in":"query","required":false,"type":"boolean"},{"name":"date_submitted","in":"query","required":false,"type":"string"},{"name":"from_time","in":"query","required":false,"type":"string"},{"name":"to_time","in":"query","required":false,"type":"string"},{"name":"days","in":"query","required":false,"type":"string"},{"name":"entity_id","in":"query","required":false,"type":"string"},{"name":"entity_name","in":"query","required":false,"type":"string"},{"name":"entity_type","in":"query","required":false,"type":"string"},{"name":"time_zone","in":"query","required":false,"type":"string"},{"name":"descending","in":"query","required":false,"type":"boolean"},{"name":"operation_id","in":"query","required":false,"type":"string"},{"name":"timestamp","in":"query","required":false,"type":"string"},{"name":"limit","in":"query","required":false,"type":"string"}],"body":null,"response":"object"},"get":{"path":"/operations/{operation_id}","method":"GET","operationId":"get_operation_definition","parameters":[{"name":"operation_id","in":"path","required":true,"type":"string"},{"name":"display","in":"query","required":false,"type":"string"},{"name":"time_zone","in":"query","required":false,"type":"string"}],"body":null,"response":"object"}},"profile":{"list":{"path":"/profiles","method":"GET","operationId":"get_all_profiles","parameters":[{"name":"client_tz","in":"header","required":false,"type":"string"},{"name":"engine","in":"query","required":false,"type":"string","enum":["oracle_database","postgres_database","sqlserver_database","mariadb_database","mysql_database","saphana_database","mongodb_database"]},{"name":"type","in":"query","required":false,"type":"string","enum":["Software","Compute","Network","Database_Parameter"]},{"name":"id","in":"query","required":false,"type":"string"},{"name":"name","in":"query","required":false,"type":"string"}],"body":null,"response":"array"},"create":{"path":"/profiles","method":"POST","operationId":"create_profile","parameters":[{"name":"authorization","in":"header","required":false,"type":"string"}],"body":{"required":false,"type":"object","nullable":true},"response":"object","returnsTask":true},"update":{"path":"/profiles/{profile_id}","method":"PUT","operationId":"update_profile","parameters":[{"name":"authorization","in":"header","required":false,"type":"string"},{"name":"profile_id","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":true},"response":"object"},"delete":{"path":"/profiles/{profile_id}","method":"DELETE","operationId":"delete_profile","parameters":[{"name":"authorization","in":"header","required":false,"type":"string"},{"name":"profile_id","in":"path","required":true,"type":"string"}],"body":null,"response":"any"},"create_version":{"path":"/profiles/{profile_id}/versions","method":"POST","operationId":"create_profile_version","parameters":[{"name":"client_tz","in":"header","required":false,"type":"string"},{"name":"authorization","in":"header","required":false,"type":"string"},{"name":"profile_id","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":true},"response":"object","returnsTask":true},"get_version":{"path":"/profiles/{profile_id}/versions/{version_id}","method":"GET","operationId":"get_profile_version","parameters":[{"name":"client_tz","in":"header","required":false,"type":"string"},{"name":"profile_id","in":"path","required":true,"type":"string"},{"name":"version_id","in":"path","required":true,"type":"string"}],"body":null,"response":"object"},"update_version":{"path":"/profiles/{profile_id}/versions/{version_id}","method":"PUT","operationId":"update_profile_version","parameters":[{"name":"authorization","in":"header","required":false,"type":"string"},{"name":"profile_id","in":"path","required":true,"type":"string"},{"name":"version_id","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":true},"response":"object"},"delete_version":{"path":"/profiles/{profile_id}/versions/{version_id}","method":"DELETE","operationId":"delete_profile_version","parameters":[{"name":"authorization","in":"header","required":false,"type":"string"},{"name":"profile_id","in":"path","required":true,"type":"string"},{"name":"version_id","in":"path","required":true,"type":"string"}],"body":null,"response":"any"},"latest_version":{"path":"/profiles/{profile_id}/versions/latest","method":"GET","operationId":"get_latest_profile_version","parameters":[{"name":"client_tz","in":"header","required":false,"type":"string"},{"name":"authorization","in":"header","required":false,"type":"string"},{"name":"profile_id","in":"path","required":true,"type":"string"}],"body":null,"response":"object"},"input_file":{"path":"/profiles/input-file","method":"GET","operationId":"get_input_file","parameters":[{"name":"type","in":"query","required":false,"type":"string","enum":["Software","Compute","Network","Database_Parameter"]},{"name":"engine","in":"query","required":false,"type":"string"},{"name":"topology","in":"query","required":false,"type":"string"},{"name":"db_version","in":"query","required":false,"type":"string"},{"name":"id","in":"query","required":false,"type":"string"},{"name":"name","in":"query","required":false,"type":"string"}],"body":null,"response":"object"}},"network":{"list":{"path":"/resources/networks","method":"GET","operationId":"get_vlans","parameters":[{"name":"id","in":"query","required":false,"type":"string"},{"name":"name","in":"query","required":false,"type":"string"},{"name":"detailed","in":"query","required":false,"type":"string"}],"body":null,"response":"object"},"create":{"path":"/resources/networks","method":"POST","operationId":"add_vlan","parameters":[],"body":{"required":false,"type":"object","nullable":true},"response":"object"},"validate_gateway":{"path":"/resources/networks/validate-gateway","method":"GET","operationId":"validate_gateway_ip","parameters":[{"name":"gateway_ip","in":"query","required":false,"type":"string"}],"body":null,"response":"any"},"update":{"path":"/resources/networks/{vlan_id}","method":"PUT","operationId":"update_vlan","parameters":[{"name":"vlan_id","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":true},"response":"object"},"delete":{"path":"/resources/networks/{vlan_id}","method":"DELETE","operationId":"delete_vlan","parameters":[{"name":"vlan_id","in":"path","required":true,"type":"string"}],"body":null,"response":"any"},"add_ip_pool":{"path":"/resources/networks/{vlan_id}/ip-pool","method":"POST","operationId":"add_ip_address_pools","parameters":[{"name":"vlan_id","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":true},"response":"object"},"remove_ip_pool":{"path":"/resources/networks/{vlan_id}/ip-pool","method":"DELETE","operationId":"remove_ip_address_pools","parameters":[{"name":"vlan_id","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":true},"response":"any"}},"sla":{"list":{"path":"/slas","method":"GET","operationId":"get_all_slas","parameters":[],"body":null,"response":"array"},"create":{"path":"/slas","method":"POST","operationId":"create_sla","parameters":[],"body":{"required":true,"type":"object","nullable":false},"response":"object"},"get_by_name":{"path":"/slas/name/{sla_name}","method":"GET","operationId":"get_slaby_name","parameters":[{"name":"sla_name","in":"path","required":true,"type":"string"}],"body":null,"response":"object"},"get":{"path":"/slas/{sla_id}","method":"GET","operationId":"get_sla","parameters":[{"name":"sla_id","in":"path","required":true,"type":"string"}],"body":null,"response":"object"},"update":{"path":"/slas/{sla_id}","method":"PUT","operationId":"update_sla","parameters":[{"name":"sla_id","in":"path","required":true,"type":"string"}],"body":{"required":true,"type":"object","nullable":false},"response":"object"},"delete":{"path":"/slas/{sla_id}","method":"DELETE","operationId":"delete_sla_template","parameters":[{"name":"sla_id","in":"path","required":true,"type":"string"}],"body":null,"response":"any"}},"tag":{"list":{"path":"/tags","method":"GET","operationId":"get_tags","parameters":[{"name":"client_tz","in":"header","required":false,"type":"string"},{"name":"entityType","in":"query","required":false,"type":"string","enum":["DATABASE","TIME_MACHINE","CLONE","DATABASE_SERVER"]},{"name":"id","in":"query","required":false,"type":"string"},{"name":"name","in":"query","required":false,"type":"string"}],"body":null,"response":"array"},"create":{"path":"/tags","method":"POST","operationId":"create_tag","parameters":[],"body":{"required":true,"type":"object","nullable":false},"response":"object"},"update":{"path":"/tags/{id}","method":"PUT","operationId":"update_tag","parameters":[{"name":"id","in":"path","required":true,"type":"string"}],"body":{"required":true,"type":"object","nullable":false},"response":"object"},"delete":{"path":"/tags/{id}","method":"DELETE","operationId":"delete_tag","parameters":[{"name":"id","in":"path","required":true,"type":"string"}],"body":null,"response":"any"}},"time_machine":{"list":{"path":"/tms","method":"GET","operationId":"get_all_time_machines","parameters":[{"name":"value_type","in":"query","required":false,"type":"string"},{"name":"value","in":"query","required":false,"type":"string"},{"name":"load_database","in":"query","required":false,"type":"boolean"},{"name":"load_clones","in":"query","required":false,"type":"boolean"},{"name":"clone_tms","in":"query","required":false,"type":"boolean"},{"name":"database_tms","in":"query","required":false,"type":"boolean"},{"name":"detailed","in":"query","required":false,"type":"boolean"},{"name":"time_zone","in":"query","required":false,"type":"string"}],"body":null,"response":"array"},"get":{"path":"/tms/{timemachine_id}","method":"GET","operationId":"get_time_machines","parameters":[{"name":"timemachine_id","in":"path","required":true,"type":"string"},{"name":"value_type","in":"query","required":false,"type":"string","enum":["id","name"]},{"name":"detailed","in":"query","required":false,"type":"boolean"},{"name":"load_database","in":"query","required":false,"type":"boolean"},{"name":"load_clones","in":"query","required":false,"type":"boolean"},{"name":"time_zone","in":"query","required":false,"type":"string"}],"body":null,"response":"object"},"delete":{"path":"/tms/{timemachine_id}","method":"DELETE","operationId":"delete_time_machine","parameters":[{"name":"timemachine_id","in":"path","required":true,"type":"string"}],"body":null,"response":"object"},"update":{"path":"/tms/{timemachine_id}","method":"PATCH","operationId":"update_time_machine","parameters":[{"name":"timemachine_id","in":"path","required":true,"type":"string"}],"body":{"required":true,"type":"object","nullable":false},"response":"object"},"create_snapshot":{"path":"/tms/{timemachine_id}/snapshots","method":"POST","operationId":"push_snapshot_work","parameters":[{"name":"timemachine_id","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":false},"response":"object","returnsTask":true},"log_catchup":{"path":"/tms/{timemachine_id}/log-catchups","method":"POST","operationId":"push_log_catchup_work","parameters":[{"name":"timemachine_id","in":"path","required":true,"type":"string"}],"body":{"required":true,"type":"object","nullable":false},"response":"object","returnsTask":true},"capability":{"path":"/tms/{timemachine_id}/capability","method":"GET","operationId":"get_time_machine_capability","parameters":[{"name":"timemachine_id","in":"path","required":true,"type":"string"},{"name":"time_zone","in":"query","required":false,"type":"string"},{"name":"type","in":"query","required":false,"type":"string"},{"name":"load_db_logs","in":"query","required":false,"type":"string"},{"name":"load_snapshots","in":"query","required":false,"type":"string"}],"body":null,"response":"object"},"pause":{"path":"/tms/{timemachine_id}/pause","method":"PATCH","operationId":"pause_time_machine","parameters":[{"name":"timemachine_id","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":false},"response":"object","returnsTask":true},"resume":{"path":"/tms/{timemachine_id}/resume","method":"PATCH","operationId":"resume_time_machine","parameters":[{"name":"timemachine_id","in":"path","required":true,"type":"string"}],"body":{"required":false,"type":"object","nullable":false},"response":"object","returnsTask":true},"list_clones":{"path":"/tms/{timemachine_id}/clones","method":"GET","operationId":"get_clones_for_time_machine","parameters":[{"name":"timemachine_id","in":"path","required":true,"type":"string"}],"body":null,"response":"array"},"create_clone":{"path":"/tms/{timemachine_id}/clones","method":"POST","operationId":"push_clone_work","parameters":[{"name":"timemachine_id","in":"path","required":true,"type":"string"}],"body":{"required":true,"type":"object","nullable":false},"response":"object","returnsTask":true},"clone_input_file":{"path":"/tms/{timemachine_id}/clones/input-file","method":"GET","operationId":"get_input_file_for_clone_operation","parameters":[{"name":"timemachine_id","in":"path","required":true,"type":"string"},{"name":"category","in":"query","required":false,"type":"string"}],"body":null,"response":"object"},"clone_input_file_by_name":{"path":"/tms/name/{timemachine_name}/clones/input-file","method":"GET","operationId":"get_input_file_for_clone_operation_by_tm_name","parameters":[{"name":"timemachine_name","in":"path","required":true,"type":"string"},{"name":"category","in":"query","required":false,"type":"string"}],"body":null,"response":"object"},"candidate_dbservers":{"path":"/tms/{timemachine_id}/candidate-dbservers","method":"GET","operationId":"get_candidate_dbservers_for_time_machine","parameters":[{"name":"timemachine_id","in":"path","required":true,"type":"string"},{"name":"usable","in":"query","required":false,"type":"boolean"}],"body":null,"response":"array"}},"snapshot":{"list":{"path":"/snapshots","method":"GET","operationId":"get_all_snapshots","parameters":[{"name":"value_type","in":"query","required":false,"type":"string"},{"name":"value","in":"query","required":false,"type":"string"},{"name":"database_ids","in":"query","required":false,"type":"string"},{"name":"all","in":"query","required":false,"type":"boolean"},{"name":"time_zone","in":"query","required":false,"type":"string"}],"body":null,"response":"array"},"get":{"path":"/snapshots/{snapshot_id}","method":"GET","operationId":"get_snapshot","parameters":[{"name":"snapshot_id","in":"path","required":true,"type":"string"},{"name":"load_replicated_child_snapshots","in":"query","required":false,"type":"boolean"},{"name":"time_zone","in":"query","required":false,"type":"string"}],"body":null,"response":"object"},"delete":{"path":"/snapshots/{snapshot_id}","method":"DELETE","operationId":"delete_snapshot","parameters":[{"name":"snapshot_id","in":"path","required":true,"type":"string"}],"body":null,"response":"object","returnsTask":true},"files":{"path":"/snapshots/{snapshot_id}/files","method":"GET","operationId":"get_snapshot_files","parameters":[{"name":"snapshot_id","in":"path","required":true,"type":"string"}],"body":null,"response":"array"}}}');

/***/ })

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	var __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __nccwpck_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		var cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		var threw = true;
/******/ 		try {
/******/ 			__webpack_modules__[moduleId](module, module.exports, __nccwpck_require__);
/******/ 			threw = false;
/******/ 		} finally {
/******/ 			if(threw) delete __webpack_module_cache__[moduleId];
/******/ 		}
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/******/ 	// expose the modules object (__webpack_modules__)
/******/ 	__nccwpck_require__.m = __webpack_modules__;
/******/ 	
/************************************************************************/
/******/ 	/* webpack/runtime/create fake namespace object */
/******/ 	(() => {
/******/ 		var getProto = Object.getPrototypeOf ? (obj) => (Object.getPrototypeOf(obj)) : (obj) => (obj.__proto__);
/******/ 		var leafPrototypes;
/******/ 		// create a fake namespace object
/******/ 		// mode & 1: value is a module id, require it
/******/ 		// mode & 2: merge all properties of value into the ns
/******/ 		// mode & 4: return value when already ns object
/******/ 		// mode & 16: return value when it's Promise-like
/******/ 		// mode & 8|1: behave like require
/******/ 		__nccwpck_require__.t = function(value, mode) {
/******/ 			if(mode & 1) value = this(value);
/******/ 			if(mode & 8) return value;
/******/ 			if(typeof value === 'object' && value) {
/******/ 				if((mode & 4) && value.__esModule) return value;
/******/ 				if((mode & 16) && typeof value.then === 'function') return value;
/******/ 			}
/******/ 			var ns = Object.create(null);
/******/ 			__nccwpck_require__.r(ns);
/******/ 			var def = {};
/******/ 			leafPrototypes = leafPrototypes || [null, getProto({}), getProto([]), getProto(getProto)];
/******/ 			for(var current = mode & 2 && value; typeof current == 'object' && !~leafPrototypes.indexOf(current); current = getProto(current)) {
/******/ 				Object.getOwnPropertyNames(current).forEach((key) => (def[key] = () => (value[key])));
/******/ 			}
/******/ 			def['default'] = () => (value);
/******/ 			__nccwpck_require__.d(ns, def);
/******/ 			return ns;
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/define property getters */
/******/ 	(() => {
/******/ 		// define getter functions for harmony exports
/******/ 		__nccwpck_require__.d = (exports, definition) => {
/******/ 			for(var key in definition) {
/******/ 				if(__nccwpck_require__.o(definition, key) && !__nccwpck_require__.o(exports, key)) {
/******/ 					Object.defineProperty(exports, key, { enumerable: true, get: definition[key] });
/******/ 				}
/******/ 			}
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/ensure chunk */
/******/ 	(() => {
/******/ 		__nccwpck_require__.f = {};
/******/ 		// This file contains only the entry chunk.
/******/ 		// The chunk loading function for additional chunks
/******/ 		__nccwpck_require__.e = (chunkId) => {
/******/ 			return Promise.all(Object.keys(__nccwpck_require__.f).reduce((promises, key) => {
/******/ 				__nccwpck_require__.f[key](chunkId, promises);
/******/ 				return promises;
/******/ 			}, []));
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/get javascript chunk filename */
/******/ 	(() => {
/******/ 		// This function allow to reference async chunks
/******/ 		__nccwpck_require__.u = (chunkId) => {
/******/ 			// return url for filenames based on template
/******/ 			return "" + chunkId + ".index.js";
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/hasOwnProperty shorthand */
/******/ 	(() => {
/******/ 		__nccwpck_require__.o = (obj, prop) => (Object.prototype.hasOwnProperty.call(obj, prop))
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/make namespace object */
/******/ 	(() => {
/******/ 		// define __esModule on exports
/******/ 		__nccwpck_require__.r = (exports) => {
/******/ 			if(typeof Symbol !== 'undefined' && Symbol.toStringTag) {
/******/ 				Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
/******/ 			}
/******/ 			Object.defineProperty(exports, '__esModule', { value: true });
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/compat */
/******/ 	
/******/ 	if (typeof __nccwpck_require__ !== 'undefined') __nccwpck_require__.ab = __dirname + "/";
/******/ 	
/******/ 	/* webpack/runtime/require chunk loading */
/******/ 	(() => {
/******/ 		// no baseURI
/******/ 		
/******/ 		// object to store loaded chunks
/******/ 		// "1" means "loaded", otherwise not loaded yet
/******/ 		var installedChunks = {
/******/ 			792: 1
/******/ 		};
/******/ 		
/******/ 		// no on chunks loaded
/******/ 		
/******/ 		var installChunk = (chunk) => {
/******/ 			var moreModules = chunk.modules, chunkIds = chunk.ids, runtime = chunk.runtime;
/******/ 			for(var moduleId in moreModules) {
/******/ 				if(__nccwpck_require__.o(moreModules, moduleId)) {
/******/ 					__nccwpck_require__.m[moduleId] = moreModules[moduleId];
/******/ 				}
/******/ 			}
/******/ 			if(runtime) runtime(__nccwpck_require__);
/******/ 			for(var i = 0; i < chunkIds.length; i++)
/******/ 				installedChunks[chunkIds[i]] = 1;
/******/ 		
/******/ 		};
/******/ 		
/******/ 		// require() chunk loading for javascript
/******/ 		__nccwpck_require__.f.require = (chunkId, promises) => {
/******/ 			// "1" is the signal for "already loaded"
/******/ 			if(!installedChunks[chunkId]) {
/******/ 				if(true) { // all chunks have JS
/******/ 					installChunk(require("./" + __nccwpck_require__.u(chunkId)));
/******/ 				} else installedChunks[chunkId] = 1;
/******/ 			}
/******/ 		};
/******/ 		
/******/ 		// no external install chunk
/******/ 		
/******/ 		// no HMR
/******/ 		
/******/ 		// no HMR manifest
/******/ 	})();
/******/ 	
/************************************************************************/
/******/ 	
/******/ 	// startup
/******/ 	// Load entry module and return exports
/******/ 	// This entry module is referenced by other modules so it can't be inlined
/******/ 	var __webpack_exports__ = __nccwpck_require__(2116);
/******/ 	module.exports = __webpack_exports__;
/******/ 	
/******/ })()
;