"use strict";

/**
 * GitHub Action entry point for Nutanix NDB database operations.
 * It validates action inputs, sends one API request, and publishes the JSON
 * response without logging credentials, request bodies, or response data.
 */
const http = require("node:http");
const https = require("node:https");
const fs = require("node:fs/promises");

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
  const operationName = input("operation") || "list";
  if (!Object.hasOwn(operations, operationName)) {
    return fail(
      core,
      "The operation input must be list, provision, get, update, or deregister.",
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
  const suffix = operation.id
    ? `/${encodeURIComponent(databaseId)}`
    : operationName === "provision"
      ? "/provision"
      : "";
  url.pathname = `${url.pathname.replace(/\/+$/, "")}/databases${suffix}`;
  for (const name of queryInputs) {
    const value = input(name);
    if (!value) continue;
    if (!operation.query?.includes(name)) {
      return fail(core, `The ${name} input is not supported for this operation.`);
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
    url.searchParams.set(name, value);
  }

  // Accept only JSON objects for operations that support a request body.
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
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return fail(core, "The body input must be a valid JSON object.");
    }
    body = JSON.stringify(parsed);
  }

  // Build headers after validation and mask the derived Basic credential too.
  const headers = { Accept: "application/json" };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    headers["Content-Length"] = Buffer.byteLength(body);
  }
  if (authorization) {
    headers.Authorization = authorization;
  } else if (username) {
    headers.Authorization = `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`;
  }
  if (headers.Authorization && headers.Authorization !== authorization) {
    core.setSecret(headers.Authorization);
  }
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
        if (response.statusCode !== 200) {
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
          let databases;
          try {
            databases = JSON.parse(Buffer.concat(chunks).toString("utf8"));
          } catch {
            failRequest("NDB returned invalid JSON.");
            return;
          }
          if (operation === "list" && !Array.isArray(databases)) {
            failRequest("NDB returned JSON that is not an array of databases.");
            return;
          }
          if (
            operation !== "list" &&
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
    core.info(`Running NDB database ${options.operation} operation.`);
    const result = await fetchDatabases(options);
    if (result === null) return;

    // Keep response data in the output file rather than the workflow log.
    const json = JSON.stringify(result);
    const outputs =
      options.operation === "list" ? `databases=${json}\n` : `result=${json}\n`;
    await fs.appendFile(process.env.GITHUB_OUTPUT, outputs, "utf8");
    core.info("NDB response saved to the action output.");
    if (
      options.operation === "provision" ||
      options.operation === "deregister"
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
