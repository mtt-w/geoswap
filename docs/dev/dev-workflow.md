# Dev workflow

## The script/ layer

All scripts are safe to re-run; they converge on a good state rather than
assuming a clean slate.

| Script                                                | When                     | What it does                                                                                                                       |
| ----------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `./script/setup`                                      | Fresh clone              | Bootstrap dependencies and toolchain.                                                                                              |
| `./script/bootstrap`                                  | (called by the others)   | `mise install` (or plain node), `npm install` (postinstall runs `wxt prepare`), create missing `.env` files from `.env.example`.   |
| `./script/update`                                     | After pull/branch switch | Refresh dependencies via `bootstrap`.                                                                                              |
| `./script/server [web\|extension\|extension:firefox]` | Start developing         | `update`, then the matching dev server. Default target: `web`.                                                                     |
| `./script/server extension:debug`                     | Debug the extension      | `server extension`, plus a Brave on DevTools port 9222 with the dev build loaded. See [Extension debugging](#extension-debugging). |
| `./script/test`                                       | Before pushing           | Mirrors CI order: typecheck → tests → lint → format check.                                                                         |

The npm scripts also work directly: `npm run dev:web`,
`npm run dev:extension`, `npm run build:package`, `npm run build:web`,
`npm run build:extension`, `npm test`, `npm run typecheck`, `npm run lint` and
`npm run format:check`.

## Windows

On Windows, the same `./script/...` commands work from Git Bash or PowerShell
(`script/*.ps1` hand off to Git Bash, since plain `bash` is usually WSL).
`mise.toml` points npm at Git Bash there, so npm scripts get the same POSIX
shell as on macOS/Linux (the `submit*` scripts rely on `*` globs). The
`script/` commands pick this up automatically. For direct `npm`/`node` use,
put mise's shims on PATH in `~/.bashrc` (`mise activate bash` writes
Windows-style PATH entries that break Git Bash):

```bash
export PATH="$(cygpath -u "$LOCALAPPDATA")/mise/shims:$PATH"
unalias node 2>/dev/null  # Git Bash's `winpty node.exe` alias bypasses the shim
```

## Web React tooling

Both apps use React Router 8.5.3 and React 19.3. The npm workspace install
shares one copy of each between them. See the
[React Router v7-to-v8 migration guide](https://reactrouter.com/upgrading/v7)
for the context, request URL, and configuration changes.

Chrome DevTools discovers the repository through `vite-plugin-devtools-json`.
The Vite config sets `projectRoot` to the repository root, and the plugin
generates and caches the workspace UUID in Vite's cache. In DevTools, select
Connect under Sources → Workspace to grant access to the source files.

React Compiler runs in the web client build through `@rolldown/plugin-babel`
and `reactCompilerPreset()`, matching the extension's compiler setup. The
preset leaves the SSR build alone: the server renders each page once, so
memoization would not help there. Prefer ordinary derived values and callbacks
in components and hooks. The compiler skips functions it cannot safely
optimize, so retain explicit memoization where identity or cache lifetime
matters. The bulk sample preview hook keeps its three memos for that reason.
See the
[React Compiler installation guide](https://react.dev/learn/react-compiler/installation).

ESLint runs `eslint-plugin-react-hooks` (`recommended-latest`) on the web app,
which reports code the compiler skips. Treat those errors as real: removing a
manual memo is only safe while the compiler still compiles that component.

Run only one web dev server per checkout. Stop it before running typecheck:
Vite and `react-router typegen` both replace `.react-router/types`, and
overlapping generators can fail with `ENOTEMPTY` on Windows.

## Extension debugging

`./script/server extension:debug` runs the same WXT dev server as
`./script/server extension`. Once WXT writes its first build to
`apps/extension/.output/brave-mv3-dev`, it starts Brave with DevTools on port
9222 and loads that build. It then opens the popup in a tab. WXT reloads the
extension on later rebuilds.

- Brave runs on its own profile in `~/.cache/geoswap/brave-debug-profile`.
  Chromium won't open a debugging port on your everyday profile.
- Brave ignores `--load-extension`, so `script/_load-extension.mjs` loads the
  build through the DevTools protocol. That needs Brave started with
  `--enable-unsafe-extension-debugging`. If a Brave without that flag already
  holds port 9222, close it and rerun.
- Set `BRAVE_BIN` if Brave isn't in its usual install location. `DEBUG_PORT`
  and `BRAVE_PROFILE_DIR` override the port and profile.
- Any local program can drive a browser on the debugging port. Use this
  profile only for development.

Agents can drive that Brave through
[chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp)
attached to the port, with its extension tools on:

```sh
claude mcp add brave-devtools --scope user -- cmd /c npx -y chrome-devtools-mcp@latest   --browserUrl=http://127.0.0.1:9222 --categoryExtensions=true --no-usage-statistics
```

Drop `cmd /c` on macOS and Linux. On Windows, run it from Git Bash with
`MSYS_NO_PATHCONV=1` set; PowerShell drops the bare `--`, and Git Bash rewrites
`/c` as a path.

## Troubleshooting

- **`mise` not trusted** — on a fresh checkout mise may refuse
  `mise.toml`; run `mise trust` in the repo root.
- **`node`/`npm` not on PATH** — the repo pins node via `mise.toml`; either
  install mise (scripts pick it up automatically) or install node 22.x
  yourself.
- **Prettier flags every file on Windows** — the checkout predates
  `.gitattributes` and has CRLF line endings. With a clean tree, run
  `git rm -r -q --cached . && git reset -q --hard` to check it out again
  as LF.
- **`submit*` scripts can't find `.output/*.zip` on Windows** — npm ran
  outside mise and fell back to cmd.exe, which doesn't expand globs. Use the
  `script/` commands or `mise exec -- npm ...`, or put mise's shims on PATH as
  described in [Windows](#windows).
- **Type errors in `apps/extension` after clean checkout** — WXT's generated
  types are missing; `npm install` (postinstall runs `wxt prepare`) or
  `npm --workspace @geoswap/extension run prepare:wxt`.
