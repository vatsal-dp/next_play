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

function isSessionFresh(session) {
  if (!session || typeof session !== 'object') {
    return false;
  }

  if (!session.access_token || !session.refresh_token) {
    return false;
  }

  if (!session.expires_at) {
    return true;
  }

  return Number(session.expires_at) * 1000 > Date.now() + 60_000;
}

function loadSessionFromStorageState(storageStatePath, storageKey) {
  if (!fs.existsSync(storageStatePath)) {
    return null;
  }

  try {
    const raw = fs.readFileSync(storageStatePath, 'utf8');
    const parsed = JSON.parse(raw);
    const originEntry = (parsed.origins ?? []).find((entry) => entry.origin === AUTH_ORIGIN);
    if (!originEntry) {
      return null;
    }

    const authEntry = (originEntry.localStorage ?? []).find((entry) => entry.name === storageKey);
    if (!authEntry || typeof authEntry.value !== 'string') {
      return null;
    }

    const session = JSON.parse(authEntry.value);
    return session && typeof session === 'object' ? session : null;
  } catch {
    return null;
  }
}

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

  let session = loadSessionFromStorageState(storageStatePath, storageKey);

  if (isSessionFresh(session)) {
    const { error: setSessionError } = await supabase.auth.setSession({
      access_token: session.access_token,
      refresh_token: session.refresh_token,
    });
    if (setSessionError) {
      session = null;
    } else {
      const { data } = await supabase.auth.getSession();
      session = data.session ?? session;
    }
  } else {
    session = null;
  }

  if (!session) {
    const { data: authData, error: signInError } = await supabase.auth.signInAnonymously();
    if (signInError) {
      console.error('\nSupabase anonymous auth precheck failed.');
      console.error(signInError.message);
      console.error('Enable Anonymous Sign-Ins in Supabase Authentication -> Providers.\n');
      process.exit(1);
    }

    session = authData?.session ?? null;
    if (!session) {
      console.error('\nSupabase anonymous auth precheck failed.');
      console.error('Anonymous sign-in did not return a session.\n');
      process.exit(1);
    }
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
