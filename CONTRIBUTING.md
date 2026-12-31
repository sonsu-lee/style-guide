# Contributing

## Setup

```sh
pnpm install
```

Toolchain versions are pinned in the repository:

| Where | What | Read by |
| --- | --- | --- |
| `.node-version` | Node.js major version | fnm, mise (after `mise settings add idiomatic_version_file_enable_tools node`), `actions/setup-node`. nvm does not read it |
| `package.json` `packageManager` | Exact pnpm version | pnpm, Corepack, mise, nodeup |
| `package.json` `devEngines.runtime` | Node.js range, with `onFail: "download"` | pnpm downloads that Node.js and uses it for `pnpm run` scripts. A bare `node` in your shell still comes from your version manager unless you run `pnpm shim add node` |

Renovate, run by the [Mend Renovate app](https://github.com/apps/renovate) with the settings in [`sonsu-lee/.github`](https://github.com/sonsu-lee/.github#renovate-settings) and the ones for this repository in `renovate.json`, opens pull requests that update these pins, the dependencies in `package.json` and `pnpm-workspace.yaml`, the hooks in `.pre-commit-config.yaml`, and the actions in `.github/workflows`, and pins any action added by tag to a commit SHA. It waits three days after a release before raising routine updates, raises security fixes immediately from GitHub Dependabot alerts and OSV with the `security` label, refreshes `pnpm-lock.yaml` on Mondays, and lists pending updates and OSV advisories in the Dependency Dashboard issue. It merges updates once all checks pass, except for major versions, versions before 1.0, security fixes, actions whose tag moved to another commit, and the packages with checks in [docs/reference/oxlint-constraints.md](docs/reference/oxlint-constraints.md), which a maintainer merges.

| Command | What it does |
| --- | --- |
| `pnpm test` | Unit tests in every package. Run `pnpm build` first: `oxlint-config`'s profile tests run Oxlint with the built plugin. |
| `pnpm typecheck` | `tsc` in every package. Run `pnpm build` first: `eslint-config` reads the types of `@sonsu-lee/eslint-plugin` from its `dist/`. |
| `pnpm lint` | `oxlint-config` and `oxlint-plugin` use their own preset or rules. `eslint-config`, `eslint-plugin`, `stylelint-config`, and `scenarios` use `@sonsu-lee/oxlint-config`. Run `pnpm build` first: `oxlint-config` loads the built plugin. |
| `pnpm format` | Formats every file with oxfmt |
| `pnpm format:check` | Fails if `pnpm format` would change any file |
| `pnpm build` | Builds every package with tsdown |

## Commits and branches

`pnpm install` installs Git hooks with prek, configured in `.pre-commit-config.yaml`. Two of them check commits and branches:

| Hook | What it checks |
| --- | --- |
| `commit-msg` | The message of the commit being created |
| `pre-push` | The name of the remote branch the push creates or updates, and the message of every pushed commit that no remote-tracking branch contains yet |

prek runs `pre-push` once per push, for the first ref with new commits. It does not check a push that only gives already pushed commits a new branch name, or refs after the first in a multi-ref push.

Hooks can be skipped, so CI checks every pull request again in the `conventions` job of `.github/workflows/pull-request.yml`: the head branch name, every commit that the base branch does not have yet, the formatting of every file with `pnpm format:check`, and the title. Editing the title or the base branch re-runs the job. A squash merge uses the title as the commit subject and appends ` (#<number>)`, so the title must pass the commit message rules both on its own and with that suffix. The title limit is 72 characters minus the suffix length: 65 with the current three-digit numbers (` (#NNN)`).

The `typecheck`, `lint`, `test`, and `oxlint-compatibility` jobs of `.github/workflows/ci.yml` check every pull request, except one that changes nothing but documentation: `scripts/check-docs-only.sh` treats a change as documentation-only when every changed file is Markdown or under `docs/`, and the jobs skip that change. The `verify` job, which `main` requires, fails when any of them fails or is skipped for another reason. Formatting still runs, in the `conventions` job.

Commit messages follow [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) with the rules in `commitlint.config.js`:

- Type: `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style`, or `test`.
- Scope: optional, lowercase.
- Subject: starts in lowercase and does not end with a period.
- The header is at most 72 characters, even if it contains a URL. Body and footer lines are also at most 72 characters unless they contain a URL. A blank line comes before the body and before the footer.
- A line that starts with `#` is a comment in every check: the `commit-msg` hook, the pre-push check, and CI drop it before linting.
- Commit messages that Git writes itself, such as `Merge branch ...`, `Revert "..."`, and `fixup!`, are accepted. A pull request title is never such a message, so it gets no exemption: open a revert pull request with a `revert: ...` title rather than GitHub's `Revert "..."`.

Branch names follow [Conventional Branch 1.1.0](https://conventionalbranch.org/v1.1.0/), using only these types:

| Type      | Use for                                              |
| --------- | ---------------------------------------------------- |
| `feat`    | New features or enhancements                         |
| `bugfix`  | Bug fixes                                            |
| `hotfix`  | Urgent fixes                                         |
| `release` | Release preparation                                  |
| `chore`   | Maintenance: dependencies, docs, CI, and refactoring |

The description uses lowercase letters and digits joined by single hyphens or dots, for example `feat/issue-123-add-login-page`. `main`, `master`, and `develop` take no type. Do not use the spec's `feature` and `fix` types or AI agent types such as `claude`.

Renovate's branches start with `chore/renovate-`. Do not start other branches with it: Renovate treats every branch with that prefix as its own and may delete it or rename its pull request.

Check a message or name before committing or pushing:

| Command                                  | Checks                           |
| ---------------------------------------- | -------------------------------- |
| `pnpm exec commitlint --edit <file>`     | A commit message saved in a file |
| `sh scripts/check-branch-name.sh <name>` | A branch name                    |

## Adding a rule

Follow the decision flow in [ARCHITECTURE.md](ARCHITECTURE.md#where-a-new-rule-goes) first. Write a custom rule only when no built-in or existing plugin rule covers it.

1. `packages/oxlint-plugin/docs/rules/<rule-id>.md`: describe the code the rule reports and the code it allows.
2. `packages/oxlint-plugin/src/rules/<rule-id>.ts`: implement the rule with `createOnce`.
   - Set `meta.docs.url` to the rule's documentation page.
   - Reset per-file state in a `Program` visitor, as every rule that keeps such state does. `before()` is not guaranteed to run for every file, so it cannot hold state the rule depends on.
   - Use the `Rule` and `ESTree` types from `@oxlint/plugins`.
3. `packages/oxlint-plugin/src/rules/<rule-id>.test.ts`: turn the documented examples into `RuleTester` cases from `oxlint/plugins-dev`.
4. Register the rule in `src/index.ts` and in the package's `oxlint.config.ts`, then enable it in the profile that owns the API it checks. In `packages/oxlint-config/src/configs/`, use `base.ts` for language rules or the relevant profile, such as `react.ts`, `xstate.ts`, `panda.ts`, `cdk.ts`, `server.ts`, `tanstack-query.ts`, `tanstack-router.ts`, `react-router.ts`, `nestjs.ts`, or `vitest.ts`.
5. Add a fixture under `packages/scenarios/apps/<app>/src/<policy>/` that shows the failure the rule prevents and code it must allow. Put React Router route fixtures under `packages/scenarios/apps/react-router/app/routes/`: those rules match `**/app/routes/**`, and the scenario harness scans both `src/` and `app/`.

For a custom rule that reads types, put its examples in `packages/eslint-plugin/docs/rules/` and its implementation and `@typescript-eslint/rule-tester` tests in `packages/eslint-plugin/src/rules/`. Register it in the plugin's `src/index.ts` and add its name to `typedRuleNames` in `packages/eslint-config/src/typed-rules.ts`. Both `preset.ts` and `astro.ts` use that list.

Add the rule to its plugin package's README rules table and, for Oxlint rules, explain any non-obvious rule choice in the relevant profile section of `packages/oxlint-config/README.md`. If a finding depends on context, add an entry to [lint exceptions](docs/reference/lint-exceptions.md).

In a scenario fixture, write `// expect: <error|warning> <code>`, `{/* expect: <error|warning> <code> */}`, or `<!-- expect: <error|warning> <code> -->` on its own line. Markers apply to the next code line, skipping blank lines and comments. Stack markers on separate lines to expect multiple diagnostics on the same line. The expected Oxlint exit status is 1 only if an `error` marker's code ends in `)`; otherwise it is 0. See [markers.ts](packages/scenarios/src/markers.ts).

Rule guidelines:

- Document what the rule cannot see, for example "resolves only aliases in the same file".
- Add an autofix only when the fixed code is guaranteed to behave the same.
- Number the steps in comments when the order of logic matters. Write comments in English.

## Naming

| Target | Format | Example |
| --- | --- | --- |
| Rule ID | kebab-case; `no-` for bans, `require-` or `prefer-` for requirements | `no-double-assertion` |
| Rule export | camelCase of the rule ID | `noDoubleAssertion` |
| messageId | camelCase noun for the problem | `doubleAssertion` |
| Profile config file | `src/configs/<profile>.ts`, kebab-case | `type-aware.ts` |
| Preset option | camelCase of the profile, boolean | `typeAware: true` |

| Term | Meaning | Avoid |
| --- | --- | --- |
| `node` | The AST node being visited | `n`, `astNode` |
| `context` | Rule context | `ctx` |
| `check` | Visitor shared by several node types | `handle`, `visit` |
| `isXxx` | Boolean check or type guard | `checkXxx` |
| `xxxCount` | A count | `numXxx` |
| `current` | Node followed in a loop | `cur`, `tmp` |
| `config` | Linter config object | `cfg`, `conf` |
| `options` | First argument of `preset` | `opts` |
| `userConfig` | Second argument of `preset` | `overrides` (clashes with the Oxlint field) |

Add a term to this table before using a new one.

## Verification

| Target | How |
| --- | --- |
| Rules | `RuleTester` valid and invalid cases |
| Typed rules | Run `@typescript-eslint/rule-tester` against a TypeScript project and check the same rule through the consumer ESLint config |
| `preset` merging | Each row of the merge table in ARCHITECTURE.md has a test |
| Profiles | `src/profiles.test.ts` runs Oxlint on generated files for each option |
| Rule set | `src/rule-set.test.ts` compares the built-in rules the default preset enables with `src/rule-set.snapshot.json`. A new Oxlint version fails the test when it adds, removes, or moves a rule; run `UPDATE_RULE_SET=1 pnpm --filter @sonsu-lee/oxlint-config test` to record the reviewed set |
| Preset behavior on realistic code | `packages/scenarios`: each app lints its fixtures and compares the result with the `// expect:` markers |
| CSS lint | `packages/stylelint-config/src/index.test.ts` compares Stylelint diagnostics with fixture markers |
| Published files | Publish the packages with `pnpm publish` to a local registry, such as Verdaccio, so `workspace:` and `catalog:` versions are rewritten as on npm. In scratch projects that install Oxlint and the preset but not the plugin, run Oxlint from the CLI and through `oxlint --lsp` with npm, pnpm, Yarn (PnP and `node-modules`), Bun, and Deno, on macOS and Windows, including a project path with a space and `#`. Run it once without pnpm's bin shim (`node node_modules/oxlint/bin/oxlint`): the `NODE_PATH` the shim sets can hide a plugin that does not resolve. Also install only the plugin and register it as its README shows |
| Upstream constraints | Re-run the checks in [docs/reference/oxlint-constraints.md](docs/reference/oxlint-constraints.md) when upgrading Oxlint, and its Panda CSS section when upgrading `@pandacss/eslint-plugin` |

## Releasing

The published packages are versioned together: one version, one tag. Merging a pull request that raises their version starts a release, but nothing is published until a maintainer approves it. npm does not allow a version number to be reused, so check the release before you approve it. To release:

1. Set the same `version` in every `packages/*/package.json` that is not private, run `pnpm install`, and commit it on a branch.
2. Open a pull request with a `## Release notes` section in its description. The text from that heading to the next `##` heading becomes the GitHub Release.
3. Merge it. The `Main` workflow (`publish.yml`) runs the jobs in `ci.yml` on the squash commit, as it does for every push to `main`. It also builds the packages and then waits for approval.
4. Open the run in GitHub Actions and check the version and release notes in its summary. The `dist` artifact contains the built files that will be published. Then approve the `npm` deployment. The workflow publishes every package that is not private, with `--provenance`. It then tags the squash commit as `v<version>` and creates the GitHub Release.

The workflow publishes nothing when a check or the build fails, when the published packages have different versions, when the version is `0.0.0` or a prerelease, when the `v<version>` tag is on another commit, or when the release notes are missing.

The version published last becomes `latest` on npm, even if it is lower. Reject any release still waiting for approval before you merge a newer one, and never approve or re-run a release after a higher version is published.

If a run fails, re-run its failed jobs in GitHub Actions: packages already on npm are skipped, and the missing parts are finished. Add missing release notes to the merged pull request's description before the re-run. A re-run uses the same commit, so if the release needs a code change, merge the fix and release it under a new version.

Publishing uses npm's [trusted publishing](https://docs.npmjs.com/trusted-publishers), so no npm token is stored. Each published package lists `publish.yml` in this repository as a trusted publisher on npm. The job requests `id-token: write` because pnpm exchanges the run's OIDC identity for a short-lived credential per package, and `--provenance` signs each tarball with the same identity. The published packages set `publishConfig.access` to `public` so scoped packages do not default to restricted on a manual publish.

A package must be registered before the workflow can publish it: when it is new, when `publish.yml` is renamed, or when the repository moves. A new package must already exist on npm, so publish its first version manually. Then a maintainer with two-factor authentication enabled on npm runs the following command for each package:

```sh
npm trust github @sonsu-lee/<package> --repo sonsu-lee/style-guide --file publish.yml --env npm --allow-publish
```

`--env npm` makes npm reject any job that does not use the `npm` environment, where approval is required.

Register right before a release. A new registration expires if no publish succeeds with it within 2 days; delete an expired registration and register again. npm does not validate a registration when it is saved. If one is missing or incorrect, the `Publish` step fails with a registry error (such as `404 Not Found`) that does not identify the cause. Fix the registration and re-run the failed jobs.

## Documentation

Keep documentation small and current. Prefer living ground documents updated in place over append-only logs, and avoid duplicating the same facts across files.

### Ground documents

Each document owns one topic:

| Document | Owns | Do not put here |
| --- | --- | --- |
| `README.md` (`README.ko.md`, `README.ja.md`) | Repository entry point: overview, identity, design principles, quick start, and links to docs | Exhaustive option tables, per-rule rationale, or upstream version matrices |
| `packages/*/README.md` | Self-contained consumer reference for npm and `node_modules`: install, usage, option/rule tables, non-obvious rule rationales, limits, and AI agent setup | Contributor workflow, internal invariants, or hardcoded upstream patch tables |
| `ARCHITECTURE.md` | Package boundaries, rule policy, code map, invariants, `userConfig` merge rules, and cross-cutting concerns | Per-rule examples or historical decision logs |
| `CONTRIBUTING.md` | Local setup, commit/branch conventions, rule authoring, verification, releasing, and documentation policy | Consumer installation or usage guides |
| `docs/reference/lint-exceptions.md` | Approved error suppressions, warning contexts, repository suppressions, and profile relaxations | General rule rationale already covered by a profile README |
| `docs/reference/oxlint-constraints.md` | Verified upstream Oxlint, tsgolint, ESLint, oxfmt, Astro, and Panda CSS behavior with dates and evidence tags | Unverified assumptions or policy decisions |
| `packages/*-plugin/docs/rules/<rule-id>.md` | Single-rule specification: behavior, reported/allowed examples, options, and what the rule cannot see | Preset-wide policy or cross-package setup |

### Writing rules

- **Update ground docs in place** when behavior, invariants, constraints, or exceptions change.
- **Explain non-obvious rule choices.** Self-evident `correctness` rules need no prose. Any rule a reader could reasonably question ("why is this on, off, or a warning?") must carry a brief inline reason in `packages/oxlint-config/src/configs/` and a matching note in `packages/oxlint-config/README.md`.
- **Avoid version pin drift.** Reference peer ranges or `pnpm-workspace.yaml` instead of hardcoding upstream patch tables in prose, except in dated experiment notes in `docs/reference/oxlint-constraints.md`.
- **Match code and tests.** Document real behavior and concrete limits; never describe planned behavior as implemented.

### README conventions

- **Root README:** Keep the order Overview (with `So... what is this?`), What it aims to do, Getting Started, Docs. Link to package READMEs for profile and layer details.
- **Package READMEs:** Must stand alone when read from npm or `node_modules/@sonsu-lee/*/README.md`. Open with a one-line summary, Install, and Usage; close with Related and License. In between, cover the options or rules, with the rationale and `**Limits**` for non-obvious behavior. Config packages also explain severity, inline suppressions, and AI agent setup. Use absolute GitHub URLs for files outside the published tarball.
