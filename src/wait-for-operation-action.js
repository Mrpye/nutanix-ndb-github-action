/**
 * GitHub Action entrypoint for waiting on Nutanix NDB operations
 *
 * Usage in workflow:
 * - name: Wait for operation
 *   uses: Mrpye/nutanix-ndb-github-action/wait-for-operation@main
 *   with:
 *     base_url: ${{ vars.NDB_BASE_URL }}
 *     username: ${{ secrets.NDB_USERNAME }}
 *     password: ${{ secrets.NDB_PASSWORD }}
 *     operation_id: ${{ steps.create.outputs.operation_id }}
 *     max_attempts: '30'
 *     interval_ms: '10000'
 */

"use strict";

const core = require("@actions/core/lib/core.js");
const { waitForOperation } = require("./wait-for-operation.js");

async function run() {
  try {
    // Get inputs from GitHub Actions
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
