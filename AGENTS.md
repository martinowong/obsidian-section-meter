# AGENTS.md

## Project overview

Section Writing Stats is an Obsidian community plugin that shows word counts, character counts, reading-time estimates, and writing-target progress beside headings, the note title, and in the status bar.

The plugin is written in TypeScript and bundled into `main.js` with esbuild.

## Repository structure

```text
.
├── main.ts                    # Obsidian plugin, editor UI, status bar, settings
├── src/
│   ├── readingTime.ts         # Markdown parsing, counting, targets, formatting
│   ├── readingView.ts         # Reading view heading badges
│   ├── headingDecorations.ts  # Decides when edits require heading badge refreshes
│   ├── targetCompletion.ts    # Detects newly reached targets for notifications
│   ├── test/obsidianHost.ts   # `obsidian` module alias used by Vitest
│   ├── readingTime.test.ts    # Counting, parsing, and target regression tests
│   ├── editorIntegration.test.ts   # Plugin, editor, and Reading view integration tests
│   ├── headingDecorations.test.ts
│   └── targetCompletion.test.ts
├── scripts/
│   ├── build-local.mjs        # Production build stamped with a local build label
│   └── install-test-vault.mjs # Copies the build and fixture note into a test vault
├── test-vault/                # Fixture note for manual testing in Obsidian
├── styles.css                 # Badges, progress bars, settings, status bar
├── main.js                    # Generated production bundle
├── esbuild.config.mjs         # Development and production bundling
├── eslint.config.mjs          # Obsidian plugin lint rules
├── vitest.config.ts           # Test configuration
├── manifest.json              # Obsidian plugin metadata and version
├── versions.json              # Plugin versions and minimum Obsidian versions
├── package.json               # Scripts, dependencies, package version
├── package-lock.json          # Locked dependencies and package version
├── README.md                  # User-facing documentation
└── CHANGELOG.md               # Release history
```

## Where to make changes

### Counting and section behavior

Use `src/readingTime.ts` for:

- Parsing Markdown headings
- Determining section boundaries
- Counting readable words and characters
- Estimating reading time
- Parsing writing targets
- Calculating target progress
- Resolving inherited section targets
- Formatting statistic labels

Keep this module independent from Obsidian and CodeMirror where possible so its behavior remains easy to test.

### Editor and plugin behavior

Use `main.ts` for:

- Plugin loading and unloading
- CodeMirror editor decorations
- Heading and note-title badges
- Selection behavior
- Status-bar output
- Settings controls and migration
- DOM creation and interaction

Small, testable helpers live beside it in `src/`: `readingView.ts` for Reading view badges, `headingDecorations.ts` for deciding when edits need a heading refresh, and `targetCompletion.ts` for target-reached notifications.

### Appearance

Use `styles.css` for all visual changes, including badges, target progress bars, status-bar elements, and settings guidance.

### Tests

Add tests to `src/readingTime.test.ts` for changes involving parsing, counting, section boundaries, formatting, or writing targets.

Add tests to `src/editorIntegration.test.ts` for plugin, editor, badge, status-bar, and Reading view behavior. Vitest aliases the `obsidian` module to `src/test/obsidianHost.ts`.

Regression fixes should include a test that fails before the fix and passes afterward.

## Important behavior

A heading section ends immediately before the next heading of the same or a higher level.

Parent sections include the content of nested headings. For example, an H1 includes its H2 and H3 subsections until the next H1.

A writing target belongs to its nearest preceding heading. Parent targets remain active inside untargeted nested headings. A nested heading's own target takes priority within that subsection.

Writing-target lines are visible in the note but excluded from word, character, and reading-time counts.

Readable-text counting also excludes frontmatter, fenced code, inline code, embeds, comments, and HTML.

Text wrapped in the exclusion marker (`^^` by default, set in Counting settings; empty turns it off) stays visible but is left out of every count. Pairs may span lines; an unclosed marker counts as normal text; markers in frontmatter, code, and comments are ignored. Excluded text is masked with offsets preserved, so headings and target lines inside it still work.

