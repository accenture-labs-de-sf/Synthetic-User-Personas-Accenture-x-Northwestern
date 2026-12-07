const BACKEND_AZURE_KEY = process.env.AZURE_OPENAI_API_KEY || "";
const DEMO_AZURE_KEY = process.env.DEMO_AZURE_OPENAI_API_KEY || BACKEND_AZURE_KEY;

const DEFAULT_CONNECTION = {
  provider: "azure-anthropic",
  endpoint: "https://clc3650-2032-resource.services.ai.azure.com/",
  model: "claude-opus-5-5-fast",
  apiVersion: "2024-05-01-preview",
};

const DEMO_CONNECTION = {
  provider: "azure-openai",
  endpoint: process.env.AZURE_OPENAI_ENDPOINT || "https://way5959-openai.openai.azure.com",
  deployment: process.env.AZURE_OPENAI_DEPLOYMENT || "gpt-4o",
  apiVersion: process.env.AZURE_OPENAI_API_VERSION || "2024-12-01-preview",
};

module.exports = { BACKEND_AZURE_KEY, DEMO_AZURE_KEY, DEFAULT_CONNECTION, DEMO_CONNECTION };
