// Starts the hosted server. Settings come from the environment (locally: .env.local, see the README).
import path from "node:path";
import pg from "pg";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { createApp, SCHEMA } from "./app.js";
import { createCloud } from "./cloud.js";

const { IAP_AUDIENCE, DEV_USER_EMAIL, UNSPLASH_ACCESS_KEY, GCP_PROJECT, UPLOADS_BUCKET, CONVERTER_URL, GEMINI_MODEL, IMPERSONATE_SERVICE_ACCOUNT, REQUIRE_AI, PGHOST, PORT = 8080 } = process.env;

// On Google Cloud, IAP (the Google sign-in gate) signs every request with who is signed in. We check that
// signature here too, so a request that somehow skipped the gate is refused rather than trusted.
function iapIdentify(audience) {
  const keys = createRemoteJWKSet(new URL("https://www.gstatic.com/iap/verify/public_key-jwk"));
  return async (req) => {
    const token = req.get("x-goog-iap-jwt-assertion");
    if (!token) return null;
    const { payload } = await jwtVerify(token, keys, { issuer: "https://cloud.google.com/iap", audience });
    return payload.email || null;
  };
}

if (!IAP_AUDIENCE && !DEV_USER_EMAIL) {
  console.error("Set IAP_AUDIENCE (hosted) or DEV_USER_EMAIL (local only: everyone is signed in as that email).");
  process.exit(1);
}
const stop = (message) => {
  console.error(message);
  process.exit(1);
};
// A local run must not reach what the hosted app stores: its own database, and Google only as the
// local-runs account, which has no access to the hosted bucket, database or secrets (infra/local.tf).
if (!IAP_AUDIENCE) {
  if (PGHOST && !["localhost", "127.0.0.1", "::1"].includes(PGHOST)) stop(`A local run saves to a local Postgres only. PGHOST is ${PGHOST}.`);
  if (GCP_PROJECT && !/-local@/.test(IMPERSONATE_SERVICE_ACCOUNT || "")) stop("A local run calls Google only as the local-runs service account. Set IMPERSONATE_SERVICE_ACCOUNT to it (terraform output local_service_account).");
}
const identify = IAP_AUDIENCE ? iapIdentify(IAP_AUDIENCE) : async () => DEV_USER_EMAIL;

// Uploads and filling the brief from materials need all three; without them those routes answer 503.
const cloud = GCP_PROJECT && UPLOADS_BUCKET && CONVERTER_URL ? createCloud({ project: GCP_PROJECT, bucket: UPLOADS_BUCKET, converterUrl: CONVERTER_URL, model: GEMINI_MODEL || undefined, impersonate: IAP_AUDIENCE ? undefined : IMPERSONATE_SERVICE_ACCOUNT }) : null;
// npm run local sets REQUIRE_AI: it exists to run the real AI, so it never starts without it.
if (REQUIRE_AI && !cloud) stop("The AI isn't set up: GCP_PROJECT, UPLOADS_BUCKET and CONVERTER_URL must all be in .env.local (see .env.example).");

// Reads PGHOST, PGPORT, PGUSER, PGPASSWORD and PGDATABASE. At most 3 instances x 5 stays under the
// roughly 25 connections the database tier allows.
const pool = new pg.Pool({ max: 5 });
await pool.query(SCHEMA);

createApp({ pool, identify, unsplashKey: UNSPLASH_ACCESS_KEY, staticDir: path.resolve("dist"), cloud }).listen(PORT, () => {
  console.log(`KAI server on port ${PORT}, ${IAP_AUDIENCE ? "Google sign-in required" : `signed in as ${DEV_USER_EMAIL}`}, AI ${cloud ? "on" : "off"}`);
});
