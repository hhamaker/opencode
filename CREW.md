# Goal Crew

This fork adds goal orchestration: give a goal, an orchestrator casts a crew of
specialized subagents, delegates the work, and a live panel in the TUI shows who
is working, waiting, and done.

## What's built in (this fork)

### `orchestrator` agent (native)

Defined in `packages/opencode/src/agent/agent.ts` with its prompt in
`packages/opencode/src/agent/prompt/orchestrator.txt`. A primary agent that:

- restates the goal and writes a todo plan (`todowrite`)
- picks the best-fit subagents from all configured agent types (the task tool
  description lists every non-primary agent automatically)
- launches independent tasks in parallel, dependent tasks sequentially
- verifies results before marking todos complete
- cannot edit files itself (`edit: deny`) — all writes go through subagents

Any agent config named `orchestrator` in your user or project config merges on
top of the native one, so you can override its prompt, model, or permissions
without touching code.

### `/goal` command (native)

Defined in `packages/opencode/src/command/index.ts` with its template in
`packages/opencode/src/command/template/goal.txt`.

```
/goal ship dark mode across the settings pages
```

Routes the goal to the `orchestrator` agent in the current session. A `goal.md`
in your config `command/` directory overrides the native command (user config
always wins).

### Crew stage (TUI)

`packages/tui/src/routes/session/crew-panel.tsx` +
`crew-stage-render.ts`, mounted in the session route above the prompt.
A pixel-art stage rendered on a real framebuffer (half-block cells → square
pixels via `OptimizedBuffer.setCell`), appearing automatically for `/goal`
(orchestrator) runs — hub and waiting todos show while the parent is working,
even before subagents exist — and whenever the current session has subagent
children from the current run.

- one chibi critter sprite (12×11 px) per subagent — species (cat, dog, bunny,
  bear) and small accents (glasses, goggles, hat, scarf, bow) mapped from the
  agent type name so explore/general/tester/etc. look distinct; unknown custom
  agents fall back to a stable hash of the name. Body tinted with the agent's
  configured color
- a crowned hub critter (bear base, the orchestrator) connected to every crew
  member by a sagging rope, with a pulse dot traveling the rope into each
  working critter
- animation: working critters bob and blink; retry critters get worried brows
  and a red tint; done critters get happy arc eyes and a smile; waiting rows
  (pending orchestrator todos) render as faded sleeping critters with drifting
  z pixels
- agent name and live current-tool detail rendered under each sprite
- click a critter to jump into its subagent session; overflow collapses into
  "+n more"
- hides itself when the run is finished

Headless preview while iterating on sprites: render `CrewStagePainter` into an
`OptimizedBuffer` and dump cells to PPM — no terminal needed.

## Building your crew

Agents are markdown files in `~/.config/opencode/agent/` (global) or
`.opencode/agent/` (per project). Frontmatter keys: `description` (how the
orchestrator decides when to use it — write it like an instruction),
`mode: subagent`, `model` (any configured provider — this is how you mix
GLM/Qwen/Gemma/GPT per specialty), `temperature`, `steps`, and `tools`/
`permission`.

```markdown
---
description: Writes and runs tests for a described change; reports pass/fail
mode: subagent
model: lmstudio/qwen3-coder-30b-a3b-instruct-mlx
temperature: 0.1
tools:
  read: true
  bash: true
  write: true
  edit: true
---
You are the TESTER. ...
```

The orchestrator sees every subagent's `description` automatically — no
registration step. Add a file, restart, and the crew grows.

## Dev

```
bun install
bun run dev            # CLI/TUI from source
cd packages/opencode && bun run typecheck
cd packages/tui && bun run typecheck
```

`/crew-demo` (alias `/critters`) toggles the crew stage with TUI-only mock data — no orchestrator or `/goal` needed.
