import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { defineConfig, type UserConfig } from 'tsdown';

const config: UserConfig = defineConfig({
  entry: 'src/index.ts',
  dts: true,
  deps: {
    // Temporary: postcss-html is a development dependency so that it is bundled. As a regular
    // dependency it installs htmlparser2 9 and domutils 3, whose advisories fail `pnpm audit` in
    // every project that uses this preset, and the override in pnpm-workspace.yaml is not published.
    // Move it back to `dependencies` when that override can be removed.
    //
    // The build fails if any other package is bundled. Do not add domutils: leaving it out is what
    // keeps the vulnerable code out of dist.
    onlyBundle: ['entities', 'htmlparser2', 'js-tokens', 'postcss-html', 'postcss-safe-parser'],
  },
  plugins: [
    {
      // The licenses of the bundled packages require their notices to ship with the code.
      name: 'third-party-notices',
      async generateBundle(_options, bundle) {
        // Package directory to package name.
        const packages = new Map<string, string>();
        for (const output of Object.values(bundle)) {
          if (output.type !== 'chunk') continue;
          for (const id of output.moduleIds) {
            const match = /^.*[\\/]node_modules[\\/]((?:@[^\\/]+[\\/])?[^\\/]+)/u.exec(id);
            if (match?.[1] !== undefined) packages.set(match[0], match[1]);
          }
        }
        if (packages.size === 0) return;

        const notices = await Promise.all(
          Array.from(packages, async ([directory, name]) => {
            const license = await readFile(path.join(directory, 'LICENSE'), 'utf8');
            return `## ${name}\n\n${license.trim()}\n`;
          }),
        );
        this.emitFile({
          type: 'asset',
          fileName: 'THIRD-PARTY-NOTICES.md',
          source: `# Licenses of bundled packages\n\n${notices.toSorted().join('\n')}`,
        });
      },
    },
  ],
});

export default config;
