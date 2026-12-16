# Wait for Operation - GitHub Action

A GitHub Action that polls a Nutanix NDB operation endpoint until it reaches a target status or times out.

## Features

- ✅ Polls NDB operation endpoints with configurable retry logic
- ✅ Supports both Basic and Bearer token authentication
- ✅ Configurable target status, max attempts, and polling interval
- ✅ SSL certificate validation can be disabled (not recommended for production)
- ✅ Comprehensive error handling and logging
- ✅ Secrets masking to protect credentials in logs
- ✅ Works with GitHub Actions workflows

## Quick Start

Add this to your GitHub Actions workflow:

```yaml
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Create NDB Operation
        id: create_operation
        uses: Mrpye/nutanix-ndb-github-action@main
        with:
          base_url: ${{ vars.NDB_BASE_URL }}
          operation: provision
          # ... other operation inputs ...

      - name: Wait for Operation
        id: wait_operation
        uses: Mrpye/nutanix-ndb-github-action/wait-for-operation@main
        with:
          base_url: ${{ vars.NDB_BASE_URL }}
          operation_id: ${{ steps.create_operation.outputs.operation_id }}
          username: ${{ secrets.NDB_USERNAME }}
          password: ${{ secrets.NDB_PASSWORD }}
          target_status: '5'
          max_attempts: '30'
          interval_ms: '10000'

      - name: Check Result
        if: success()
        run: |
          echo "Operation completed with status: ${{ steps.wait_operation.outputs.status }}"
          echo "Total attempts: ${{ steps.wait_operation.outputs.attempts }}"
```

## Inputs

| Input | Required | Default | Description |
|-------|----------|---------|-------------|
| `base_url` | ✅ Yes | - | NDB API base URL (e.g., `https://ndb.example.com:8443`) |
| `operation_id` | ✅ Yes | - | The operation ID to poll |
| `username` | ❌ No | - | Username for HTTP Basic authentication |
| `password` | ❌ No | - | Password for HTTP Basic authentication |
| `authorization` | ❌ No | - | Complete Authorization header (e.g., `Bearer token...`) |
| `target_status` | ❌ No | `5` | Target operation status to wait for (5 = completed) |
| `max_attempts` | ❌ No | `10` | Maximum polling attempts (0 = unlimited) |
| `interval_ms` | ❌ No | `10000` | Milliseconds between polling attempts |
| `ignore_ssl_errors` | ❌ No | `false` | Ignore SSL certificate validation errors |

### Authentication

Choose one of:
- **Basic Auth**: Provide both `username` and `password`
- **Bearer Token**: Provide `authorization` header value
- **No Auth**: Leave all empty (if NDB instance allows unauthenticated access)

> ⚠️ Always use GitHub Secrets for credentials! Never hardcode passwords or tokens.

## Outputs

| Output | Type | Description |
|--------|------|-------------|
| `status` | string | The final operation status code |
| `completed` | string | Whether operation reached target status (`true` or `false`) |
| `attempts` | string | Number of polling attempts made |
| `reason` | string | Reason for completion/failure |

### Completion Reasons

- `target_status_reached` - Operation reached the desired status
- `max_attempts_exceeded` - Polling exceeded maximum retry limit
- Error message - Network or validation error occurred

## Operation Status Codes

Nutanix NDB operations typically use these status codes:

| Status | Meaning |
|--------|---------|
| 0 | Idle |
| 1 | In Progress |
| 2 | Paused |
| 3 | Suspended |
| 4 | Failed |
| 5 | Completed ✅ (default target) |

## Examples

### Example 1: Basic Wait with Defaults

```yaml
- name: Wait for Operation
  uses: Mrpye/nutanix-ndb-github-action/wait-for-operation@main
  with:
    base_url: https://ndb.example.com:8443
    operation_id: ${{ steps.provision.outputs.operation_id }}
    username: ${{ secrets.NDB_USER }}
    password: ${{ secrets.NDB_PASS }}
```

### Example 2: Long-Running Operation with Extended Polling

