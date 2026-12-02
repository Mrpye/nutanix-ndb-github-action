# nutanix-ndb-github-action# NDB databases action

Select `namespace: database` (the default) or `namespace: dbserver`, then set `operation`. The operation defaults to `list` in either namespace.

Database operations in [swagger.yaml](swagger.yaml):

| `operation`      | Endpoint                          | Inputs                                                                           |
| ---------------- | --------------------------------- | -------------------------------------------------------------------------------- |
| `list` (default) | `GET /databases`                  | List query inputs below                                                          |
| `provision`      | `POST /databases/provision`       | Required `body`                                                                  |
| `get`            | `GET /databases/{database_id}`    | Required `database_id`; get query inputs below                                   |
| `update`         | `PATCH /databases/{database_id}`  | Required `database_id` and `body`; optional `set_lcm_config`, `unset_lcm_config` |
| `deregister`     | `DELETE /databases/{database_id}` | Required `database_id`; optional `body`                                          |

Database server operations (`namespace: dbserver`):

| `operation` | Endpoint | Inputs |
| --- | --- | --- |
| `list` | `GET /dbservers` | Optional list query inputs below |
| `validate_name` | `GET /dbservers/validate-name` | Required `dbserver_name` |
| `provision` | `POST /dbservers/provision` | Required `body` |
| `register` | `POST /dbservers/register` | Optional `body` |
| `get` | `GET /dbservers/{dbserver_id}` | Required `dbserver_id`; optional get query inputs below |
| `update` | `PUT /dbservers/{dbserver_id}` | Required `dbserver_id` and `body`; optional `set_lcm_config`, `unset_lcm_config` |
| `deregister` | `DELETE /dbservers/{dbserver_id}` | Required `dbserver_id` and `body` |
| `patch` | `POST /dbservers/{dbserver_id}/patch` | Required `dbserver_id`; optional `body` |

The previous `dbservers_`-prefixed operation names remain supported as database server aliases when `namespace` is omitted or set to `dbserver`.

For database server list, query inputs are `value_type`, `value`, `load_dbserver_cluster`, `load_databases`, `load_clones`, `detailed`, `load_metrics`, and `time_zone`. Get accepts the same inputs except `value`, plus `curator`; its `value_type` can be `id`, `ip`, `name`, `vm-cluster-name`, `vm-cluster-uuid`, `dbserver-cluster-id`, `nx-cluster-id`, or `fqdn`. The validate-name operation sends `dbserver_name` as the `name` query parameter.

For example, retrieve a database server:

```yaml
- id: server
  uses: OWNER/REPOSITORY@VERSION
  with:
    base_url: ${{ vars.NDB_API_URL }}
    username: ${{ secrets.NDB_USERNAME }}
    password: ${{ secrets.NDB_PASSWORD }}
    namespace: dbserver
    operation: get
    dbserver_id: ${{ vars.NDB_SERVER_ID }}
    load_databases: "true"
# The JSON response is available as steps.server.outputs.result.
```

Database server request bodies follow the corresponding models in the Swagger. Register and patch also accept JSON `null`. Provision, register, deregister, and patch return task information, and success does not necessarily mean the task has completed. Review mutating requests carefully; payloads can contain credentials.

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

For database operations, the `body` input is a JSON object following `ProvisionDatabaseModel`, `UpdateDatabaseModel`, or `DatabaseDeregisterInfo` in the Swagger, depending on the operation. Provisioning requires deployment-specific profiles and other settings; see the Swagger operation description. Payloads may contain credentials, so use secrets and HTTPS. Deregistration can delete database resources depending on the supplied settings: review them carefully before running the action.

Authentication is optional because the Swagger security definitions are commented out. Supply either `username` and `password` for HTTP Basic authentication, or `authorization` for the complete Authorization header value (for example, `Bearer <token>`). Store credentials in GitHub secrets. Authenticated requests require HTTPS; TLS certificate verification is enabled unless `ignore_ssl_errors` is set.

Set `ignore_ssl_errors: "true"` to skip TLS certificate validation (for example, for self-signed NDB certificates). It defaults to `false`, emits a warning annotation when enabled, and weakens protection against interception, so use it only with trusted servers and networks.

Optional list query inputs are `value_type`, `value`, `detailed`, `load_dbserver_cluster`, `order_by_dbserver_cluster`, `order_by_dbserver_logical_cluster`, and `time_zone`. The get operation accepts `value_type` (`id`, `name`, or `database-name`), `detailed`, `load_dbserver_cluster`, and `time_zone`. Boolean inputs accept `true` or `false`. Omitted inputs are left to the server's defaults; inputs not applicable to the selected operation are rejected.

The database `list` operation returns a JSON array in the `databases` output. All other operations use `result`; dbserver `list` returns an array and the others return objects. Provisioning and deregistration return task information; a successful request does not necessarily mean the task has completed. Treat outputs as potentially sensitive and avoid printing them in workflow logs.

A non-200 response, malformed or unexpected JSON, invalid input, or network error fails the step. The action does not follow redirects and has a 30-second request timeout.

The action logs the selected operation and reports failures as GitHub Actions error annotations. Task-returning provision, register, deregister, and database server patch operations also emit a notice that the returned task may still be running. Enable step debug logging for additional diagnostic messages. Credentials are registered for masking; request bodies and responses are not logged.

For local development, run `npm ci`, `npm run build`, and `npm test`. Rebuild and commit all files in `dist` whenever the action source or its dependencies change: GitHub executes the bundle without installing packages.
