#!/bin/sh
set -eu

: "${DATABASE_URL:?Set DATABASE_URL to the isolated PostgreSQL instance}"
: "${JWT_SECRET:?Set JWT_SECRET for the test API}"
: "${ADMIN_EMAIL:?Set ADMIN_EMAIL for the test administrator}"
: "${ADMIN_PASSWORD:?Set ADMIN_PASSWORD for the test administrator}"
export PORT="${PORT:-3107}"
export TEST_BASE_URL="http://127.0.0.1:$PORT"

npm run db:migrate
npm run db:seed:admin
app_log=$(mktemp)
node dist/main.js > "$app_log" 2>&1 &
app_pid=$!
trap 'kill "$app_pid" 2>/dev/null || true; rm -f "$app_log"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

attempt=0
until curl -fsS "$TEST_BASE_URL/docs/openapi.json" >/dev/null 2>&1; do
  attempt=$((attempt + 1))
  if ! kill -0 "$app_pid" 2>/dev/null || [ "$attempt" -ge 30 ]; then
    cat "$app_log" >&2
    exit 1
  fi
  sleep 1
done

if ! npm run test:e2e; then
  cat "$app_log" >&2
  exit 1
fi

# Prevent checked-in API docs from drifting from the running application.
node --input-type=module <<'NODE'
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const response = await fetch(process.env.TEST_BASE_URL + '/docs/openapi.json');
assert.equal(response.status, 200);
const expected = JSON.parse(await readFile('docs/openapi.json', 'utf8'));
assert.deepEqual(await response.json(), expected, 'Regenerate docs/openapi.json from the running API');
NODE
