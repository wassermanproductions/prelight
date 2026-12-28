# Prelight architecture

Plain JavaScript modules, no framework and no runtime dependencies. The desktop app is a thin Electron shell around a small local server.

| Part | What it does |
|---|---|
| `electron/main.mjs` | Window, menus and links. Starts the server on a private port and shows it at `prelight://app/`, so saved work keeps one address. The page is sandboxed and has no access to Node. |
| `server.mjs` | Serves `public/`, fetches pictures from web addresses, converts formats with macOS `sips`, checks for updates, and runs agents. Listens on `127.0.0.1` only. Requests need the right host and an `x-prelight` header, and private network addresses are blocked for picture links. |
| `public/engine.js` | The WebGL2 renderer: lens, film, colour and finish passes, LUT baking. |
| `public/color.js` | Colour spaces, camera log curves, `.cube` and CDL. |
| `public/data.js` | The library: cameras, lenses, films, prints, looks, recipes and generators, each with its basis. |
| `public/state.js` | The look itself, as plain data. |
| `public/prompt.js` | Turns a look into words for each generator. |
| `public/resolve.js` | Turns a look into Resolve steps and Fusion tools. |
| `public/app.js`, `davinci.js`, `ui.js`, `scopes.js`, `store.js` | The interface, scopes and saved work (IndexedDB). |
| `agent/` | Talks to Resolve through the connector that ships with it, and exposes that as MCP tools. |
| `tools/` | Tests. `node tools/check.mjs` runs them all. |
| `scripts/` | Brand art, screenshots, signing and the packaged-app check. |

The agent files sit outside the app archive because Claude Code and Codex start them directly, with the Prelight program standing in for Node.
