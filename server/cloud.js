// The three Google Cloud services the materials feature uses: the uploads bucket, Gemini, and the
// converter service. All calls sign in as the service the app runs as, so there is no API key.
// Tests pass a fake of this object instead (see app.test.js).
import { GoogleAuth, Impersonated } from "google-auth-library";

// impersonate: local runs only. The developer's own Google sign-in is used to act as that service
// account, so a local run can do exactly what that account may do and nothing more (infra/local.tf).
export function createCloud({ project, bucket, converterUrl, model = "gemini-3.7-flash", impersonate }) {
  const scopes = ["https://www.googleapis.com/auth/cloud-platform"];
  const auth = new GoogleAuth({ scopes });
  let actor;
  // A failed start (no Google sign-in yet) is forgotten, so signing in fixes it without a restart.
  const acting = () => (actor ||= auth.getClient().then((sourceClient) => new Impersonated({ sourceClient, targetPrincipal: impersonate, targetScopes: scopes })).catch((err) => { actor = null; throw err; }));
  const accessToken = async () => (impersonate ? (await (await acting()).getAccessToken()).token : auth.getAccessToken());
  const idToken = async (audience) => (impersonate ? (await acting()).fetchIdToken(audience) : (await auth.getIdTokenClient(audience)).idTokenProvider.fetchIdToken(audience));

  async function call(url, options = {}, token) {
    const res = await fetch(url, { ...options, headers: { ...options.headers, Authorization: `Bearer ${token || (await accessToken())}` } });
    if (!res.ok && !(options.method === "DELETE" && res.status === 404)) {
      throw new Error(`${options.method || "GET"} ${new URL(url).pathname} failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
    }
    return res;
  }
  const storage = "https://storage.googleapis.com";

  return {
    // Where Gemini reads a stored file from.
    uri: (name) => `gs://${bucket}/${name}`,

    async put(name, bytes, contentType) {
      await call(`${storage}/upload/storage/v1/b/${bucket}/o?uploadType=media&name=${encodeURIComponent(name)}`, {
        method: "POST",
        headers: { "Content-Type": contentType },
        body: bytes,
      });
    },

    async remove(name) {
      await call(`${storage}/storage/v1/b/${bucket}/o/${encodeURIComponent(name)}`, { method: "DELETE" });
    },

    // PowerPoint or Word bytes in, PDF bytes out. Only this app's service account may call the converter.
    async toPdf(bytes, ext) {
      const token = await idToken(converterUrl);
      const res = await call(`${converterUrl}/convert?ext=${ext}`, { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: bytes }, token);
      return Buffer.from(await res.arrayBuffer());
    },

    // One Gemini call that must answer in the given JSON shape. files: [{ uri, mimeType }], text is
    // the team's pasted notes, ask is the instruction that closes the request.
    // fast: no thinking first. Measured on the directions call: 24 s with it, under 10 s without, and the
    // answer passed the same checks, which are what catch a careless one.
    // fast calls also give up after 40 s, so the directions' two tries end before the browser's 90 s wait.
    async generate({ system, files = [], text, schema, ask, fast = false }) {
      const parts = files.map((f) => ({ fileData: { fileUri: f.uri, mimeType: f.mimeType } }));
      if (text) parts.push({ text: `Notes pasted by the team:\n\n${text}` });
      parts.push({ text: ask });
      const res = await call(`https://aiplatform.googleapis.com/v1/projects/${project}/locations/global/publishers/google/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        ...(fast ? { signal: AbortSignal.timeout(40000) } : {}),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts }],
          generationConfig: { responseMimeType: "application/json", responseSchema: schema, temperature: 0.2, maxOutputTokens: 16000, ...(fast ? { thinkingConfig: { thinkingBudget: 0 } } : {}) },
        }),
      });
      const candidate = ((await res.json()).candidates || [])[0] || {};
      const answer = ((candidate.content && candidate.content.parts) || []).map((p) => p.text || "").join("");
      if (candidate.finishReason !== "STOP" || !answer) throw new Error(`Gemini stopped with ${candidate.finishReason || "no answer"}`);
      return JSON.parse(answer);
    },
  };
}
