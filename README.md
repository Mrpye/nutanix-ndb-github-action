# nutanix-ndb-github-action# NDB databases action

Call the database operations in [swagger.yaml](swagger.yaml):

| `operation`      | Endpoint                          | Inputs                                                                           |
| ---------------- | --------------------------------- | -------------------------------------------------------------------------------- |
| `list` (default) | `GET /databases`                  | List query inputs below                                                          |
| `provision`      | `POST /databases/provision`       | Required `body`                                                                  |
| `get`            | `GET /databases/{database_id}`    | Required `database_id`; get query inputs below                                   |
| `update`         | `PATCH /databases/{database_id}`  | Required `database_id` and `body`; optional `set_lcm_config`, `unset_lcm_config` |
| `deregister`     | `DELETE /databases/{database_id}` | Required `database_id`; optional `body`                                          |

```yaml
steps:
  - id: ndb
    uses: OWNER/REPOSITORY@VERSION
    with:
      base_url: ${{ vars.NDB_API_URL }}
      username: ${{ secrets.NDB_USERNAME }}
      password: ${{ secrets.NDB_PASSWORD }}
      detailed: "true"
  - name: Use the response
    env:
      DATABASES: ${{ steps.ndb.outputs.databases }}
    run: echo "Retrieved database data"
```

Replace `OWNER/REPOSITORY@VERSION` with the published action reference, preferably pinned to a commit SHA. `base_url` is the API base URL including any path prefix; the action appends the selected endpoint. For example, `https://ndb.example.com/era/v0.9` sends a list request to `https://ndb.example.com/era/v0.9/databases`. Use the base URL appropriate for your NDB deployment.

For example, provision a database using a JSON payload stored in a secret:

```yaml
- id: provision
  uses: OWNER/REPOSITORY@VERSION
  with:
    base_url: ${{ vars.NDB_API_URL }}
    username: ${{ secrets.NDB_USERNAME }}
    password: ${{ secrets.NDB_PASSWORD }}
    operation: provision
    body: ${{ secrets.NDB_PROVISION_BODY }}
```

The `body` input is a JSON object following `ProvisionDatabaseModel`, `UpdateDatabaseModel`, or `DatabaseDeregisterInfo` in the Swagger, depending on the operation. Provisioning requires deployment-specific profiles and other settings; see the Swagger operation description. Payloads may contain credentials, so use secrets and HTTPS. Deregistration can delete database resources depending on the supplied settings: review them carefully before running the action.

Authentication is optional because the Swagger security definitions are commented out. Supply either `username` and `password` for HTTP Basic authentication, or `authorization` for the complete Authorization header value (for example, `Bearer <token>`). Store credentials in GitHub secrets. Authenticated requests require HTTPS; TLS certificate verification is enabled unless `ignore_ssl_errors` is set.

Set `ignore_ssl_errors: "true"` to skip TLS certificate validation (for example, for self-signed NDB certificates). It defaults to `false`, emits a warning annotation when enabled, and weakens protection against interception, so use it only with trusted servers and networks.

Optional list query inputs are `value_type`, `value`, `detailed`, `load_dbserver_cluster`, `order_by_dbserver_cluster`, `order_by_dbserver_logical_cluster`, and `time_zone`. The get operation accepts `value_type` (`id`, `name`, or `database-name`), `detailed`, `load_dbserver_cluster`, and `time_zone`. Boolean inputs accept `true` or `false`. Omitted inputs are left to the server's defaults; inputs not applicable to the selected operation are rejected.

The list operation returns a JSON array in the `databases` output. The other operations return JSON objects in the `result` output. Provisioning and deregistration return task information; a successful request does not necessarily mean the task has completed. Treat outputs as potentially sensitive and avoid printing them in workflow logs.

A non-200 response, malformed or unexpected JSON, invalid input, or network error fails the step. The action does not follow redirects and has a 30-second request timeout.

The action logs the selected operation and reports failures as GitHub Actions error annotations. Provision and deregistration also emit a notice that the returned task may still be running. Enable step debug logging for additional diagnostic messages. Credentials are registered for masking; request bodies and responses are not logged.

For local development, run `npm ci`, `npm run build`, and `npm test`. Rebuild and commit all files in `dist` whenever the action source or its dependencies change: GitHub executes the bundle without installing packages.
