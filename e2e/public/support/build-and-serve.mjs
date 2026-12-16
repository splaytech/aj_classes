// Builds the public site with fixed, local-only settings and serves it on the production mirror.
// Every value is set here so a developer's .env files can't change what the suite sees, and so
// nothing can reach the hosted Supabase project (the mirror refuses a build that names it).

import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const port = process.argv[2];

const env = {
  ...process.env,
  // Inside a container "localhost" can mean ::1 to one half of the pre-render and 127.0.0.1 to
  // the other, which fails the build.
  NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --dns-result-order=ipv4first`.trim(),
  VITE_APP_ENV: 'production',
  VITE_SITE_URL: 'https://ajclasses.com.au',
  // Placeholders that switch on the same public features production has (portal link, enquiry
  // form, newsletter, lead capture). The suite mocks every one of these services.
  VITE_SUPABASE_URL: 'http://127.0.0.1:55321',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'local-placeholder',
  VITE_TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
  VITE_FORM_ACCESS_KEY: 'local-placeholder',
  VITE_KIT_FORM_ID: '0000000',
  VITE_LEAD_CAPTURE: 'on',
};

execFileSync('pnpm', ['build'], { cwd: ROOT, env, stdio: ['ignore', 'ignore', 'inherit'] });

const mirror = spawn('pnpm', ['--filter', 'web', 'mirror', '--port', port], {
  cwd: ROOT,
  env,
  stdio: 'inherit',
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => mirror.kill(signal));
mirror.on('exit', (code) => process.exit(code ?? 1));
