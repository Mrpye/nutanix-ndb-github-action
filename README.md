# nutanix-ndb-github-action# NDB databases action

Select a resource `namespace` (default `database`) and an `operation` (default `list`). Available operations are listed in [operations.json](operations.json), together with their Swagger paths, methods, parameters, and body types.

| Namespace | Operations |
| --- | --- |
| `log` | `list`, `create` |
| `alert` | `list`, `update_bulk`, `get`, `update`, `list_policies`, `get_policy_by_name`, `get_policy`, `update_policy`, `get_purge_interval`, `update_purge_interval` |
| `clone` | `list`, `get`, `deregister`, `update`, `refresh`, `refresh_input_file` |
| `cluster` | `list`, `get`, `update`, `delete`, `get_by_name`, `supported_clouds` |
| `database` | `list`, `provision`, `register`, `get`, `deregister`, `update`, `restore`, `provision_input_file`, `register_input_file` |
| `dbserver` | `list`, `provision`, `register`, `get`, `update`, `deregister`, `patch` |
| `dbserver_cluster` | `list`, `provision`, `register`, `get`, `update`, `deregister`, `patch` |
| `operation` | `list`, `short_info`, `get` |
| `profile` | `list`, `create`, `update`, `delete`, `create_version`, `get_version`, `update_version`, `delete_version`, `latest_version`, `input_file` |
| `network` | `list`, `create`, `validate_gateway`, `update`, `delete`, `add_ip_pool`, `remove_ip_pool` |
| `sla` | `list`, `create`, `get_by_name`, `get`, `update`, `delete` |
| `tag` | `list`, `create`, `update`, `delete` |
| `time_machine` | `list`, `get`, `delete`, `update`, `create_snapshot`, `log_catchup`, `capability`, `pause`, `resume`, `list_clones`, `create_clone`, `clone_input_file`, `clone_input_file_by_name`, `candidate_dbservers` |
| `snapshot` | `list`, `get`, `delete`, `files` |

For catalog operations other than the existing database and database-server operations described below, supply `path_parameters` and `query_parameters` as JSON objects keyed by the exact Swagger parameter names. Use JSON booleans for boolean query parameters. For operations listing the `client_tz` header, pass it through the `client_tz` input; use `authorization` for the Swagger authorization header. The `body` input accepts the JSON type and nullability specified in the catalog. Unknown or invalid parameters are rejected.

```yaml
- id: clone
  uses: OWNER/REPOSITORY@VERSION
  with:
    base_url: ${{ vars.NDB_API_URL }}
    username: ${{ secrets.NDB_USERNAME }}
    password: ${{ secrets.NDB_PASSWORD }}
    namespace: clone
    operation: get
    path_parameters: '{"clone_id":"example-id"}'
    query_parameters: '{"detailed":true}'
# Response: steps.clone.outputs.result
```

`result` contains JSON-encoded data. For Swagger operations with unspecified response schemas, text responses are JSON-encoded strings and empty responses are `""`. Catalog operations accept successful 2xx responses; the existing database and database-server operations retain their 200-only behavior.

Existing database operations in [swagger.yaml](swagger.yaml) use their individual inputs rather than `path_parameters` or `query_parameters`:

| `operation`      | Endpoint                          | Inputs                                                                           |
| ---------------- | --------------------------------- | -------------------------------------------------------------------------------- |
| `list` (default) | `GET /databases`                  | List query inputs below                                                          |
| `provision`      | `POST /databases/provision`       | Required `body`                                                                  |
| `get`            | `GET /databases/{database_id}`    | Required `database_id`; get query inputs below                                   |
| `update`         | `PATCH /databases/{database_id}`  | Required `database_id` and `body`; optional `set_lcm_config`, `unset_lcm_config` |
| `deregister`     | `DELETE /databases/{database_id}` | Required `database_id`; optional `body`                                          |

Existing database server operations (`namespace: dbserver`) also use their individual inputs:

| `operation` | Endpoint | Inputs |
| --- | --- | --- |
| `list` | `GET /dbservers` | Optional list query inputs below |
| `provision` | `POST /dbservers/provision` | Required `body` |
| `register` | `POST /dbservers/register` | Optional `body` |
| `get` | `GET /dbservers/{dbserver_id}` | Required `dbserver_id`; optional get query inputs below |
| `update` | `PUT /dbservers/{dbserver_id}` | Required `dbserver_id` and `body`; optional `set_lcm_config`, `unset_lcm_config` |
| `deregister` | `DELETE /dbservers/{dbserver_id}` | Required `dbserver_id` and `body` |
| `patch` | `POST /dbservers/{dbserver_id}/patch` | Required `dbserver_id`; optional `body` |

The previous `dbservers_`-prefixed operation names remain supported as database server aliases when `namespace` is omitted or set to `dbserver`.

For database server list, query inputs are `value_type`, `value`, `load_dbserver_cluster`, `load_databases`, `load_clones`, `detailed`, `load_metrics`, and `time_zone`. Get accepts the same inputs except `value`, plus `curator`; its `value_type` can be `id`, `ip`, `name`, `vm-cluster-name`, `vm-cluster-uuid`, `dbserver-cluster-id`, `nx-cluster-id`, or `fqdn`.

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

Optional database list query inputs are `value_type`, `value`, `detailed`, `load_dbserver_cluster`, `order_by_dbserver_cluster`, `order_by_dbserver_logical_cluster`, and `time_zone`. Database get accepts `value_type` (`id`, `name`, or `database-name`), `detailed`, `load_dbserver_cluster`, and `time_zone`. Boolean inputs accept `true` or `false`. Omitted inputs are left to the server's defaults; inputs not applicable to the selected operation are rejected.

The database `list` operation returns a JSON array in the `databases` output. All other operations use `result`; the response shape depends on the operation. Provisioning and deregistration can return task information; a successful request does not necessarily mean the task has completed. Treat outputs as potentially sensitive and avoid printing them in workflow logs.

A non-success response, malformed or unexpected JSON, invalid input, or network error fails the step. The action does not follow redirects and has a 30-second request timeout.

The action logs the selected operation and reports failures as GitHub Actions error annotations. Operations whose Swagger response is a task emit a notice that the returned task may still be running. Enable step debug logging for additional diagnostic messages. Credentials are registered for masking; request bodies and responses are not logged.

For local development, run `npm ci`, `npm run build`, and `npm test`. Rebuild and commit all files in `dist` whenever the action source or its dependencies change: GitHub executes the bundle without installing packages.
