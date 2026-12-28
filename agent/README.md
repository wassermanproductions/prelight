# Prelight for agents (MCP)

Lets Claude Code, Codex or any MCP client put your saved Prelight look on clips in DaVinci Resolve. Needs a Mac with Resolve Studio 21.2 or later.

**From the app:** open DaVinci, Send, **Connect Prelight to an agent you already have open**, and copy the command. It has the right paths for your computer.

**From source:**

```bash
claude mcp add --scope user prelight -- node /absolute/path/to/prelight/agent/mcp.mjs
```

Then press **Save look for my agent** in Prelight and ask your agent to "apply my Prelight look in Resolve".

| Tool | What it does |
|---|---|
| `get_look` | Reads the look you saved |
| `resolve_status` | Says what is open in Resolve |
| `open_resolve` | Opens Resolve |
| `list_clips` | Lists clips on the timeline |
| `apply_look` | Puts the look on clips, as a new grade version |
| `check_clip` | Measures the graded result |
| `undo_look` | Goes back to the earlier grade |

These are the only things it can do. It cannot run other scripts, delete clips or start a render.
