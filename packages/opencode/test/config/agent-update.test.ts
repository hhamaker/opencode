import { expect } from "bun:test"
import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import { Effect } from "effect"
import path from "path"
import { Config } from "@/config/config"
import { TestInstance } from "../fixture/fixture"
import { testEffect } from "../lib/effect"

const it = testEffect(LayerNode.compile(Config.node))

it.instance(
  "updateAgent persists model and prompt to opencode.json and reflects in config",
  () =>
    Effect.gen(function* () {
      const test = yield* TestInstance
      const cfg = yield* Config.Service
      yield* cfg.updateAgent("build", { model: "new/model", prompt: "You are helpful" })

      const onDisk = yield* Effect.promise(() =>
        Bun.file(path.join(test.directory, "opencode.json")).json(),
      )
      expect(onDisk.agent.build.model).toBe("new/model")
      expect(onDisk.agent.build.prompt).toBe("You are helpful")
      expect(onDisk.agent.build.color).toBe("#FFA500")

      const updated = yield* Config.use.get()
      expect(updated.agent?.build?.model).toBe("new/model")
      expect(updated.agent?.build?.prompt).toBe("You are helpful")
    }),
  {
    git: true,
    config: {
      agent: {
        build: { model: "old/model", color: "#FFA500" },
      },
    },
  },
)

it.instance(
  "updateAgent clears a field (reset semantics)",
  () =>
    Effect.gen(function* () {
      const test = yield* TestInstance
      const cfg = yield* Config.Service
      yield* cfg.updateAgent("build", { color: undefined })

      const onDisk = yield* Effect.promise(() =>
        Bun.file(path.join(test.directory, "opencode.json")).json(),
      )
      expect("color" in (onDisk.agent.build ?? {})).toBe(false)
      expect(onDisk.agent.build.model).toBe("old/model")

      const updated = yield* Config.use.get()
      expect(updated.agent?.build?.color).toBeUndefined()
    }),
  {
    git: true,
    config: {
      agent: {
        build: { model: "old/model", color: "#FFA500" },
      },
    },
  },
)
