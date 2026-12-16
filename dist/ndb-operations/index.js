/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ({

/***/ 67:
/***/ ((module) => {

module.exports = require("node:http");

/***/ }),

/***/ 708:
/***/ ((module) => {

module.exports = require("node:https");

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
/************************************************************************/
/******/ 	/* webpack/runtime/compat */
/******/ 	
/******/ 	if (typeof __nccwpck_require__ !== 'undefined') __nccwpck_require__.ab = __dirname + "/";
/******/ 	
/************************************************************************/
var __webpack_exports__ = {};
/**
 * Build wrapper for GitHub Action - Wait for Operation
 * This is a fully self-contained version that doesn't require external @actions/core
 * to avoid bundling issues with ncc
 */



// ============================================================================
// ACTION INPUTS - read from environment variables set by GitHub Actions
// ============================================================================

function getInput(name) {
  const envVar = `INPUT_${name.toUpperCase().replace(/-/g, "_")}`;
  return process.env[envVar] || "";
}

function setOutput(name, value) {
  // In GitHub Actions, outputs are written to stdout in format: ::set-output name=<name>::<value>
  // For newer GitHub Actions runner, use: 
  console.log(`::set-output name=${name}::${value}`);
}

function setSecret(value) {
  // Mask a secret in logs
  console.log(`::add-mask::${value}`);
}

function info(message) {
  console.log(message);
}

function warning(message) {
  console.log(`::warning::${message}`);
}

function setFailed(message) {
  console.log(`::error::${message}`);
  process.exit(1);
}

// ============================================================================
// CORE POLLING LOGIC
// ============================================================================

const http = __nccwpck_require__(67);
const https = __nccwpck_require__(708);

// Sleep function
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Poll operation endpoint
async function waitForOperation(options) {
  const {
    operationId,
    baseUrl,
    authorization,
    username,
    password,
    targetStatus = 5,
    maxAttempts = 10,
    intervalMs = 10000,
    ignoreSslErrors = false,
    httpModule: customHttpModule,
  } = options;

  // Validate required parameters
  if (!operationId) {
    throw new Error("operationId is required");
  }
  if (!baseUrl) {
    throw new Error("baseUrl is required");
  }
  if ((username && !password) || (!username && password)) {
    throw new Error("Both username and password are required for Basic auth");
  }
  if (authorization && username) {
    throw new Error("Use either authorization or username/password, not both");
  }

  // Validate numeric parameters
  if (!Number.isInteger(maxAttempts) || maxAttempts < 0) {
    throw new Error("maxAttempts must be a non-negative integer");
  }
  if (!Number.isInteger(targetStatus) || targetStatus < 0) {
    throw new Error("targetStatus must be a non-negative integer");
  }
  if (!Number.isInteger(intervalMs) || intervalMs < 0) {
    throw new Error("intervalMs must be a non-negative integer");
  }

  // Parse and validate URL
  let url;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new Error("baseUrl must be a valid HTTP or HTTPS URL");
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("baseUrl must use http: or https: protocol");
  }

  // Determine HTTP module
  const httpModule = customHttpModule || (url.protocol === "https:" ? https : http);

  // Construct the operation endpoint URL
  const operationUrl = new URL(`/era/v0.9/operations/${operationId}`, url);

  // Create headers
  const headers = { Accept: "application/json" };
  if (authorization) {
    headers.Authorization = authorization;
  } else if (username) {
    headers.Authorization = `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`;
  }

  /**
   * Make a request to the operation endpoint
   * @returns {Promise<object>} The parsed JSON response
   * @private
   */
  function makeRequest() {
    return new Promise((resolve, reject) => {
      const requestOptions = {
        method: "GET",
        headers,
        rejectUnauthorized: !ignoreSslErrors,
      };

      const request = httpModule.request(operationUrl, requestOptions, (response) => {
        let data = "";

        response.on("data", (chunk) => {
          data += chunk;
        });

        response.on("end", () => {
          if (response.statusCode < 200 || response.statusCode >= 300) {
            reject(
              new Error(
                `HTTP ${response.statusCode}: Failed to fetch operation status`
              )
            );
            return;
          }

          try {
            const parsed = JSON.parse(data);
            resolve(parsed);
          } catch (error) {
            reject(new Error("Failed to parse response as JSON"));
          }
        });
      });

      request.on("error", (error) => {
        reject(error);
      });

      request.end();
    });
  }

  // Poll the endpoint
  let attempts = 0;
  let lastResponse = null;
  let lastError = null;

  for (;;) {
    attempts++;

    try {
      const response = await makeRequest();
      lastResponse = response;

      // Extract status from response
      let currentStatus;
      if (typeof response.status === "number" || typeof response.status === "string") {
        currentStatus = Number(response.status);
      } else if (response.operation && (typeof response.operation.status === "number" || typeof response.operation.status === "string")) {
        currentStatus = Number(response.operation.status);
      } else {
        throw new Error("Response does not contain a status field");
      }

      // Check if we've reached the target status
      if (currentStatus === targetStatus) {
        return {
          status: currentStatus,
          response,
          attempts,
          completed: true,
          reason: "target_status_reached",
        };
      }

      // Check if we've exhausted retries
      if (maxAttempts > 0 && attempts >= maxAttempts) {
        return {
          status: currentStatus,
          response,
          attempts,
          completed: false,
          reason: "max_attempts_exceeded",
        };
      }

      // Wait before next attempt
      await sleep(intervalMs);
    } catch (error) {
      lastError = error;

      // Check if we've exhausted retries
      if (maxAttempts > 0 && attempts >= maxAttempts) {
        throw new Error(
          `Failed to poll operation after ${attempts} attempts: ${error.message}`
        );
      }

      // Wait before retrying
      await sleep(intervalMs);
    }
  }
}

// ============================================================================
// MAIN ACTION ENTRY POINT
// ============================================================================

async function run() {
  try {
    // Get inputs from GitHub Actions
    const baseUrl = getInput("base_url");
    const username = getInput("username");
    const password = getInput("password");
    const authorization = getInput("authorization");
    const operationId = getInput("operation_id");
    const targetStatus = parseInt(getInput("target_status") || "5", 10);
    const maxAttempts = parseInt(getInput("max_attempts") || "10", 10);
    const intervalMs = parseInt(getInput("interval_ms") || "10000", 10);
    const ignoreSslErrors = getInput("ignore_ssl_errors") === "true";

    // Mask secrets from logs
    if (password) setSecret(password);
    if (authorization) setSecret(authorization);

    // Validate required inputs
    if (!operationId) {
      return setFailed("Input 'operation_id' is required");
    }
    if (!baseUrl) {
      return setFailed("Input 'base_url' is required");
    }

    // Log what we're doing (without sensitive data)
    info(`⏳ Polling for operation: ${operationId}`);
    info(`   Base URL: ${baseUrl}`);
    info(`   Target status: ${targetStatus}`);
    info(`   Max attempts: ${maxAttempts === 0 ? "unlimited" : maxAttempts}`);
    info(`   Interval: ${intervalMs}ms`);

    // Call the polling utility
    const result = await waitForOperation({
      operationId,
      baseUrl,
      username: username || undefined,
      password: password || undefined,
      authorization: authorization || undefined,
      targetStatus,
      maxAttempts,
      intervalMs,
      ignoreSslErrors,
    });

    // Set output values
    setOutput("status", result.status);
    setOutput("completed", result.completed);
    setOutput("attempts", result.attempts);
    setOutput("reason", result.reason);

    // Log result
    if (result.completed) {
      info(`✅ Operation completed successfully`);
      info(`   Status: ${result.status}`);
      info(`   Attempts: ${result.attempts}`);
    } else {
      warning(`⚠️ Operation did not complete`);
      warning(`   Reason: ${result.reason}`);
      warning(`   Last status: ${result.status}`);
      warning(`   Attempts: ${result.attempts}`);

      // Fail the action if operation didn't complete
      return setFailed(
        `Operation did not reach target status after ${result.attempts} attempts. ` +
        `Last status was ${result.status}. Reason: ${result.reason}`
      );
    }

    info("✨ Wait for operation completed successfully");
  } catch (error) {
    setFailed(`Action failed: ${error.message}`);
  }
}

run();


module.exports = __webpack_exports__;
/******/ })()
;