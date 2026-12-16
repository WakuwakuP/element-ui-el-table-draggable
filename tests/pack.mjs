import { execFileSync } from 'node:child_process';
import { renameSync } from 'node:fs';

// Use the same npm CLI as the parent test script, including on Windows.
function npm(...args) {
  return execFileSync(process.execPath, [process.env.npm_execpath, ...args], { encoding: 'utf8' });
}

const fixture = 'tests/consumer';
const tarball = npm('pack', '--silent', '--pack-destination', fixture).trim();
renameSync(`${fixture}/${tarball}`, `${fixture}/package.tgz`);

// Install the real package with the dependencies already pinned by npm ci.
npm('install', '--prefix', fixture, '--offline', '--ignore-scripts', '--no-save',
  '--no-package-lock', '--no-audit', '--no-fund', `./${fixture}/package.tgz`,
  './node_modules/vue', './node_modules/sortablejs');
