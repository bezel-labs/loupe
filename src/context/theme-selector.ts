import { DEFAULT_CONTEXT, isValidContextName, resolveInitialContext } from "./resolve-initial-context"

export type ThemeOption = Readonly<{ id: string; label: string }>
export type ThemeSelection = Readonly<{
  themes: readonly ThemeOption[]
  selected: string
  live: boolean
}>

function isTheme(value: unknown): value is ThemeOption {
  const theme = value as Partial<ThemeOption> | null
  return isValidContextName(theme?.id) && typeof theme.label === "string"
}

function options(items: readonly ThemeOption[]) {
  const unique = new Map<string, ThemeOption>()
  unique.set(DEFAULT_CONTEXT, { id: DEFAULT_CONTEXT, label: "Default" })
  for (const item of items) {
    if (isTheme(item)) unique.set(item.id, item)
  }
  return [...unique.values()]
}

function fromNames(names: readonly string[]) {
  return options(names.map(id => ({ id, label: id.charAt(0).toUpperCase() + id.slice(1) })))
}

/** Framework-independent selection model. Create one per app or preview document. */
export function createThemeSelector(contexts: readonly string[], initial = resolveInitialContext()) {
  const themes = fromNames(contexts)
  const listeners = new Set<(state: ThemeSelection) => void>()
  let hasProjectList = false
  let requested = initial
  let state: ThemeSelection = {
    themes,
    selected: themes.some(item => item.id === initial) ? initial : DEFAULT_CONTEXT,
    live: false,
  }

  function update(next: readonly ThemeOption[], id: string, live: boolean) {
    const selected = next.some(item => item.id === id) ? id : DEFAULT_CONTEXT
    state = { themes: next, selected, live }
    listeners.forEach(listener => listener(state))
  }

  function select(id: string) {
    if (!state.themes.some(item => item.id === id)) return
    requested = id
    update(state.themes, id, state.live)
  }

  // Legacy hosts may only send CSS. Never discard empty themes from an explicit project list.
  function setFallbackThemes(names: readonly string[]) {
    if (!hasProjectList) update(fromNames(names), requested, true)
  }

  function connect(allowOrigin: (origin: string) => boolean) {
    if (typeof window === "undefined" || window.parent === window) return () => {}
    function receive(event: MessageEvent) {
      if (event.source !== window.parent || !allowOrigin(event.origin)) return
      const data = event.data
      if (data?.type !== "radium-context:set") return
      const id = data.context === "$root" ? DEFAULT_CONTEXT : data.context
      if (!isValidContextName(id)) return
      if (data.themes !== undefined) {
        if (!Array.isArray(data.themes) || !data.themes.every(isTheme)) return
        hasProjectList = true
        update(options(data.themes), id, true)
        requested = state.selected
      } else {
        requested = id
        if (state.themes.some(item => item.id === id)) update(state.themes, id, true)
      }
    }
    window.addEventListener("message", receive)
    window.parent.postMessage({ type: "radium-context:ready" }, "*")
    return () => window.removeEventListener("message", receive)
  }

  return {
    getSnapshot: () => state,
    subscribe(listener: (state: ThemeSelection) => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    select,
    setFallbackThemes,
    connect,
  }
}
