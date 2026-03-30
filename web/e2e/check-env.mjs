import fs from 'node:fs';
import path from 'node:path';

const REQUIRED_KEYS = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'];
const PLACEHOLDER_VALUES = new Set(['', '...', 'your-value-here', 'changeme']);

function parseEnvFile(filePath) {
  const parsed = {};
  if (!fs.existsSync(filePath)) {
    return parsed;
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  const lines = raw.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const equalIndex = trimmed.indexOf('=');
    if (equalIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, equalIndex).trim();
    const value = trimmed.slice(equalIndex + 1).trim().replace(/^['"]|['"]$/g, '');
    parsed[key] = value;
  }

  return parsed;
}

const envFilePath = path.join(process.cwd(), '.env.local');
const fileEnv = parseEnvFile(envFilePath);
const resolved = Object.fromEntries(
  REQUIRED_KEYS.map((key) => [key, process.env[key] ?? fileEnv[key] ?? '']),
);

const missing = REQUIRED_KEYS.filter((key) => PLACEHOLDER_VALUES.has(resolved[key].trim().toLowerCase()));

if (missing.length > 0) {
  console.error('\nPlaywright E2E requires Supabase public env vars.');
  console.error(`Missing: ${missing.join(', ')}`);
  console.error('Set them in shell env or in web/.env.local before running E2E.\n');
  process.exit(1);
}

console.log('E2E env check passed.');
