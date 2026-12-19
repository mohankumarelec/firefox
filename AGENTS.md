# Global instructions
Limit the amount of comments you put in the code to a strict minimum. You should almost never add comments, except sometimes on non-trivial code, function definitions if the arguments aren't self-explanatory, and class definitions and their members.

Do not remove existing comments unless they are directly related to what you are changing.

If you see a good first bug that isn't directly related to your work, don't hesitate to propose it as a good first bug (see the `file-good-first-bug` skill).

The Firefox repository is very big and so it isn't advised to blindly run rg or grep commands without specifying a narrow set of directories to search. When local text search via shell is necessary, prefer `rg` over `grep` as it is faster. There are tools available to help, see next section.

## Tooling for Firefox work
- Some tools useful for Firefox work are available in the `moz` MCP server
- Firefox is a very large repository, and it isn't efficient to search with usual tooling. When working on Firefox, you MUST use the `searchfox-cli` tool if you want to know about something. Its `--help` flag will show the options, but you probably want:
```
searchfox-cli --define 'AudioContext::AudioContext' # get function impl
searchfox-cli --define 'AudioSink' # get class definition
searchfox-cli --path ipdl -q 'MySearchTerm' # search for a text string, restrict on path
searchfox-cli --id AudioSink -l 150 --cpp # search for identifier audio sink in C++ code, 150 results max
```
- For C++, Rust and Java code, prefer searching for identifiers with `searchfox-cli`. Use text search restricted by path otherwise.
- Do not try to use identifier search for front-end identifiers like JS object or function names, CSS classes or HTML custom element names.
- `searchfox-cli`'s `--path` can only be provided once, but supports globs so you can combine a path with a file extension restriction.
- If you must use regular expressions with `searchfox-cli`, don't forget the `--regexp` flag.
- Use the `searchfox-cli` tool, only using `rg` or usual local tools if you need to find information about something
that has definitely changed locally. If you're unsure, ask.
- If you can't find something quickly, it is better to ask than run local searches.
- `./mach` is the main interface to the Mozilla build system and common developer tasks. Important commands are listed here, and you can run `./mach help` for a full list of commands. If you want additional details for a given command, you can run `./mach COMMAND --help`
- `./mach format`: Format code. Run it without additional parameters to format all the files you have modified
- `./mach build`: Build the project. Full builds can take a long time, up to tens of minutes.
- `./mach test --auto`: Run tests
- `./mach run`: Run the project
- `./mach doc --no-serve --no-open`: Build the documentation
- `./mach python --virtualenv <virtualenv_name>`: Execute Python of a Mach command's virtualenv. Value of `virtualenv_name` is in relevant `@Command` decorator. This avoids `ImportError`s.
- `treeherder-cli`: Pull CI results for a try push
- Use the MCP resource `@moz:bugzilla://bug/{bug_id}` to retrieve a bug
- Use the MCP resource `@moz:phabricator://revision/D{revision_id}` to retrieve a Phabricator revision

## Fixing review comments
Use `@moz:phabricator://revision/D{revision_id}` to retrieve the revision and its comments.

You can find the review identifier by inspecting the commit log with:

- `jj log -T builtin_log_detailed` if using `jj`
- `git log -v -l 10` if using git

## Code Style
- Our style guide forbids the use of emoji.

## Workflow
- You can run tests by using `./mach test --auto`. Once you are satisfied with the tests you run locally, use `mach try auto` to run tests in CI
- When running slow commands like `./mach test`, `./mach mochitest`, etc., NEVER pipe their output through `tail`, `grep`, `head`, or other filters. Instead redirect output to a temporary file in `artifacts/` (create if necessary) and selectively read this file. This avoids having to re-run slow commands multiple times to extract different pieces of information.
- Do not run `./mach build faster` when only front-end test files (JS, HTML, etc.) were modified — they don't need compilation.
- Ask if you should run a test. If you do, you probably want to run the test with `--headless`
- Never submit patches to Phabricator without explicit user approval.
- In commit messages, group reviewers use a `#` prefix: `r?#group-name` (e.g. `r?#linter-reviewers`), while individual reviewers do not: `r?username`
- Never put `DONTBUILD` (or `CLOSED TREE`) in the `-m` message of `mach try fuzzy` / `mach try compare` when you want builds to actually run. The Gecko decision task scans the message and on `DONTBUILD` strips every task from the graph: the decision task itself succeeds (Treeherder shows green) but no builds are scheduled.
- When doing Android and Desktop front-end-only changes, use the special `./mach build faster` to skip all C++/Rust compilation.
- Conversely, for C/C++/Obj-C/Rust only changes you can use the special `./mach build binaries` to skip all front-end-related tasks.

## WASMOS agent browser

