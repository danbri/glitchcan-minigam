# Live model editing with a desktop MCP client

A client that already supports WebMCP can use the tools in the Lucid Goose tab directly. For a client with **local stdio MCP** support, such as Claude Desktop or Codex, the optional bridge opens its own visible Chromium window and forwards 24 WebMCP tools to the client: the 11 for the model (`lucid_*`) and 13 for the characters, the view and pictures ([list](docs/people-body/entity-tools.md)). Each process has its own session. Opening the public site in another browser or sending someone its URL does not share your editing session.

## Setup

Use a desktop with WebGPU and Node.js 24. In the extracted `lucid-goose` directory, run

```sh
npm ci
npx playwright install chromium
npm run build
```

The bridge uses the Playwright version pinned by the project. To use a specific compatible Chromium build instead, set the server's `CHROMIUM` environment variable to its absolute executable path. Chromium 156 supports the required WebMCP feature flag.

## Connect one client

Use the absolute path of `node` from `node -p "process.execPath"` and the absolute path of the extracted script. In a Claude Desktop configuration, merge this entry into `mcpServers` and restart the client.

```json
{
  "mcpServers": {
    "lucid-goose": {
      "command": "/absolute/path/to/node",
      "args": ["/absolute/path/to/lucid-goose/scripts/lucid-mcp.mjs"]
    }
  }
}
```

For Codex, the equivalent in `~/.codex/config.toml` is

```toml
[mcp_servers.lucid-goose]
command = "/absolute/path/to/node"
args = ["/absolute/path/to/lucid-goose/scripts/lucid-mcp.mjs"]
startup_timeout_sec = 45
```

When the client requests the tool list, the bridge opens Squibb with the Live edit panel. Work in **that** window. For a first edit, ask the client

> Call lucid_get_model, find /scene/params/wings/value with lucid_list_slots, and set it to 1.25 using the current revision. Read it back and tell me what changed.

For multiple changes use `lucid_patch_slots`. If the client receives a 409, read the model and affected paths again before retrying. Both the panel and the client share undo, redo and the current revision. Download the S-expression from the panel before closing the session to keep your work. Restart the MCP server after closing its browser window or updating the build.

## Characters and pictures

`list_characters` gives the characters of the open world and what each one has. `capture_view` returns a picture as image content, for example `{"character": "squibb", "width": 960}`. These need no permission, because the window does not change. `select_character`, `set_person_layer`, `set_compositor` and a `go_to` of your view change what you see. To let the client do this, set the environment variable `LUCID_MOVE_VIEW` to `1` in the configuration of the server.

## Scope and checks

The script launches a temporary browser profile. It serves local `dist/` assets inside Playwright at `https://lucid-goose.test/`, with no listening HTTP port. The script blocks requests to other origins and WebSockets. The client can call only the 24 named tools. It cannot use the bridge to execute scripts, navigate arbitrary URLs, inspect your personal tabs or request files by path.

A connected client can read and change your active model, including locally imported content. Only open models you are comfortable sharing with that client and its AI service. The bridge does not publish changes to the public site.

To test the transport against the built app, run `node scripts/test-lucid-mcp.mjs`. This launches a headless software WebGPU session for the test and checks discovery, a wing edit, a stale revision, undo, redo, unsupported methods, a picture of Squibb and a selection without permission.
