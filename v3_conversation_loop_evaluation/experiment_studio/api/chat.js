const { BACKEND_AZURE_KEY, DEMO_AZURE_KEY, DEFAULT_CONNECTION, DEMO_CONNECTION } = require("./_shared");

function parseBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body.trim()) {
    try { return JSON.parse(req.body); } catch (e) { return null; }
  }
  return null;
}

function allowedAzureUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || ""));
    const host = u.hostname || "";
    const hostOk = host.endsWith(".openai.azure.com")
      || host.endsWith(".services.ai.azure.com")
      || host.endsWith(".models.ai.azure.com")
      || host.endsWith(".inference.ai.azure.com");
    const pathOk = u.pathname.startsWith("/openai/") || u.pathname.startsWith("/models/") || u.pathname.startsWith("/anthropic/");
    return u.protocol === "https:" && hostOk && pathOk;
  } catch (e) {
    return false;
  }
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ error: { message: "Method not allowed." } });
    return;
  }
  const body = parseBody(req);
  if (!body || typeof body.url !== "string" || !body.payload || typeof body.payload !== "object") {
    res.status(400).json({ error: { message: "Malformed request from Experiment Studio." } });
    return;
  }
  if (!allowedAzureUrl(body.url)) {
    res.status(400).json({ error: { message: "Only Azure model endpoints under /openai/... or /models/... are allowed." } });
    return;
  }

  const suppliedKey = req.headers["api-key"] || "";
  const origin = new URL(body.url).origin;
  const demoOrigin = new URL(DEMO_CONNECTION.endpoint).origin;
  const key = suppliedKey || (origin === demoOrigin ? DEMO_AZURE_KEY : BACKEND_AZURE_KEY) || "";
  if (!key) {
    res.status(503).json({ error: { message: "Azure OpenAI is not configured on the server." } });
    return;
  }
  if (!suppliedKey) {
    const permittedOrigins = [DEFAULT_CONNECTION.endpoint, DEMO_CONNECTION.endpoint].map((endpoint) => {
      try { return new URL(endpoint).origin; } catch (_) { return ""; }
    });
    if (!permittedOrigins.includes(new URL(body.url).origin)) {
      res.status(403).json({ error: { message: "The server key can only be used with configured Azure resources." } });
      return;
    }
  }
  const extraHeaders = {};
  if (body.headers && typeof body.headers === "object" && typeof body.headers["anthropic-version"] === "string") {
    extraHeaders["anthropic-version"] = body.headers["anthropic-version"];
  }
  const isAnthropic = (() => {
    try { return new URL(body.url).pathname.startsWith("/anthropic/"); } catch (e) { return false; }
  })();
  const authHeaders = isAnthropic
    ? {
      "api-key": key,
      "x-api-key": key,
      "Ocp-Apim-Subscription-Key": key,
    }
    : { "api-key": key };
  try {
    const upstream = await fetch(body.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders, ...extraHeaders },
      body: JSON.stringify(body.payload),
    });
    const text = await upstream.text();
    res.status(upstream.status).setHeader("Content-Type", upstream.headers.get("content-type") || "application/json").send(text);
  } catch (err) {
    res.status(502).json({ error: { message: `The helper could not reach Azure: ${err && err.message ? err.message : String(err)}` } });
  }
};
