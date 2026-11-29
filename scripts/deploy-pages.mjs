import { execSync } from 'node:child_process';
import { writeFileSync, rmSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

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

run('npx expo export --platform web', process.cwd(), { EXPO_BASE_URL: BASE_URL });

// .nojekyll prevents GitHub Pages from ignoring the `_expo/` directory.
writeFileSync(resolve(distDir, '.nojekyll'), '');

const distGit = resolve(distDir, '.git');
if (existsSync(distGit)) rmSync(distGit, { recursive: true, force: true });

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
console.log('\nDeployed to https://jai00271.github.io/hath-free-desk/');
