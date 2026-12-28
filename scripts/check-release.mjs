// Prints `version=<version>` when a push to main raised the version of the published packages, and
// nothing when it did not. The `check-release` job of publish.yml writes the result to its outputs.
// A raise that cannot be released exits with 1, so nothing is published.
//
// BASE and HEAD are commit SHAs: the previous and the current tip of the push.
import { execFileSync } from 'node:child_process';

const { BASE, HEAD } = process.env;
if (!BASE || !HEAD) {
  console.error('check-release.mjs: BASE and HEAD are required.');
  process.exit(2);
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

const publishedVersions = (commit) =>
  new Map(
    git('ls-tree', '-r', '--name-only', commit, 'packages/')
      .split('\n')
      .filter((path) => /^packages\/[^/]+\/package\.json$/.test(path))
      .map((path) => JSON.parse(git('show', `${commit}:${path}`)))
      .filter((manifest) => manifest.private !== true)
      .map((manifest) => [manifest.name, manifest.version]),
  );

const fail = (message) => {
  console.error(`::error::${message}`);
  process.exit(1);
};

const previous = publishedVersions(BASE);
const current = publishedVersions(HEAD);
const changed = [...current].filter(
  ([name, version]) => previous.has(name) && previous.get(name) !== version,
);

// The comparison below orders only plain versions, and `pnpm publish` would make a prerelease the
// `latest` version on npm.
const unsupported = changed.find(([, version]) => !/^\d+\.\d+\.\d+$/.test(version));
if (unsupported) {
  fail(`${unsupported.join(' is at ')}. Only <major>.<minor>.<patch> versions are released.`);
}

// Reverting a release lowers the version, which releases nothing. The versions differ, so they are
// equal here only when the previous one was a prerelease of the current one, which is a raise.
const isRaised = changed.some(([name, version]) => {
  const [previousVersion] = previous.get(name).split('-');
  return version.localeCompare(previousVersion, 'en', { numeric: true }) >= 0;
});
if (!isRaised) {
  process.exit(0);
}

const versions = new Set(current.values());
if (versions.size > 1) {
  const list = [...current].map((entry) => entry.join(' is at ')).join('; ');
  fail(`The published packages must have the same version: ${list}.`);
}

const [version] = versions;
if (version === '0.0.0') {
  fail('The packages are at 0.0.0, which is never released.');
}

// Running a release again finds its own tag. A tag on another commit is another release.
const tagged = git(
  'for-each-ref',
  '--format=%(objectname) %(*objectname)',
  `refs/tags/v${version}`,
);
if (tagged && !tagged.split(' ').includes(HEAD)) {
  fail(`The tag v${version} already exists on another commit.`);
}

console.log(`version=${version}`);
