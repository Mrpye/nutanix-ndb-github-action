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
var __webpack_exports__ = {};
/**
 * Build wrapper for GitHub Action - Wait for Operation
 * This is a fully self-contained version that doesn't require external @actions/core
 * to avoid bundling issues with ncc
 */



// ============================================================================
// ACTION INPUTS - read from environment variables set by GitHub Actions
// ============================================================================

// function getInput(name) {
//   const envVar = `INPUT_${name.toUpperCase().replace(/-/g, "_")}`;
//   return process.env[envVar] || "";
// }

// function setOutput(name, value) {
//   // In GitHub Actions, outputs are written to stdout in format: ::set-output name=<name>::<value>
//   // For newer GitHub Actions runner, use:
//   console.log(`::set-output name=${name}::${value}`);
// }

function setSecret(value) {
  // Mask a secret in logs
  console.log(`::add-mask::${value}`);
}

// function info(message) {
//   console.log(message);
// }

// function warning(message) {
//   console.log(`::warning::${message}`);
// }

// function setFailed(message) {
//   console.log(`::error::${message}`);
//   process.exit(1);
// }

// ============================================================================
// CORE POLLING LOGIC
// ============================================================================

const http = __nccwpck_require__(7067);
const https = __nccwpck_require__(4708);

// Sleep function
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Poll operation endpoint
async function waitForOperation(core, options) {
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
  const httpModule =
    customHttpModule || (url.protocol === "https:" ? https : http);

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

      const request = httpModule.request(
        operationUrl,
        requestOptions,
        (response) => {
          let data = "";

          response.on("data", (chunk) => {
            data += chunk;
          });

          response.on("end", () => {
            if (response.statusCode < 200 || response.statusCode >= 300) {
              reject(
                new Error(
                  `HTTP ${response.statusCode}: Failed to fetch operation status`,
                ),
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
        },
      );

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
      if (
        typeof response.status === "number" ||
        typeof response.status === "string"
      ) {
        currentStatus = Number(response.status);
      } else if (
        response.operation &&
        (typeof response.operation.status === "number" ||
          typeof response.operation.status === "string")
      ) {
        currentStatus = Number(response.operation.status);
      } else {
        throw new Error("Response does not contain a status field");
      }

      let percentage = null;

      if (
        typeof response.percentage_complete === "number" ||
        typeof response.percentage_complete === "string"
      ) {
        percentage = Number(response.percentage_complete);
      } else if (
        response.operation &&
        (typeof response.operation.percentage_complete === "number" ||
          typeof response.operation.percentage_complete === "string")
      ) {
        percentage = Number(response.operation.percentage_complete);
      }

      // Debug: log what fields are in the response if percentage is not found
      if (percentage === null) {
        core.info(
          `Response keys: ${Object.keys(response).join(", ")}${
            response.operation
              ? ` | Operation keys: ${Object.keys(response.operation).join(", ")}`
              : ""
          }`,
        );
      }

      const percentageDisplay = percentage !== null ? `${percentage}%` : "N/A";
      core.info(
        `⏳ Current status: ${currentStatus}, attempts: ${attempts}, percentage: ${percentageDisplay}`,
      );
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
          `Failed to poll operation after ${attempts} attempts: ${error.message}`,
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
    const core = await __nccwpck_require__.e(/* import() */ 421).then(__nccwpck_require__.bind(__nccwpck_require__, 6421));
    const baseUrl = core.getInput("base_url");
    const username = core.getInput("username");
    const password = core.getInput("password");
    const authorization = core.getInput("authorization");
    const operationId = core.getInput("operation_id");
    const targetStatus = parseInt(core.getInput("target_status") || "5", 10);
    const maxAttempts = parseInt(core.getInput("max_attempts") || "10", 10);
    const intervalMs = parseInt(core.getInput("interval_ms") || "10000", 10);
    const ignoreSslErrors = core.getInput("ignore_ssl_errors") === "true";

    // Mask secrets from logs
    if (password) core.setSecret(password);
    if (authorization) core.setSecret(authorization);

    // Validate required inputs
    if (!operationId) {
      return core.setFailed("Input 'operation_id' is required");
    }
    if (!baseUrl) {
      return core.setFailed("Input 'base_url' is required");
    }

    // Log what we're doing (without sensitive data)
    core.info(`⏳ Polling for operation: ${operationId}`);
    core.info(`   Base URL: ${baseUrl}`);
    core.info(`   Target status: ${targetStatus}`);
    core.info(
      `   Max attempts: ${maxAttempts === 0 ? "unlimited" : maxAttempts}`,
    );
    core.info(`   Interval: ${intervalMs}ms`);

    // Call the polling utility
    const result = await waitForOperation(core, {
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
    core.setOutput("status", result.status);
    core.setOutput("completed", result.completed);
    core.setOutput("attempts", result.attempts);
    core.setOutput("reason", result.reason);

    // Log result
    if (result.completed) {
      core.info(`✅ Operation completed successfully`);
      core.info(`   Status: ${result.status}`);
      core.info(`   Attempts: ${result.attempts}`);
    } else {
      core.warning(`⚠️ Operation did not complete`);
      core.warning(`   Reason: ${result.reason}`);
      core.warning(`   Last status: ${result.status}`);
      core.warning(`   Attempts: ${result.attempts}`);

      // Fail the action if operation didn't complete
      return core.setFailed(
        `Operation did not reach target status after ${result.attempts} attempts. ` +
          `Last status was ${result.status}. Reason: ${result.reason}`,
      );
    }

    core.info("✨ Wait for operation completed successfully");
  } catch (error) {
    core.setFailed(`Action failed: ${error.message}`);
  }
}

run();

module.exports = __webpack_exports__;
/******/ })()
;