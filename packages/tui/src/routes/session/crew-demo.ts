import { createSignal } from "solid-js"
import type { CrewMember } from "./crew-stage-render"

/** Session-local toggle for the crew stage demo (no real subagents required). */
export const [crewDemo, setCrewDemo] = createSignal(false)

/** Fixed demo crew for stage previews — distinct looks + all animation states. */
export function demoCrew(): CrewMember[] {
  return [
    {
      id: "demo-explore",
      name: "explore",
      detail: "scanning codebase",
      color: [120, 200, 255],
      state: "working",
    },
    {
      id: "demo-tester",
      name: "tester",
      detail: "retrying suite",
      color: [255, 180, 90],
      state: "retry",
    },
    {
      id: "demo-reviewer",
      name: "reviewer",
      detail: "review complete",
      color: [160, 220, 140],
      state: "done",
    },
    {
      id: "demo-worker",
      name: "worker",
      detail: "queued for next task",
      color: [200, 160, 255],
      state: "waiting",
    },
  ]
}

export const DEMO_CREW = demoCrew()
