# Percentage Display Fix

## Problem

The `ndb-wait` action was displaying `percentage: 0` on every poll, even when the actual response didn't contain a `percentage_complete` field or when the percentage was undefined.

## Root Cause

In the original code:
```javascript
let percentage = 0;  // Initialized to 0

if (response.percentage_complete) {
  percentage = Number(response.percentage_complete);
} else if (response.operation?.percentage_complete) {
  percentage = Number(response.operation.percentage_complete);
}

core.info(`... percentage: ${percentage !== undefined ? percentage : "N/A"}`);
```

The issue: `percentage` was initialized to `0`, and the ternary check `percentage !== undefined` always evaluated to `true` (even for `0`), so the output always showed `0` when the field was missing, making it impossible to distinguish between "0%" and "field not found".

## Solution

Changed the approach to use `null` as the initial value and add debug logging:

```javascript
let percentage = null;  // Initialize to null

if (typeof response.percentage_complete === "number" || 
    typeof response.percentage_complete === "string") {
  percentage = Number(response.percentage_complete);
} else if (response.operation && 
           (typeof response.operation.percentage_complete === "number" || 
            typeof response.operation.percentage_complete === "string")) {
  percentage = Number(response.operation.percentage_complete);
}

// Debug: log response structure if percentage not found
if (percentage === null) {
  core.debug(
    `Response keys: ${Object.keys(response).join(", ")}${
      response.operation ? ` | Operation keys: ${Object.keys(response.operation).join(", ")}` : ""
    }`
  );
}

const percentageDisplay = percentage !== null ? `${percentage}%` : "N/A";
core.info(`... percentage: ${percentageDisplay}`);
```

## Benefits

1. **Clear distinction**: Shows "N/A" when the field is actually missing, vs "0%" when the value is legitimately 0.
2. **Debug visibility**: When percentage is not found, the debug log shows all available fields in the response, helping identify the actual field name used by NDB.
3. **Robust type checking**: Explicitly checks for both number and string types before conversion.
4. **Better formatting**: Appends `%` to numeric percentages for clarity.

## Changes Made

- **src/wait-for-operation.js**: Updated polling logic with percentage tracking and debug logging
- **src/wait-for-operation-bundled.js**: Applied the same fix to the bundled version
- **dist/ndb-wait/**: Rebuilt the action bundle with updated code

## How to Use in Workflow

Enable debug logging to see the response structure:

```yaml
- name: Wait for operation
  uses: Mrpye/nutanix-ndb-github-action/ndb-wait@main
  with:
    base_url: ${{ vars.NDB_API_URL }}
    operation_id: ${{ steps.create.outputs.operation_id }}
    username: ${{ secrets.NDB_USERNAME }}
    password: ${{ secrets.NDB_PASSWORD }}
    # ... other inputs
  env:
    RUNNER_DEBUG: '1'  # Enable debug logging
```

The debug output will show something like:
```
Response keys: status, operation, createdTime, ...
Operation keys: status, percentage_complete, ...
```

This helps confirm whether the percentage field exists and what its path is.
