/**
 * Supabase connection smoke test
 *
 * Checks that env vars are set and the Supabase API responds.
 * Run: npm run test:supabase
 *   or: npx tsx tests/supabase-connection.test.ts
 */

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../.env') });

const TABLES = ['sites', 'pieces', 'profiles', 'stocks', 'demandes', 'transfert_logs'] as const;

type CheckResult = {
  name: string;
  ok: boolean;
  detail: string;
};

function pass(name: string, detail: string): CheckResult {
  return { name, ok: true, detail };
}

function fail(name: string, detail: string): CheckResult {
  return { name, ok: false, detail };
}

function maskKey(key: string): string {
  if (key.length <= 12) return '***';
  return `${key.slice(0, 6)}…${key.slice(-4)}`;
}

async function main(): Promise<void> {
  console.log('\n🔌 Supabase connection test\n');

  const results: CheckResult[] = [];

  const url = process.env.VITE_SUPABASE_URL?.trim() ?? '';
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

  // 1) Env vars present and look valid
  if (!url) {
    results.push(fail('Env: VITE_SUPABASE_URL', 'Missing or empty'));
  } else if (!url.startsWith('https://')) {
    results.push(fail('Env: VITE_SUPABASE_URL', `Invalid URL (must start with https://): ${url}`));
  } else {
    results.push(pass('Env: VITE_SUPABASE_URL', url));
  }

  if (!anonKey) {
    results.push(fail('Env: VITE_SUPABASE_ANON_KEY', 'Missing or empty'));
  } else {
    results.push(pass('Env: VITE_SUPABASE_ANON_KEY', maskKey(anonKey)));
  }

  const envOk = results.every((r) => r.ok);
  if (!envOk) {
    printResults(results);
    console.error('❌ Cannot create client — fix your .env first.\n');
    process.exit(1);
  }

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 2) REST API reachable (auth health is a lightweight authenticated call)
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      results.push(fail('API reachability (auth.getSession)', error.message));
    } else {
      results.push(
        pass(
          'API reachability (auth.getSession)',
          data.session ? 'Session present' : 'No session (expected for anon key) — API OK'
        )
      );
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    results.push(fail('API reachability (auth.getSession)', message));
  }

  // 3) Query each app table (proves schema + RLS allow read for anon)
  for (const table of TABLES) {
    try {
      const { error, count } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });

      if (error) {
        // Table missing vs permission denied — both mean "not fully connected" for the app
        results.push(fail(`Table: ${table}`, `${error.code ?? 'error'}: ${error.message}`));
      } else {
        results.push(pass(`Table: ${table}`, `readable (count=${count ?? 0})`));
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      results.push(fail(`Table: ${table}`, message));
    }
  }

  printResults(results);

  const allOk = results.every((r) => r.ok);
  if (allOk) {
    console.log('✅ Supabase is connected and app tables are readable.\n');
    process.exit(0);
  }

  console.error('❌ Supabase connection test failed. See details above.\n');
  console.error('Tips:');
  console.error('  • Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env');
  console.error('  • Run supabase-schema.sql in the Supabase SQL Editor');
  console.error('  • Review RLS policies if tables exist but reads fail\n');
  process.exit(1);
}

function printResults(results: CheckResult[]): void {
  console.log('Results:');
  for (const r of results) {
    const icon = r.ok ? '✓' : '✗';
    console.log(`  ${icon} ${r.name}`);
    console.log(`      ${r.detail}`);
  }
  console.log('');
}

main().catch((err) => {
  console.error('Unexpected error:', err);
  process.exit(1);
});
