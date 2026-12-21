#!/usr/bin/env bash
# Runs the migrations and the access checks against a throwaway Postgres database.
# Usage: PGHOST=... PGPORT=... PGUSER=postgres supabase/tests/run.sh
set -euo pipefail
cd "$(dirname "$0")/.."
db=gtg_test_$$
createdb "$db"
trap 'dropdb "$db"' EXIT
psql -q -v ON_ERROR_STOP=1 -d "$db" -f tests/supabase_stub.sql
for f in migrations/*.sql; do psql -q -v ON_ERROR_STOP=1 -d "$db" -f "$f"; done
psql -qtA -v ON_ERROR_STOP=1 -d "$db" -f tests/rls_test.sql 2>&1 | grep -v "^$"
