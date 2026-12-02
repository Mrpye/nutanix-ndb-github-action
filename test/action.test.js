'use strict';

const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { promisify } = require('node:util');
const { createRequestOptions } = require('../index');

const execFileAsync = promisify(execFile);
const action = path.join(__dirname, '..', 'index.js');

async function runAction(inputs, entry = action) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ndb-action-'));
  const output = path.join(directory, 'output');
  fs.writeFileSync(output, '');
  const env = { ...process.env, GITHUB_OUTPUT: output };
  delete env.NODE_PATH;
  for (const key of Object.keys(env)) {
    if (key.startsWith('INPUT_')) delete env[key];
  }
  for (const [name, value] of Object.entries(inputs)) {
    env[`INPUT_${name.toUpperCase()}`] = value;
  }
  try {
    const result = await execFileAsync(process.execPath, [entry], { env }).catch((error) => error);
    return { ...result, output: fs.readFileSync(output, 'utf8') };
  } finally {
    fs.unlinkSync(output);
    fs.rmdirSync(directory);
  }
}

function assertOutput(output, name, value) {
  const lines = output.split(/\r?\n/);
  assert.equal(lines.length, 4);
  const header = lines[0].match(/^([^<]+)<<(ghadelimiter_[\w-]+)$/);
  assert.ok(header, `Invalid output header: ${lines[0]}`);
  assert.equal(header[1], name);
  assert.equal(lines[1], JSON.stringify(value));
  assert.equal(lines[2], header[2]);
  assert.equal(lines[3], '');
}

async function withServer(handler, callback) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    await callback(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test('requests databases with the API prefix and all provided query parameters', async () => {
  await withServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    assert.equal(request.method, 'GET');
    assert.equal(request.headers.accept, 'application/json');
    assert.equal(url.pathname, '/api/v1/databases');
    assert.deepEqual(Object.fromEntries(url.searchParams), {
      value_type: 'database-name',
      value: 'name & more',
      detailed: 'true',
      load_dbserver_cluster: 'false',
      order_by_dbserver_cluster: 'true',
      order_by_dbserver_logical_cluster: 'false',
      time_zone: 'Europe/London',
    });
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify([{ name: 'database\nname' }]));
  }, async (baseUrl) => {
    const result = await runAction({
      base_url: `${baseUrl}/api/v1/`,
      value_type: 'database-name',
      value: 'name & more',
      detailed: 'true',
      load_dbserver_cluster: 'false',
      order_by_dbserver_cluster: 'true',
      order_by_dbserver_logical_cluster: 'false',
      time_zone: 'Europe/London',
    });
    assert.equal(result.code, undefined, result.stderr);
    assertOutput(result.output, 'databases', [{ name: 'database\nname' }]);
    assert.doesNotMatch(result.stdout, /database\\nname/);
  });
});

test('leaves omitted query parameters to the server', async () => {
  await withServer((request, response) => {
    assert.equal(request.url, '/databases');
    response.end('[]');
  }, async (baseUrl) => {
    const result = await runAction({ base_url: baseUrl });
    assert.equal(result.code, undefined, result.stderr);
    assertOutput(result.output, 'databases', []);
  });
});

test('fails explicitly without emitting response bodies for HTTP and JSON errors', async () => {
  for (const [status, body, message] of [
    [401, 'sensitive server error', 'NDB returned HTTP 401'],
    [200, 'not json', 'NDB returned invalid JSON'],
    [200, '{}', 'NDB returned JSON that is not an array'],
  ]) {
    await withServer((request, response) => {
      response.writeHead(status);
      response.end(body);
    }, async (baseUrl) => {
      const result = await runAction({ base_url: baseUrl });
      assert.equal(result.code, 1);
      assert.match(result.stdout, new RegExp(`::error::Action failed with error Error: ${message}`));
      assert.doesNotMatch(result.stdout, /sensitive server error|not json/);
      assert.equal(result.output, '');
    });
  }
});

test('fails if the server interrupts the response', async () => {
  await withServer((request, response) => {
    response.writeHead(200, { 'content-length': 100 });
    response.write('[');
    setImmediate(() => response.destroy());
  }, async (baseUrl) => {
    const result = await runAction({ base_url: baseUrl });
    assert.equal(result.code, 1);
    assert.match(result.stdout, /NDB response was interrupted|Failed to read the NDB response/);
    assert.equal((result.stdout.match(/::error::/g) || []).length, 1);
    assert.equal(result.output, '');
  });
});

