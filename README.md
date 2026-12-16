# Nutanix NDB GitHub Actions

Use Nutanix Database Service (NDB) from GitHub Actions workflows. This repository provides two actions:

| Action                                        | Purpose                                                                                 |
| --------------------------------------------- | --------------------------------------------------------------------------------------- |
| [`ndb-operations`](ndb-operations/action.yml) | Call NDB database, database-server, and catalog API operations.                         |
| [`ndb-wait`](ndb-wait/action.yml)             | Poll an NDB operation until it reaches a target status or the attempt limit is reached. |

Both actions run on the GitHub-hosted Node.js 20 runtime. You can use them together to submit an operation and wait for it to finish.

## Get started

### Prerequisites

- A GitHub Actions workflow.
- Network access from the workflow runner to your NDB API.
- NDB credentials or an authorization header if your NDB deployment requires authentication.

### Configure credentials

Add credentials under your repository or organization **Settings → Secrets and variables → Actions**. The examples below use:

- `NDB_API_URL` as a repository variable.
- `NDB_USERNAME` and `NDB_PASSWORD` as repository secrets.
- `NDB_PROVISION_BODY` as a secret containing the JSON request body when provisioning.

Use the base URL appropriate for your NDB deployment. The operations action supports a URL with an API path prefix; it appends the selected endpoint to that prefix. The wait action polls `/era/v0.9/operations/{operation_id}` from the supplied URL origin.

### List databases

```yaml
name: List NDB databases

on:
  workflow_dispatch:

jobs:
  list:
    runs-on: ubuntu-latest
    steps:
      - name: List databases
        id: databases
        uses: Mrpye/nutanix-ndb-github-action/ndb-operations@main
        with:
          base_url: ${{ vars.NDB_API_URL }}
          username: ${{ secrets.NDB_USERNAME }}
          password: ${{ secrets.NDB_PASSWORD }}
          namespace: database
          operation: list

      - name: Use the response
        env:
          DATABASES: ${{ steps.databases.outputs.databases }}
        run: echo "Database list retrieved"
```

Replace `@main` with a published version tag or, preferably, a full commit SHA when pinning actions in production.

## Actions

### `ndb-operations`

Makes one request to the NDB API and exposes the response as a JSON-encoded output.

```yaml
- name: Get a database server
  id: server
  uses: Mrpye/nutanix-ndb-github-action/ndb-operations@main
  with:
    base_url: ${{ vars.NDB_API_URL }}
    username: ${{ secrets.NDB_USERNAME }}
    password: ${{ secrets.NDB_PASSWORD }}
    namespace: dbserver
    operation: get
    path_parameters: '{"dbserver_id":" ${{ vars.NDB_SERVER_ID }}"}'
    load_databases: "true"
```

Use `steps.server.outputs.result` to access the response. For the `database` namespace's `list` operation, the output is `steps.<step-id>.outputs.databases`.

#### Namespaces and operations

The catalog action supports these namespaces:

`alert`, `clone`, `cluster`, `database`, `dbserver`, `dbserver_cluster`, `log`, `network`, `operation`, `profile`, `sla`, `snapshot`, `tag`, and `time_machine`.

See the [operation catalog](src/operations.json) for each namespace's operations, HTTP method and path, required parameters, body schema, and response type. For example, the catalog includes `time_machine.create_clone`, `snapshot.files`, `profile.create_version`, and `alert.update_policy`.

Catalog operations use the Swagger parameter names in JSON objects:

```yaml
- name: Get a clone
  id: clone
  uses: Mrpye/nutanix-ndb-github-action/ndb-operations@main
  with:
    base_url: ${{ vars.NDB_API_URL }}
    username: ${{ secrets.NDB_USERNAME }}
    password: ${{ secrets.NDB_PASSWORD }}
    namespace: clone
    operation: get
    path_parameters: '{"clone_id":"example-id"}'
```

Use `path_parameters` and `query_parameters` for catalog operations. The action validates parameter names and JSON types against the catalog and rejects unsupported inputs. Use `client_tz` only when the selected operation supports that header. For catalog operations, successful 2xx responses are accepted.

The existing database and database-server operations accept operation-specific inputs instead of `path_parameters` and `query_parameters`. The `database` namespace is the default, and the default operation is `list`.

| Namespace  | Operations                                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------------------------ |
| `database` | `list`, `provision`, `register`, `get`, `deregister`, `update`, `restore`, `provision_input_file`, `register_input_file` |
| `dbserver` | `list`, `provision`, `register`, `get`, `update`, `deregister`, `patch`                                                  |