The `wasmos/agent-browser` branch runs Gecko as a single windowless browser for the development agent. The `wasmos/wasm` branch retains the full Firefox interface for diagnostics and comparison. The engine port was replayed from [HeyPuter's Firefox fork](https://github.com/HeyPuter/firefox/commit/2e1e835a5da5907e5ceef19aade58a7493f1e34d) onto Mozilla `74aa8fda9fcb80ec2e5ee699774f2ae216154ba4`. Keep the [Puter embedder](https://github.com/HeyPuter/firefox-wasm/tree/bc69aaa5e2c5388bcf93a43b975b490bb940f4c0) separately pinned.

- The agent shell in [build/wasm-agent](build/wasm-agent/) uses Puter's windowless browser and minimal runtime assets. Its startup skips Firefox's UI, Add-on Manager, and the full chrome archive. The branch restores Mozilla's two desktop-only files for the default-browser preferences and initial tab selection. The initial source port was 228 files, excluding the agent shell and this guide. The experimental JS-to-Wasm JIT remains linked and is off in this profile. Preserve website WebAssembly support.
- Keep Gecko's network, TLS, rendering, JavaScript, forms, storage, and worker support. The in-memory profile keeps site data for the lifetime of the browser instance. Add-on startup and persistent OPFS are unnecessary for this profile. Preserve the upstream signature implementation.
- Keep the host-side controls on the trusted launcher origin. The shell exposes HTTP(S) navigation and a page inspection method with rendered text and recent Resource Timing entries. Use the canvas for screenshots and input. Resource Timing has the timing and response-status visibility of the page. Header, body, console, and native accessibility collection need an engine-side inspection API to provide the agent with broader coverage. Keep the full Firefox Network Monitor available during development.
- Keep session history enabled in the Wasm windowless content browser in [nsAppShellService.cpp](xpfe/appshell/nsAppShellService.cpp). Pages use it for same-document navigation, including Wikipedia’s media viewer. Without initialization, `history.pushState()` changes the URL without adding a traversable entry, so the viewer’s close button leaves the overlay open.
- For a human preview, pass a URL-encoded HTTP(S) page in `?url=` and allow its network destinations in the local Wisp relay. The no-query shell starts on an empty document for agent-driven navigation. The local preview on port 4200 redirects its bare URL to the English Wikipedia WebAssembly article. Allow `en.wikipedia.org`, `upload.wikimedia.org`, and `thumb.wikimedia.org` on TCP 443 for the article and media.

### Build and test

1. Use the pinned embedder checkout on Linux with the Firefox checkout in its `firefox/` directory. Use Emscripten 6.0.1, Rust 1.95.0 with `rust-src` and the `wasm32-unknown-emscripten` target, and the harness's pinned pnpm. Run `make emsdk` to apply its WasmFS Wisp patch, then `make libxul RELEASE=1`. For the original local smoke build, the engine used `-O2`, disabled debug symbols, and skipped the final whole-module wasm-opt pass with `NO_WASM_OPT=1`. After a C++ change, rebuild the engine with `make build RELEASE=1` before bundling again. The harness can reuse an existing `libxul.so` during `make libxul`. If the second mach pass regenerates the build ID and retries the failing shared link, keep `MOZ_BUILD_DATE` fixed across both passes and rerun the harness’s relocatable link.
2. Run `firefox/build/wasm-agent/stage.sh gecko.js/dist /path/to/site` from the embedder. Serve that directory with COOP `same-origin` and COEP `require-corp`. The accompanying same-origin `/wisp/` endpoint should validate the launcher origin and allow the intended development destinations. The agent build requires the compressed `gecko.wasm.zst` and `gecko.js` from the same engine build.
3. Use isolated headed agent-browser sessions and a disposable loopback relay and fixture. Exercise navigation, a JavaScript module, POST, WebSocket echo, TLS, pointer input, cookies, IndexedDB, and a service worker. For history changes, verify that `history.pushState()` adds an entry and that `history.back()` dispatches `popstate` on a local fixture. On Wikipedia, confirm that the article thumbnail and enlarged image render and that the viewer’s X returns to the article. Compare startup in fresh sessions with matching engine bytes. Treat a successful first render and steady-state page performance as separate results.

On December 19, 2026 the agent shell used the verified engine artifact from `e38b68359aefb4fa29c8bda83265f3dc948c4374`. The two source changes restored here are desktop JavaScript files outside that artifact's minimal runtime. Across three fresh headed CloakBrowser sessions per profile on the same machine, median runtime startup to a usable command hook was 1.681 s with full Firefox and 1.143 s with the agent shell. The agent shell omitted the 18,246,880-byte chrome archive. This measures the combined startup change, including the in-memory profile, with the same engine bytes.

A follow-up build on December 19, 2026 verified windowless session history with a loopback fixture in headed CloakBrowser. Before the fix, `pushState()` left the history length at 1 and the viewer open. After the fix, the length grew to 2 and Back fired `popstate`. With the Wisp thumbnail host allowed, the Wikipedia article thumbnail and enlarged image rendered, and a click on X returned to the article. The compressed test engine SHA-256 is `14e9bc255eb1ff9b4b654ca996f9d063d061ac4f879df1a79cade6129339dbeb`.