test('ignores self-signed certificate errors only when requested', async () => {
  const server = https.createServer({
    key: fs.readFileSync(path.join(__dirname, 'fixtures', 'self-signed-key.pem')),
    cert: fs.readFileSync(path.join(__dirname, 'fixtures', 'self-signed-cert.pem')),
  }, (request, response) => response.end('[]'));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `https://127.0.0.1:${server.address().port}`;
  try {
    const rejected = await runAction({ base_url: baseUrl });
    assert.equal(rejected.code, 1);
    assert.match(rejected.stdout, /NDB request failed/);

    const invalid = await runAction({ base_url: baseUrl, ignore_ssl_errors: 'yes' });
    assert.equal(invalid.code, 1);
    assert.match(invalid.stdout, /ignore_ssl_errors input must be true or false/);

    const accepted = await runAction({ base_url: baseUrl, ignore_ssl_errors: 'true' });
    assert.equal(accepted.code, undefined, accepted.stderr);
    assertOutput(accepted.output, 'databases', []);
    assert.match(accepted.stdout, /::warning::SSL certificate validation is disabled/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('reports invalid inputs once and does not send a request', async () => {
  let requests = 0;
  await withServer((request, response) => {
    requests++;
    response.end('[]');
  }, async (baseUrl) => {
    const result = await runAction({ base_url: baseUrl, detailed: 'invalid' });
    assert.equal(result.code, 1);
    assert.equal((result.stdout.match(/::error::/g) || []).length, 1);
    assert.match(result.stdout, /detailed input must be true or false/);
    assert.equal(result.output, '');
    assert.equal(requests, 0);
  });
});

test('gets a database by an encoded lookup value with supported parameters', async () => {
  await withServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    assert.equal(request.method, 'GET');
    assert.equal(url.pathname, '/api/databases/name%2Fwith%20space');
    assert.deepEqual(Object.fromEntries(url.searchParams), {
      value_type: 'database-name',
      detailed: 'false',
      load_dbserver_cluster: 'true',
      time_zone: 'UTC',
    });
    response.end('{"id":"db-id"}');
  }, async (baseUrl) => {
    const result = await runAction({
      base_url: `${baseUrl}/api`,
      operation: 'get',
      database_id: 'name/with space',
      value_type: 'database-name',
      detailed: 'false',
      load_dbserver_cluster: 'true',
      time_zone: 'UTC',
    });
    assert.equal(result.code, undefined, result.stderr);
    assertOutput(result.output, 'result', { id: 'db-id' });
  });
});

test('sends provision and update JSON bodies with the correct methods and parameters', async () => {
  const cases = [
    { operation: 'provision', method: 'POST', path: '/databases/provision', body: { name: 'new-db', databaseType: 'postgres_database' }, extra: {} },
    { operation: 'update', method: 'PATCH', path: '/databases/db-id?set_lcm_config=true&unset_lcm_config=false', body: { name: 'updated-db' }, extra: { database_id: 'db-id', set_lcm_config: 'true', unset_lcm_config: 'false' } },
  ];
  for (const item of cases) {
    await withServer((request, response) => {
      assert.equal(request.method, item.method);
      assert.equal(request.url, item.path);
      assert.equal(request.headers['content-type'], 'application/json');
      const chunks = [];
      request.on('data', (chunk) => chunks.push(chunk));
      request.on('end', () => {
        assert.deepEqual(JSON.parse(Buffer.concat(chunks).toString()), item.body);
        response.end('{"id":"response-id"}');
      });
    }, async (baseUrl) => {
      const result = await runAction({
        base_url: baseUrl, operation: item.operation, body: JSON.stringify(item.body), ...item.extra,
      });
      assert.equal(result.code, undefined, result.stderr);
      assertOutput(result.output, 'result', { id: 'response-id' });
    });
  }
});

test('deregisters a database with or without optional settings', async () => {
  for (const body of [undefined, '{"softRemove":true,"reason":"café"}']) {
    await withServer((request, response) => {
      assert.equal(request.method, 'DELETE');
      assert.equal(request.url, '/databases/db-id');
      assert.equal(request.headers['content-type'], body ? 'application/json' : undefined);
      if (body) assert.equal(Number(request.headers['content-length']), Buffer.byteLength(body));
      const chunks = [];
      request.on('data', (chunk) => chunks.push(chunk));
      request.on('end', () => {
        assert.equal(Buffer.concat(chunks).toString(), body || '');
        response.end('{"workId":"task-id"}');
      });
    }, async (baseUrl) => {
      const result = await runAction({
        base_url: baseUrl, operation: 'deregister', database_id: 'db-id', ...(body ? { body } : {}),
      });
      assert.equal(result.code, undefined, result.stderr);
      assertOutput(result.output, 'result', { workId: 'task-id' });
      assert.match(result.stdout, /::notice::The NDB request succeeded; the returned task may still be running/);
    });
  }
});

test('calls all database server endpoints with their methods, inputs, and outputs', async () => {
  const cases = [
    { operation: 'dbservers_list', method: 'GET', path: '/api/dbservers?value_type=fqdn&value=server+1&load_dbserver_cluster=true&detailed=false&time_zone=UTC&load_databases=true&load_clones=false&load_metrics=true', inputs: { value_type: 'fqdn', value: 'server 1', load_dbserver_cluster: 'true', detailed: 'false', time_zone: 'UTC', load_databases: 'true', load_clones: 'false', load_metrics: 'true' }, response: [{ id: 'server' }] },
    { operation: 'dbservers_validate_name', method: 'GET', path: '/api/dbservers/validate-name?name=server+%26+one', inputs: { dbserver_name: 'server & one' }, response: { name: 'server & one', exists: false } },
    { operation: 'dbservers_provision', method: 'POST', path: '/api/dbservers/provision', inputs: { body: '{"name":"new"}' }, response: { workId: 'task' } },
    { operation: 'dbservers_register', method: 'POST', path: '/api/dbservers/register', inputs: {}, response: { workId: 'task' } },
    { operation: 'dbservers_register', method: 'POST', path: '/api/dbservers/register', inputs: { body: '{"name":"existing"}' }, response: { workId: 'task' } },
    { operation: 'dbservers_register', method: 'POST', path: '/api/dbservers/register', inputs: { body: 'null' }, response: { workId: 'task' } },
    { operation: 'dbservers_get', method: 'GET', path: '/api/dbservers/name%2Fwith%20space?value_type=name&load_dbserver_cluster=true&detailed=true&time_zone=UTC&load_databases=true&load_clones=true&load_metrics=false&curator=true', inputs: { dbserver_id: 'name/with space', value_type: 'name', load_dbserver_cluster: 'true', detailed: 'true', time_zone: 'UTC', load_databases: 'true', load_clones: 'true', load_metrics: 'false', curator: 'true' }, response: { id: 'server' } },
    { operation: 'dbservers_update', method: 'PUT', path: '/api/dbservers/server?set_lcm_config=true&unset_lcm_config=false', inputs: { dbserver_id: 'server', body: '{"description":"updated"}', set_lcm_config: 'true', unset_lcm_config: 'false' }, response: { id: 'server' } },
    { operation: 'dbservers_deregister', method: 'DELETE', path: '/api/dbservers/server', inputs: { dbserver_id: 'server', body: '{"force":true}' }, response: { workId: 'task' } },
    { operation: 'dbservers_patch', method: 'POST', path: '/api/dbservers/server/patch', inputs: { dbserver_id: 'server' }, response: { workId: 'task' } },
    { operation: 'dbservers_patch', method: 'POST', path: '/api/dbservers/server/patch', inputs: { dbserver_id: 'server', body: '{"version":"1"}' }, response: { workId: 'task' } },
  ];
  for (const item of cases) {
    await withServer((request, response) => {
      assert.equal(request.method, item.method);
      const actual = new URL(request.url, 'http://localhost');
      const expected = new URL(item.path, 'http://localhost');
      assert.equal(actual.pathname, expected.pathname);
      assert.deepEqual(Object.fromEntries(actual.searchParams), Object.fromEntries(expected.searchParams));
      assert.equal(request.headers['content-type'], item.inputs.body ? 'application/json' : undefined);
      const chunks = [];
      request.on('data', (chunk) => chunks.push(chunk));
      request.on('end', () => {
        assert.equal(Buffer.concat(chunks).toString(), item.inputs.body || '');
        response.end(JSON.stringify(item.response));
      });
    }, async (baseUrl) => {
      const result = await runAction({ base_url: `${baseUrl}/api`, namespace: 'dbserver', operation: item.operation.replace('dbservers_', ''), ...item.inputs });
      assert.equal(result.code, undefined, result.stderr);
      assertOutput(result.output, 'result', item.response);
      if (['dbservers_provision', 'dbservers_register', 'dbservers_deregister', 'dbservers_patch'].includes(item.operation)) {
        assert.match(result.stdout, /returned task may still be running/);
      }
    });
  }
});

test('rejects invalid database server inputs and response shapes', async () => {
  for (const [inputs, message] of [
    [{ operation: 'dbservers_validate_name' }, 'dbserver_name input is required'],
    [{ operation: 'dbservers_get', dbserver_id: '..' }, 'valid dbserver_id'],
    [{ operation: 'dbservers_get', dbserver_id: 'server', value_type: 'invalid' }, 'value_type input is not valid'],
    [{ operation: 'dbservers_list', curator: 'true' }, 'curator input is not supported'],
    [{ operation: 'dbservers_list', load_metrics: 'yes' }, 'load_metrics input must be true or false'],
    [{ operation: 'dbservers_list', database_id: 'id' }, 'database_id input is not supported'],
    [{ operation: 'list', dbserver_id: 'id' }, 'dbserver_id input is not supported'],
    [{ operation: 'list', dbserver_name: 'name' }, 'dbserver_name input is not supported'],
    [{ operation: 'dbservers_deregister', dbserver_id: 'server' }, 'JSON object body is required'],
    [{ operation: 'dbservers_provision' }, 'JSON object body is required'],
  ]) {
    const result = await runAction({ base_url: 'http://example.test', ...inputs });
    assert.equal(result.code, 1);
    assert.match(result.stdout, new RegExp(message));
    assert.equal(result.output, '');
  }
  await withServer((request, response) => response.end('{}'), async (baseUrl) => {
    const result = await runAction({ base_url: baseUrl, operation: 'dbservers_list' });
    assert.equal(result.code, 1);
    assert.match(result.stdout, /not an array of database servers/);
    assert.equal(result.output, '');
  });
});

test('selects and validates resource namespaces', async () => {
  for (const [inputs, message] of [
    [{ namespace: 'invalid' }, 'namespace input must be database or dbserver'],
    [{ namespace: 'database', operation: 'register' }, 'operation input must be'],
    [{ namespace: 'database', operation: 'dbservers_list' }, 'operation input is not supported'],
    [{ namespace: 'dbserver', operation: 'unknown' }, 'operation input must be'],
  ]) {
    const result = await runAction({ base_url: 'http://example.test', ...inputs });
    assert.equal(result.code, 1);
    assert.match(result.stdout, new RegExp(message));
    assert.equal(result.output, '');
  }
  await withServer((request, response) => {
    assert.equal(request.url, '/dbservers');
    response.end('[]');
  }, async (baseUrl) => {
    const result = await runAction({ base_url: baseUrl, namespace: 'dbserver' });
    assert.equal(result.code, undefined, result.stderr);
    assertOutput(result.output, 'result', []);
  });
  await withServer((request, response) => {
    assert.equal(request.url, '/databases');
    response.end('[]');
  }, async (baseUrl) => {
    const result = await runAction({ base_url: baseUrl, namespace: 'database', operation: 'list' });
    assert.equal(result.code, undefined, result.stderr);
    assertOutput(result.output, 'databases', []);
  });
});

test('rejects invalid operation inputs and non-object responses', async () => {
  for (const [inputs, message] of [
    [{ operation: 'unknown' }, 'operation input must be'],
    [{ operation: 'get' }, 'valid database_id'],
    [{ operation: 'get', database_id: '..' }, 'valid database_id'],
    [{ operation: 'provision' }, 'JSON object body is required'],
    [{ operation: 'update', database_id: 'id', body: '[]' }, 'body input must be a valid JSON object'],
    [{ operation: 'update', database_id: 'id', body: '{' }, 'body input must be a valid JSON object'],
    [{ operation: 'get', database_id: 'id', body: '{}' }, 'body input is not supported'],
    [{ operation: 'get', database_id: 'id', value_type: 'other' }, 'value_type input must be'],
    [{ operation: 'get', database_id: 'id', order_by_dbserver_cluster: 'true' }, 'not supported for this operation'],
    [{ operation: 'update', database_id: 'id', body: '{}', set_lcm_config: 'yes' }, 'set_lcm_config input must be true or false'],
  ]) {
    const result = await runAction({ base_url: 'http://example.test', ...inputs });
    assert.equal(result.code, 1);
    assert.match(result.stdout, new RegExp(message));
    assert.equal(result.output, '');
  }
  await withServer((request, response) => response.end('[]'), async (baseUrl) => {
    const result = await runAction({ base_url: baseUrl, operation: 'get', database_id: 'id' });
    assert.equal(result.code, 1);
    assert.match(result.stdout, /not an object/);
    assert.equal(result.output, '');
  });
});

test('rejects invalid inputs before connecting', async () => {
  for (const [inputs, message] of [
    [{ base_url: 'http://example.test', detailed: 'yes' }, 'detailed input must be true or false'],
    [{ base_url: 'http://example.test', username: 'user', password: 'secret' }, 'Authentication requires an HTTPS'],
    [{ base_url: 'https://example.test', username: 'user' }, 'Both username and password'],
    [{ base_url: 'https://example.test?x=1' }, 'without credentials, query, or fragment'],
    [{ base_url: 'https://example.test', username: 'user', password: 'secret', authorization: 'Bearer token' }, 'either authorization'],
  ]) {
    const result = await runAction(inputs);
    assert.equal(result.code, 1);
    assert.match(result.stdout, new RegExp(message));
    assert.equal(result.output, '');
  }
});

test('constructs Basic and custom Authorization headers without trimming credentials', async () => {
  const original = { ...process.env };
  const originalLog = console.log;
  console.log = () => {};
  try {
    process.env.INPUT_BASE_URL = 'https://ndb.example.test/era/v0.9';
    process.env.INPUT_USERNAME = 'user';
    process.env.INPUT_PASSWORD = ' password ';
    delete process.env.INPUT_AUTHORIZATION;
    const basic = await createRequestOptions();
    assert.equal(basic.url.href, 'https://ndb.example.test/era/v0.9/databases');
    assert.equal(basic.headers.Authorization, `Basic ${Buffer.from('user: password ').toString('base64')}`);

    delete process.env.INPUT_USERNAME;
    delete process.env.INPUT_PASSWORD;
    process.env.INPUT_AUTHORIZATION = 'Bearer token';
    assert.equal((await createRequestOptions()).headers.Authorization, 'Bearer token');
  } finally {
    console.log = originalLog;
    process.env = original;
  }
});

test('masks supplied credentials before input validation fails', async () => {
  const result = await runAction({
    base_url: 'invalid',
    username: 'test-user',
    password: 'test%secret',
  });
  assert.equal(result.code, 1);
  assert.match(result.stdout, /::add-mask::test-user/);
  assert.match(result.stdout, /::add-mask::test%25secret/);
  assert.match(result.stdout, /::error::Action failed with error Error: The base_url input/);
  assert.equal(result.output, '');
});

test('bundled action runs without an install step', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ndb-bundle-'));
  const dist = path.join(__dirname, '..', 'dist');
  const files = fs.readdirSync(dist);
  try {
    for (const file of files) fs.copyFileSync(path.join(dist, file), path.join(directory, file));
    await withServer((request, response) => {
      response.end(request.url.startsWith('/databases?') ? '[{"name":"private-response"}]' : '{"id":"private-response"}');
    }, async (baseUrl) => {
      const entry = path.join(directory, 'index.js');
      const result = await runAction({ base_url: baseUrl, value: 'private-query' }, entry);
      assert.equal(result.code, undefined, result.stderr);
      assertOutput(result.output, 'databases', [{ name: 'private-response' }]);
      assert.match(result.stdout, /Running NDB database list operation/);
      assert.doesNotMatch(result.stdout, /private-response|private-query/);

      for (const inputs of [
        { operation: 'get', database_id: 'id' },
        { operation: 'provision', body: '{}' },
        { operation: 'update', database_id: 'id', body: '{}' },
        { operation: 'deregister', database_id: 'id' },
      ]) {
        const operationResult = await runAction({ base_url: baseUrl, ...inputs }, entry);
        assert.equal(operationResult.code, undefined, operationResult.stderr);
        assertOutput(operationResult.output, 'result', { id: 'private-response' });
        assert.doesNotMatch(operationResult.stdout, /private-response/);
      }

      const serverResult = await runAction({ base_url: baseUrl, operation: 'dbservers_get', dbserver_id: 'id' }, entry);
      assert.equal(serverResult.code, undefined, serverResult.stderr);
      assertOutput(serverResult.output, 'result', { id: 'private-response' });

      const namespacedServerResult = await runAction({ base_url: baseUrl, namespace: 'dbserver', operation: 'get', dbserver_id: 'id' }, entry);
      assert.equal(namespacedServerResult.code, undefined, namespacedServerResult.stderr);
      assertOutput(namespacedServerResult.output, 'result', { id: 'private-response' });

      const failure = await runAction({ base_url: baseUrl, detailed: 'invalid' }, entry);
      assert.equal(failure.code, 1);
      assert.match(failure.stdout, /::error::Action failed with error Error: The detailed input/);
      assert.equal(failure.output, '');
    });
  } finally {
    for (const file of files) fs.unlinkSync(path.join(directory, file));
    fs.rmdirSync(directory);
  }
});
