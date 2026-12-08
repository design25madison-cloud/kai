// A local run must refuse to start pointed at anything the hosted app stores (index.js). Each case
// stops before the database is reached, so this needs no Postgres.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

const start = (env) => spawnSync(process.execPath, ["server/index.js"], { env: { PATH: process.env.PATH, DEV_USER_EMAIL: "a@test", ...env }, encoding: "utf8", timeout: 10000 });
const google = { GCP_PROJECT: "p", UPLOADS_BUCKET: "b", CONVERTER_URL: "https://c.test" };

test("a local run refuses a database that isn't on this machine", () => {
  const run = start({ PGHOST: "10.0.0.5" });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /local Postgres only/);
});

test("a local run refuses to call Google as anything but the local-runs account", () => {
  for (const account of [undefined, "kai-dev-app@p.iam.gserviceaccount.com"]) {
    const run = start({ ...google, ...(account ? { IMPERSONATE_SERVICE_ACCOUNT: account } : {}) });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /local-runs service account/);
  }
});

test("npm run local refuses to start without the AI settings", () => {
  const run = start({ REQUIRE_AI: "1" });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /AI isn't set up/);
});
