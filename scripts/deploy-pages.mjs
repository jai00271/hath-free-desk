import { execSync } from 'node:child_process';
import { writeFileSync, rmSync, cpSync } from 'node:fs';
import { resolve } from 'node:path';

// A deploy force-pushes the live site, so a mistyped or unknown flag must not start one.
const unknownArgs = process.argv.slice(2).filter((arg) => arg !== '--build-only');
if (unknownArgs.length > 0) {
  console.error(`Unknown argument: ${unknownArgs.join(' ')}. Only --build-only is accepted.`);
  process.exit(1);
}

const BASE_URL = '/hath-free-desk';
const distDir = resolve('dist');

function run(cmd, cwd = process.cwd(), extraEnv = {}) {
  execSync(cmd, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', ...extraEnv },
  });
}

function readGitConfig(key, fallback) {
  try {
    return execSync(`git config --get ${key}`, { encoding: 'utf8' }).trim() || fallback;
  } catch {
    return fallback;
  }
}

function readLocalGitConfigAll(key) {
  try {
    return execSync(`git config --local --get-all ${key}`, { encoding: 'utf8' })
      .replace(/\r/g, '')
      .split('\n')
      .slice(0, -1);
  } catch {
    return [];
  }
}

const repoUrl = readGitConfig('remote.origin.url', 'https://github.com/jai00271/hath-free-desk.git');
const gitName = readGitConfig('user.name', 'Hath-Free Desk Deploy');
const gitEmail = readGitConfig('user.email', 'deploy@hath-free-desk.local');
const localCredHelpers = readLocalGitConfigAll('credential.helper');

// Site root: the static landing page. /app/: the Expo web app.
rmSync(distDir, { recursive: true, force: true });
run('npx expo export --platform web --output-dir dist/app', process.cwd(), {
  EXPO_BASE_URL: `${BASE_URL}/app`,
});
cpSync(resolve('web/landing'), distDir, { recursive: true });
for (const logo of ['logo-alpha.png', 'logo-mark-alpha.png', 'logo-mark.png']) {
  cpSync(resolve('assets/brand', logo), resolve(distDir, logo));
}

// .nojekyll prevents GitHub Pages from ignoring the `_expo/` directory.
writeFileSync(resolve(distDir, '.nojekyll'), '');

// `--build-only` leaves the site in dist/ for a local check, without pushing.
if (process.argv.includes('--build-only')) process.exit(0);

const distGit = resolve(distDir, '.git');

// Push with the caller's own git credential config (osxkeychain, `gh auth setup-git`, etc.).
try {
  run('git init -b gh-pages', distDir);
  run(`git config user.name "${gitName}"`, distDir);
  run(`git config user.email "${gitEmail}"`, distDir);
  for (const helper of localCredHelpers) {
    run(`git config --add credential.helper "${helper}"`, distDir);
  }
  run('git add -A', distDir);
  run('git commit -m "chore: deploy Hath-Free Desk web preview to GitHub Pages"', distDir);
  run(`git push --force ${repoUrl} gh-pages:gh-pages`, distDir);
} finally {
  rmSync(distGit, { recursive: true, force: true });
}
console.log('\nDeployed landing page: https://jai00271.github.io/hath-free-desk/');
console.log('Deployed app:          https://jai00271.github.io/hath-free-desk/app/');