Database-server operations use inputs such as `dbserver_id`, `value_type`, and `load_databases`. The older `dbservers_`-prefixed operation names are also supported when the namespace is omitted or set to `dbserver`.

#### Outputs

| Output      | Available for        | Description                                                         |
| ----------- | -------------------- | ------------------------------------------------------------------- |
| `databases` | `database` + `list`  | JSON array of databases.                                            |
| `result`    | All other operations | JSON-encoded response; the response shape depends on the operation. |

Task-returning operations may succeed before the NDB task has finished. Use `ndb-wait` to wait on its operation ID. The action fails the workflow step for invalid inputs, network errors, unexpected responses, or unsuccessful HTTP status codes. Database and database-server operations require HTTP 200; catalog operations accept any successful 2xx response.

### `ndb-wait`

Polls the NDB operations endpoint until the operation reaches `target_status` or the maximum number of attempts is reached. The default target status is `5`. When the maximum is exceeded, the action fails the step and reports its last status and attempt count.

This example submits a database provision request, then waits for the returned task. Supply a deployment-specific JSON body through the `NDB_PROVISION_BODY` secret:

```yaml
steps:
  - name: Provision database
    id: provision
    uses: Mrpye/nutanix-ndb-github-action/ndb-operations@main
    with:
      base_url: ${{ vars.NDB_API_URL }}
      username: ${{ secrets.NDB_USERNAME }}
      password: ${{ secrets.NDB_PASSWORD }}
      namespace: database
      operation: provision
      body: ${{ secrets.NDB_PROVISION_BODY }}

  - name: Wait for provisioning
    id: wait
    uses: Mrpye/nutanix-ndb-github-action/ndb-wait@main
    with:
      base_url: ${{ vars.NDB_API_URL }}
      username: ${{ secrets.NDB_USERNAME }}
      password: ${{ secrets.NDB_PASSWORD }}
      operation_id: ${{ fromJSON(steps.provision.outputs.result).operationId }}
      max_attempts: "30"
      interval_ms: "10000"
```

#### Inputs and outputs

| Input                  | Required | Default | Description                                                                                           |
| ---------------------- | -------- | ------- | ----------------------------------------------------------------------------------------------------- |
| `base_url`             | Yes      | —       | NDB URL. The action polls `/era/v0.9/operations/{operation_id}` on this host.                         |
| `operation_id`         | Yes      | —       | ID of the NDB operation to poll.                                                                      |
| `username`, `password` | No       | —       | Use together for HTTP Basic authentication.                                                           |
| `authorization`        | No       | —       | Complete `Authorization` header value, such as `Bearer <token>`. Use instead of Basic authentication. |
| `target_status`        | No       | `5`     | Numeric status that completes the wait.                                                               |
| `max_attempts`         | No       | `10`    | Maximum polls; `0` retries without a limit.                                                           |
| `interval_ms`          | No       | `10000` | Delay between polls in milliseconds.                                                                  |
| `ignore_ssl_errors`    | No       | `false` | Disable TLS certificate validation. Avoid in production.                                              |

| Output      | Description                                                |
| ----------- | ---------------------------------------------------------- |
| `status`    | Final operation status code.                               |
| `completed` | Whether the target status was reached (`true` or `false`). |
| `attempts`  | Number of polls performed.                                 |
| `reason`    | `target_status_reached` or `max_attempts_exceeded`.        |

## Authentication and TLS

For either action, authenticate with either `username` and `password`, or the complete `authorization` header value. Store credentials in GitHub secrets; do not put credentials or sensitive request bodies directly in workflow files. The operations action requires HTTPS when authentication is configured.

TLS certificate verification is enabled by default. Setting `ignore_ssl_errors: "true"` disables verification and emits a warning for the operations action. Use this only for trusted servers and networks, such as a development environment with a self-signed certificate.

## Development

Requirements: Node.js 20 and npm.

```sh
npm ci
npm test
npm run bundle
```

Commit updated files in `dist` whenever action source or dependencies change; GitHub executes the committed bundles without installing packages.

## Project structure

```text
ndb-operations/   NDB API action metadata
ndb-wait/         Operation polling action metadata
src/              Action implementations and operation catalog
dist/             Bundled action entry points used by GitHub
test/             Automated tests
docs/             Supporting documentation
```
