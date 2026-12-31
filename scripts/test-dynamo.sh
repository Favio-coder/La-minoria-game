#!/usr/bin/env bash
# Ejecuta las pruebas de integración contra DynamoDB Local en un contenedor temporal.
set -euo pipefail
id=$(docker run -d --rm -p 127.0.0.1::8000 amazon/dynamodb-local:latest)
trap 'docker stop "$id" >/dev/null' EXIT
port=$(docker port "$id" 8000/tcp | head -1 | sed 's/.*://')
until curl -s -o /dev/null "http://127.0.0.1:$port"; do sleep 0.5; done
DYNAMO_ENDPOINT="http://127.0.0.1:$port" npx vitest run tests/integration/dynamo.test.js