```yaml
- name: Wait for Large Database Provision
  uses: Mrpye/nutanix-ndb-github-action/wait-for-operation@main
  with:
    base_url: https://ndb.example.com:8443
    operation_id: ${{ steps.provision.outputs.operation_id }}
    authorization: Bearer ${{ secrets.NDB_TOKEN }}
    target_status: '5'
    max_attempts: '180'      # 3 hours with 1 minute interval
    interval_ms: '60000'     # Check every minute
```

### Example 3: Failed Operation Handling

```yaml
- name: Wait for Operation
  id: wait
  uses: Mrpye/nutanix-ndb-github-action/wait-for-operation@main
  with:
    base_url: https://ndb.example.com:8443
    operation_id: ${{ steps.create.outputs.operation_id }}
    username: ${{ secrets.NDB_USER }}
    password: ${{ secrets.NDB_PASS }}
    max_attempts: '30'

- name: Handle Failure
  if: failure()
  run: |
    echo "❌ Operation failed or timed out"
    echo "Status: ${{ steps.wait.outputs.status }}"
    echo "Reason: ${{ steps.wait.outputs.reason }}"
    echo "Attempts: ${{ steps.wait.outputs.attempts }}"
    exit 1
```

### Example 4: Conditional Next Steps

```yaml
- name: Wait for Database Clone
  id: clone_wait
  uses: Mrpye/nutanix-ndb-github-action/wait-for-operation@main
  with:
    base_url: https://ndb.example.com:8443
    operation_id: ${{ steps.clone.outputs.operation_id }}
    username: ${{ secrets.NDB_USER }}
    password: ${{ secrets.NDB_PASS }}

- name: Run Tests on Cloned Database
  if: steps.clone_wait.outputs.completed == 'true'
  run: ./test-database.sh

- name: Notify Slack on Failure
  if: failure()
  uses: slack-notify@v1
  with:
    message: "Database clone failed: ${{ steps.clone_wait.outputs.reason }}"
```

## Troubleshooting

### "Input 'operation_id' is required"
Ensure you're passing the `operation_id` output from the previous operation step.

### "Failed to fetch operation status" (HTTP errors)
- Verify the `base_url` is correct and accessible
- Check that credentials are correct
- Ensure the operation ID is valid

### "Operation timed out"
- Increase `max_attempts` or `interval_ms`
- Check if the operation is actually progressing
- Look at NDB logs for the operation status

### SSL Certificate Errors
If you encounter SSL certificate validation errors:
```yaml
- name: Wait for Operation
  uses: Mrpye/nutanix-ndb-github-action/wait-for-operation@main
  with:
    base_url: https://ndb.example.com:8443
    operation_id: ${{ steps.op.outputs.operation_id }}
    username: ${{ secrets.NDB_USER }}
    password: ${{ secrets.NDB_PASS }}
    ignore_ssl_errors: 'true'
```

> ⚠️ Only use this in test/dev environments! Use proper SSL certificates in production.

## Implementation Details

The action:
1. Reads inputs from GitHub Actions environment variables
2. Validates required inputs (base_url, operation_id)
3. Polls `/era/v0.9/operations/{operationId}` endpoint
4. Extracts status from response
5. Checks if status matches target_status
6. Retries with configured interval until success or max attempts reached
7. Sets outputs for downstream steps
8. Masks passwords and tokens in logs

## Performance Notes

- **Default interval**: 10 seconds between polls
- **Default attempts**: 10 (100 seconds max with defaults)
- **Network timeout**: None specified (uses Node.js defaults ~30 seconds)

For typical NDB operations:
- Quick operations (< 1 minute): Use defaults
- Medium operations (1-10 minutes): `max_attempts: 60`, `interval_ms: 10000`
- Long operations (> 10 minutes): `max_attempts: 180`, `interval_ms: 30000`

## Contributing

This action is part of the Nutanix NDB GitHub Action toolkit. For issues or improvements, please submit a pull request or issue to the repository.

## License

MIT
