import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const REQUIRED_KEYS = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'];
const TABLE_CHECKS = [
  { table: 'tasks', column: 'id' },
  { table: 'team_members', column: 'id' },
  { table: 'labels', column: 'id' },
  { table: 'task_assignees', column: 'task_id' },
  { table: 'task_labels', column: 'task_id' },
];

const AUTH_ORIGIN = 'http://localhost:3000';

function writeStorageState(storageStatePath, storageKey, session) {
  const storageState = {
    cookies: [],
    origins: [
      {
        origin: AUTH_ORIGIN,
        localStorage: [
          {
            name: storageKey,
            value: JSON.stringify(session),
          },
          {
            name: `${storageKey}-user`,
            value: JSON.stringify({ user: session.user }),
          },
        ],
      },
    ],
  };

  fs.writeFileSync(storageStatePath, JSON.stringify(storageState, null, 2));
}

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

function resolveEnv() {
  const envFilePath = path.join(process.cwd(), '.env.local');
  const fileEnv = parseEnvFile(envFilePath);
  return Object.fromEntries(
    REQUIRED_KEYS.map((key) => [key, process.env[key] ?? fileEnv[key] ?? '']),
  );
}

function isTransientAuthError(message) {
  if (typeof message !== 'string') {
    return false;
  }

  return /rate limit|too many requests|temporar|timeout/i.test(message);
}

async function signInAnonymouslyWithRetry(supabase, maxAttempts = 4) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const { data: authData, error: signInError } = await supabase.auth.signInAnonymously();
    if (!signInError) {
      const session = authData?.session ?? null;
      if (!session) {
        throw new Error('Anonymous sign-in did not return a session.');
      }

      return session;
    }

    if (!isTransientAuthError(signInError.message) || attempt === maxAttempts) {
      throw new Error(signInError.message);
    }

    await new Promise((resolve) => {
      setTimeout(resolve, 500 * attempt);
    });
  }

  throw new Error('Anonymous sign-in failed after retries.');
}

async function main() {
  const env = resolveEnv();
  const missing = REQUIRED_KEYS.filter((key) => !env[key]);
  if (missing.length > 0) {
    console.error('\nSupabase precheck skipped because env vars are missing.');
    console.error(`Missing: ${missing.join(', ')}\n`);
    process.exit(1);
  }

  const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  const storageKey = `sb-${new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname.split('.')[0]}-auth-token`;
  const authDir = path.join(process.cwd(), 'e2e/.auth');
  fs.mkdirSync(authDir, { recursive: true });
  const storageStatePath = path.join(authDir, 'guest.json');
  let session = null;
  try {
    session = await signInAnonymouslyWithRetry(supabase);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown sign-in error.';
    console.error('\nSupabase anonymous auth precheck failed.');
    console.error(message);
    console.error('Enable Anonymous Sign-Ins in Supabase Authentication -> Providers.\n');
    process.exit(1);
  }

  for (const check of TABLE_CHECKS) {
    const { error } = await supabase.from(check.table).select(check.column).limit(1);
    if (!error) {
      continue;
    }

    if (error.message.includes('Could not find the table')) {
      console.error('\nSupabase schema precheck failed.');
      console.error(`Missing table in schema cache: ${check.table}`);
      console.error(
        'Run /Users/vatsaldp/Documents/nextplay/web/docs/schema.sql in the Supabase SQL editor, then rerun E2E.\n',
      );
      process.exit(1);
    }

    console.error('\nSupabase table precheck failed.');
    console.error(`${check.table}: ${error.message}\n`);
    process.exit(1);
  }

  writeStorageState(storageStatePath, storageKey, session);

  console.log('Supabase auth/schema precheck passed.');
}

await main();
