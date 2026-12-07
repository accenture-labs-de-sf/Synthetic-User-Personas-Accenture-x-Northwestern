const { BACKEND_AZURE_KEY, DEMO_AZURE_KEY, DEFAULT_CONNECTION, DEMO_CONNECTION } = require("./_shared");

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    res.status(405).json({ error: { message: "Method not allowed." } });
    return;
  }
  res.status(200).json({
    ...DEFAULT_CONNECTION,
    demoConnection: DEMO_CONNECTION,
    demoHasKey: !!DEMO_AZURE_KEY,
    has_key: !!BACKEND_AZURE_KEY,
  });
};
