import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const config = readFileSync('vite.config.ts', 'utf8');
const transport = readFileSync('services/geminiService.ts', 'utf8');
const html = readFileSync('index.html', 'utf8');

assert.doesNotMatch(config, /define\s*:\s*\{[^}]*process\.env\.(?:API_KEY|GEMINI_API_KEY)/s,
  'Vite config must never inject a Google API key into the browser.');
assert.doesNotMatch(transport, /@google\/genai|new GoogleGenAI|process\.env\.(?:API_KEY|GEMINI_API_KEY)/,
  'Client transport must not import the model SDK or read server credentials.');
assert.doesNotMatch(html, /["']@google\/genai["']\s*:/,
  'Browser import maps must not contain the Google model SDK.');

const secret = process.env.GEMINI_API_KEY;
if (secret && existsSync('dist') && secret.length > 8) {
  function walk(folder) {
    for (const file of readdirSync(folder)) {
      const p = join(folder, file);
      if (statSync(p).isDirectory()) walk(p);
      else if (statSync(p).isFile() && /\.(?:js|css|html|json|map)$/.test(file)) {
        assert.equal(readFileSync(p, 'utf8').includes(secret), false,
          'A server key appears in a browser asset. Refusing release.');
      }
    }
  }
  walk('dist');
}
console.log('Client secret boundary: static checks passed.');
