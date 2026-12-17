/**
 * Build wrapper for GitHub Action - Wait for Operation
 * This is a fully self-contained version that doesn't require external @actions/core
 * to avoid bundling issues with ncc
 */

"use strict";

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

const http = require("node:http");
const https = require("node:https");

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
    const core = await import("@actions/core");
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
