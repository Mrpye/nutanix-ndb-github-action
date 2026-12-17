const core = require("@actions/core");
/**
 * Utility to poll an operation endpoint until a desired status is reached
 * or the retry limit is exceeded.
 */

/**
 * Sleep for a specified duration in milliseconds.
 * @param {number} ms Duration in milliseconds.
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Poll an operation endpoint until status is 5 (or other target) or retry limit is exceeded.
 *
 * @param {object} options Configuration options
 * @param {string} options.operationId The operation ID to poll
 * @param {string} options.baseUrl Base URL of the NDB instance
 * @param {string} [options.authorization] Bearer token for authentication
 * @param {string} [options.username] Username for Basic auth
 * @param {string} [options.password] Password for Basic auth
 * @param {number} [options.targetStatus=5] Target status to wait for (default: 5 = completed)
 * @param {number} [options.maxAttempts=10] Maximum number of polling attempts (0 = unlimited)
 * @param {number} [options.intervalMs=10000] Milliseconds between polls (default: 10 seconds)
 * @param {boolean} [options.ignoreSslErrors=false] Whether to ignore SSL certificate validation
 * @param {object} [options.httpModule] The HTTP module to use (http or https) - auto-detected if not provided
 * @returns {Promise<object>} Object with { status, response, attempts, completed, reason }
 * @throws {Error} If the request fails or input validation fails
 */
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
  const httpModule =
    customHttpModule ||
    (url.protocol === "https:" ? require("node:https") : require("node:http"));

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
        core.debug(
          `Response keys: ${Object.keys(response).join(", ")}${
            response.operation ? ` | Operation keys: ${Object.keys(response.operation).join(", ")}` : ""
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

module.exports = { waitForOperation, sleep };
