import { Show, createEffect, createMemo } from "solid-js"
import {
  FrameBufferRenderable,
  type MouseEvent,
  type OptimizedBuffer,
  type RenderContext,
  type RenderableOptions,
} from "@opentui/core"
import { extend } from "@opentui/solid"
import type { ToolPart } from "@opencode-ai/sdk/v2"
import { useSync } from "../../context/sync"
import { useTheme } from "../../context/theme"
import { useLocal } from "../../context/local"
import { useRoute } from "../../context/route"
import { SplitBorder } from "../../ui/border"
import { Locale } from "../../util/locale"
import { CrewStagePainter, STAGE_HEIGHT, toRgb, type CrewMember, type CrewStageTheme } from "./crew-stage-render"

type CrewStageOptions = RenderableOptions<FrameBufferRenderable> & {
  crew?: CrewMember[]
  stageTheme?: CrewStageTheme
  onSelect?: (member: CrewMember) => void
}

class CrewStageRenderable extends FrameBufferRenderable {
  private painter = new CrewStagePainter()
  private members: CrewMember[] = []
  private select?: (member: CrewMember) => void

  constructor(ctx: RenderContext, options: CrewStageOptions = {}) {
    const width = typeof options.width === "number" ? options.width : 1
    super(ctx, {
      ...options,
      width,
      height: STAGE_HEIGHT,
      live: true,
      respectAlpha: false,
    })
    if (options.width !== undefined && typeof options.width !== "number") this.width = options.width
    if (options.crew) this.crew = options.crew
    if (options.stageTheme) this.stageTheme = options.stageTheme
    this.select = options.onSelect
    this.onMouseUp = (event: MouseEvent) => {
      const index = this.painter.hitTest(event.x - this.x)
      if (index === undefined) return
      this.select?.(this.members[index])
    }
  }

  set crew(value: CrewMember[]) {
    this.members = value
    this.painter.setCrew(value)
    this.requestRender()
  }

  set stageTheme(value: CrewStageTheme) {
    this.painter.setTheme(value)
    this.requestRender()
  }

  set onSelect(value: ((member: CrewMember) => void) | undefined) {
    this.select = value
  }

  protected override renderSelf(buffer: OptimizedBuffer, deltaTime = 0): void {
    if (!this.visible || this.isDestroyed) return
    this.painter.render(this.frameBuffer, deltaTime)
    super.renderSelf(buffer)
  }
}

declare module "@opentui/solid" {
  interface OpenTUIComponents {
    crew_stage: typeof CrewStageRenderable
  }
}

extend({ crew_stage: CrewStageRenderable })

export function CrewPanel(props: { sessionID: string }) {
  const sync = useSync()
  const local = useLocal()
  const route = useRoute()
  const { theme } = useTheme()

  const lastUserTime = createMemo(() => {
    const messages = sync.data.message[props.sessionID] ?? []
    return messages.findLast((message) => message.role === "user")?.time.created ?? 0
  })

  const crew = createMemo(() =>
    sync.data.session
      .filter((session) => session.parentID === props.sessionID && session.time.created >= lastUserTime())
      .toSorted((a, b) => a.time.created - b.time.created),
  )

  createEffect(() => {
    for (const member of crew()) {
      if (!sync.data.message[member.id]?.length) void sync.session.sync(member.id)
    }
  })

  const parentWorking = createMemo(() => sync.session.status(props.sessionID) === "working")

  const members = createMemo<CrewMember[]>(() =>
    crew().map((member) => {
      const status = sync.data.session_status[member.id]
      const working = status ? status.type !== "idle" : sync.session.status(member.id) === "working"
      const currentTool = (sync.data.message[member.id] ?? [])
        .flatMap((message) =>
          (sync.data.part[message.id] ?? []).filter((part): part is ToolPart => part.type === "tool"),
        )
        .findLast((part) => part.state.status === "running" && part.state.title)
      const detail =
        working && currentTool?.state.status === "running"
          ? `${Locale.titlecase(currentTool.tool)} ${currentTool.state.title}`
          : member.title.replace(/\s*\(@\w+ subagent\)$/, "")
      const agent = member.agent ?? "agent"
      return {
        id: member.id,
        name: agent,
        detail,
        color: toRgb(local.agent.color(agent)),
        state: status?.type === "retry" ? ("retry" as const) : working ? ("working" as const) : ("done" as const),
      }
    }),
  )

  const waiting = createMemo<CrewMember[]>(() => {
    if (!parentWorking()) return []
    return (sync.data.todo[props.sessionID] ?? [])
      .filter((todo) => todo.status === "pending")
      .slice(0, 3)
      .map((todo, index) => ({
        id: `todo-${index}`,
        name: "up next",
        detail: todo.content,
        color: toRgb(theme.textMuted),
        state: "waiting" as const,
      }))
  })

  const all = createMemo(() => [...members(), ...waiting()])

  const workingCount = createMemo(() => members().filter((member) => member.state !== "done").length)
  const visible = createMemo(() => members().length > 0 && (parentWorking() || workingCount() > 0))

  const stageTheme = createMemo<CrewStageTheme>(() => ({
    panel: toRgb(theme.backgroundPanel),
    border: toRgb(theme.border),
    text: toRgb(theme.text),
    textMuted: toRgb(theme.textMuted),
    accent: toRgb(theme.accent),
    error: toRgb(theme.error),
    success: toRgb(theme.success),
  }))

  return (
    <Show when={visible()}>
      <box
        flexShrink={0}
        paddingTop={1}
        paddingLeft={1}
        paddingRight={1}
        {...SplitBorder}
        border={["left"]}
        borderColor={theme.border}
        backgroundColor={theme.backgroundPanel}
      >
        <crew_stage
          width="100%"
          height={STAGE_HEIGHT}
          crew={all()}
          stageTheme={stageTheme()}
          onSelect={(member) => {
            if (member.id.startsWith("todo-")) return
            route.navigate({ type: "session", sessionID: member.id })
          }}
        />
      </box>
    </Show>
  )
}
