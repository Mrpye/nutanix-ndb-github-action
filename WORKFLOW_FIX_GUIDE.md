# Workflow Fix: Operation ID Retrieval

## ✅ What Was Fixed

The workflow example was not correctly retrieving the `operationId` from the NDB API response. It had two issues:

### Issue 1: Incorrect Output Reference
❌ **Before:**
```yaml
operation_id: ${{steps.create_clone.outputs.operationId}}
```

The `ndb-operations` action doesn't have an `operationId` output directly. Instead, it returns a `result` output containing the full JSON response.

✅ **After:**
```yaml
operation_id: ${{ fromJson(steps.create_clone.outputs.result).operationId }}
```

This correctly:
1. Takes the `result` output from the create_clone step
2. Parses it as JSON using `fromJson()`
3. Extracts the `operationId` field from the parsed JSON

### Issue 2: Wrong Action Used
❌ **Before:**
```yaml
uses: Mrpye/nutanix-ndb-github-action/ndb-wait@main
```

This referenced `ndb-wait`, which is the catalog API action, not the wait-for-operation action.

✅ **After:**
```yaml
uses: Mrpye/nutanix-ndb-github-action/wait-for-operation@main
```

This correctly uses the dedicated `wait-for-operation` action which is designed specifically for polling operations.

## How It Works

### Step 1: Create Clone Operation
```yaml
- name: Create db from time machine snapshot
  id: create_clone
  uses: Mrpye/nutanix-ndb-github-action/ndb-operations@main
  with:
    base_url: ${{ vars.NDB_BASE_URL }}
    # ... other inputs ...
```

**Output:** `result` (JSON string containing the API response)

Example response:
```json
{
  "operationId": "12345-67890-abcde",
  "status": 1,
  "message": "Clone operation started",
  "other_fields": "..."
}
```

### Step 2: Extract Operation ID
```yaml
- name: Create annotation for build error
  run: echo "${{ fromJson(steps.create_clone.outputs.result).operationId }}"
```

**What happens:**
1. `steps.create_clone.outputs.result` → Gets the JSON string
2. `fromJson()` → Parses JSON string into object
3. `.operationId` → Accesses the operationId field
4. Result: `"12345-67890-abcde"`

### Step 3: Wait for Operation
```yaml
- name: Wait for operation to complete
  id: wait_operation
  uses: Mrpye/nutanix-ndb-github-action/wait-for-operation@main
  with:
    operation_id: ${{ fromJson(steps.create_clone.outputs.result).operationId }}
    # ... other inputs ...
```

**What happens:**
1. Operation ID is passed to the wait-for-operation action
2. Action polls `/era/v0.9/operations/{operationId}` endpoint
3. Waits until status = 5 (completed) or timeout
4. Returns status, completed flag, and attempt count

## GitHub Actions Expressions

### `fromJson()` Function
Converts a JSON string into an object for access in expressions:

```yaml
# Example response string
result: '{"operationId": "12345", "status": 1}'

# Access fields:
${{ fromJson(steps.create_clone.outputs.result).operationId }}  # "12345"
${{ fromJson(steps.create_clone.outputs.result).status }}       # 1
```

### Context Variables
```yaml
steps.STEP_ID.outputs.OUTPUT_NAME     # Access step outputs
vars.VARIABLE_NAME                     # Access repository variables
secrets.SECRET_NAME                    # Access secrets
```

## Complete Fixed Workflow Section

```yaml
steps:
  # Step 1: Create the clone operation
  - name: Create db from time machine snapshot
    id: create_clone
    uses: Mrpye/nutanix-ndb-github-action/ndb-operations@main
    with:
      base_url: ${{ vars.NDB_BASE_URL }}
      username: ${{ secrets.NDB_USERNAME }}
      password: ${{ secrets.NDB_PASSWORD }}
      namespace: 'time_machine'
      operation: 'create_clone'
      path_parameters: '{"timemachine_id":"e10ce614-2c3c-4b83-bc24-554fc3f1a2cf"}'
      body: |
        {
          "name": "my_clone",
          "description": "Clone for testing",
          ...
        }

  # Step 2: Extract operation ID for verification
  - name: Get operation ID
    run: |
      echo "Operation ID: ${{ fromJson(steps.create_clone.outputs.result).operationId }}"

  # Step 3: Wait for operation to complete
  - name: Wait for operation to complete
    id: wait_operation
    uses: Mrpye/nutanix-ndb-github-action/wait-for-operation@main
    with:
      base_url: ${{ vars.NDB_BASE_URL }}
      username: ${{ secrets.NDB_USERNAME }}
      password: ${{ secrets.NDB_PASSWORD }}
      operation_id: ${{ fromJson(steps.create_clone.outputs.result).operationId }}
      target_status: '5'      # 5 = Completed
      max_attempts: '60'      # Try up to 60 times
      interval_ms: '30000'    # Wait 30 seconds between attempts
      ignore_ssl_errors: 'true'

  # Step 4: Verify result
  - name: Check operation results
    run: |
      echo "Status: ${{ steps.wait_operation.outputs.status }}"
      echo "Completed: ${{ steps.wait_operation.outputs.completed }}"
      echo "Attempts: ${{ steps.wait_operation.outputs.attempts }}"
      
      if [ "${{ steps.wait_operation.outputs.completed }}" == "false" ]; then
        echo "Operation failed!"
        exit 1
      fi
```

## Troubleshooting

### "operationId is undefined"
If you see this error, the JSON parsing failed. Debug with:
```yaml
- run: echo "Full result: ${{ steps.create_clone.outputs.result }}"
- run: echo "Parsed: ${{ fromJson(steps.create_clone.outputs.result) }}"
```

### "Unexpected token < in JSON"
The result output contains HTML error response. Check:
1. Base URL is correct
2. Credentials are correct
3. Endpoint is accessible

### Operation ID format is wrong
Verify the response format matches your NDB API version:
```yaml
- run: |
    echo "Result: ${{ steps.create_clone.outputs.result }}"
    # Look for the operationId field in the JSON
```

## Related Documentation

- **Action Usage**: See `WAIT_FOR_OPERATION_README.md`
- **Workflow Examples**: See `.github/workflows/example_wait_for_operation.yaml`
- **API Response Format**: Check your NDB API documentation

## Key Takeaways

✅ Always use `fromJson()` to parse JSON string outputs  
✅ Check the correct action name (wait-for-operation vs ndb-wait)  
✅ Verify field names match your NDB API version  
✅ Use GitHub Actions expressions syntax: `${{ ... }}`  
✅ Test with `echo` commands to debug extraction  

## File Changed
- `.github/workflows/example_wait_for_operation.yaml`
  - Line 73: Fixed operation_id extraction
  - Line 78: Changed action to wait-for-operation
