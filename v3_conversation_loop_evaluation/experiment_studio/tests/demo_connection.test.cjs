const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');

test('demo uses server GPT-4o configuration instead of saved browser credentials', () => {
  const html = fs.readFileSync(path.join(root, 'persona-demo.html'), 'utf8');
  const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  const ctx = vm.createContext({window: {}, document: {addEventListener() {}}, localStorage: {getItem() { return JSON.stringify({conn:{provider:'azure-anthropic',endpoint:'https://old.example',key:'saved'}}); },setItem() {}}, console});
  vm.runInContext(scripts[0], ctx);
  vm.runInContext(scripts[1], ctx);
  vm.runInContext(scripts[2], ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'js/core.js'), 'utf8'), ctx);
  vm.runInContext('CONN.envConfig = {demoConnection:{endpoint:"https://configured.openai.azure.com",deployment:"gpt-4o",apiVersion:"2024-12-01-preview"}}; CONN.helper = {hasKey:true};', ctx);
  const actual = JSON.parse(vm.runInContext('JSON.stringify(getConn())', ctx));
  assert.equal(actual.provider, 'azure-openai');
  assert.equal(actual.endpoint, 'https://configured.openai.azure.com');
  assert.equal(actual.deployment, 'gpt-4o');
  assert.equal(actual.key, '');
  assert.equal(vm.runInContext('connReady()', ctx), true);
});

test('server key is never sent to an unconfigured Azure resource', async () => {
  const old = process.env.AZURE_OPENAI_API_KEY;
  process.env.AZURE_OPENAI_API_KEY = 'test-server-key';
  const shared = require.resolve('../api/_shared');
  const chat = require.resolve('../api/chat');
  delete require.cache[shared]; delete require.cache[chat];
  const handler = require(chat);
  const result = {};
  const res = {status(n) { result.status=n; return this; }, json(x) {result.body=x; return this;}};
  await handler({method:'POST',headers:{},body:{url:'https://unconfigured.openai.azure.com/openai/test',payload:{}}},res);
  assert.equal(result.status,403);
  if (old === undefined) delete process.env.AZURE_OPENAI_API_KEY; else process.env.AZURE_OPENAI_API_KEY = old;
  delete require.cache[shared]; delete require.cache[chat];
});
