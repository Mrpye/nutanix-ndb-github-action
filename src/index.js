"use strict";

/**
 * GitHub Action entry point for Nutanix NDB database and database server operations.
 * It validates action inputs, sends one API request, and publishes the JSON
 * response without logging credentials, request bodies, or response data.
 */
const http = require("node:http");
const https = require("node:https");
const { catalog, createCatalogRequest } = require("./catalog-request");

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
  const core = await import("@actions/core");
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
  const core = await import("@actions/core");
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
  const core = await import("@actions/core");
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

if (require.main === module) main();

module.exports = { createRequestOptions, fetchDatabases };