## Development commands

Install dependencies:

```sh
npm install
```

Run all tests:

```sh
npm test
```

Run Obsidian's plugin checks:

```sh
npm run lint
```

Run tests continuously:

```sh
npm run test:watch
```

Create a production build:

```sh
npm run build
```

Create a local test build with a visible build label in the settings preview:

```sh
npm run build:local
```

Start the development watcher:

```sh
npm run dev
```

Install a local build and the fixture note into a test vault (set `SECTION_METER_TEST_VAULT` to the vault's absolute path):

```sh
npm run install:test-vault
npm run refresh:test-vault   # build:local, then install
```

Check that a release is ready (tests, lint, build, and an up-to-date `main.js`):

```sh
npm run verify:release
```

## Validation

For TypeScript or behavior changes, run:

```sh
npm run lint
npm test
npm run build
```

For documentation-only changes, tests and a new plugin release are normally unnecessary.

Always run `git diff --check` before committing.

## Generated files

`main.js` is generated from `main.ts` by esbuild.

Do not edit `main.js` manually. After changing TypeScript, run `npm run build` and commit the updated bundle with its source changes.

Settings use Obsidian 1.13's declarative settings API so they appear in settings search. Keep setting names and descriptions in `getSettingDefinitions()` and use `this.update()` when conditional settings need to refresh. When renaming a setting, keep its old name in `aliases` so searches still find it.

Obsidian's `createEl` only applies the `type` option to inputs and style elements. For buttons inside forms, pass `attr: { type: "button" }`, or the button submits the form when Enter is pressed.

## Versioning and releases

A plugin release requires the same version in:

- `package.json`
- `package-lock.json`
- `manifest.json`
- `versions.json`
- `CHANGELOG.md`

Release tags use the plain version number, such as `0.11.4`, without a `v` prefix.

Use normal three-part versions for releases, such as `0.12.0`. Do not create four-part versions like `0.11.8.1` for local testing. Use `npm run build:local` instead; it stamps the settings preview with a local build label so test-vault installs can be identified without changing the public plugin version.

Version bumps should follow this convention while the plugin is pre-1.0:

- Minor bump, such as `0.11.8` to `0.12.0`, for user-facing feature sets, meaningful UI improvements, or any release where the main story is a new capability.
- Patch bump, such as `0.12.0` to `0.12.1`, for bug fixes, compatibility fixes, small copy changes, or narrow refinements.
- No version bump for README-only or documentation-only changes unless the user explicitly asks for a release.

From 1.0 onward, follow semantic versioning: use patch releases for compatible fixes, minor releases for backward-compatible features, and major releases for breaking changes.

Release notes should be friendly, comprehensible, and a little more descriptive than a terse changelog bullet. Lead with the main user-facing benefit, not internal tooling. A good one-sentence release note is:

> Section Writing Stats now has a sticky live preview in settings, so you can immediately see how your heading badges and status bar will look while you adjust them, plus new compact and minutes-only display options for a cleaner writing view.

Before publishing any release, show the user the exact proposed release notes and wait for explicit approval. A request to create or publish a release does not by itself approve the release-note wording.

Publishing a GitHub release triggers `.github/workflows/release.yml`, which runs the tests, rebuilds the plugin, and attaches:

- `main.js`
- `manifest.json`
- `styles.css`

README-only changes should be pushed without creating a release or changing the plugin version.

## Working guidelines

- Do not use a browser when a local check or quick user verification is sufficient.
- Use `rg` or `rg --files` to find code and files.
- Preserve unrelated changes in the working tree.
- Use `apply_patch` for manual file edits.
- Keep user-facing language friendly and accessible.
- Prefer focused changes over broad refactors.
- Update tests when observable behavior changes.
- Do not edit release versions unless a release is explicitly requested.
