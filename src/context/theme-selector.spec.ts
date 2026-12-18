import { createThemeSelector } from "./theme-selector"

const origin = "https://app.bezel.new"
const parent = window.parent
const host = { postMessage: jest.fn() }
const dark = { id: "dark", label: "Dark" }
const ocean = { id: "ocean-blue", label: "Ocean Blue" }

function send(context: string, themes?: unknown, from = origin, source = host) {
  window.dispatchEvent(new MessageEvent("message", {
    data: { type: "radium-context:set", context, themes },
    origin: from,
    source: source as unknown as Window,
  }))
}

beforeEach(() => Object.defineProperty(window, "parent", { configurable: true, value: host }))
afterEach(() => Object.defineProperty(window, "parent", { configurable: true, value: parent }))

test("keeps empty themes, deduplicates the list and falls back after deletion", () => {
  const model = createThemeSelector(["default", "dark"])
  const stop = model.connect(value => value === origin)
  expect(host.postMessage).toHaveBeenCalledWith({ type: "radium-context:ready" }, "*")
  send("ocean-blue", [dark, ocean, ocean])
  model.setFallbackThemes(["default"])
  expect(model.getSnapshot().themes.map(item => item.label)).toEqual(["Default", "Dark", "Ocean Blue"])
  expect(model.getSnapshot().selected).toBe("ocean-blue")
  model.select("dark")
  expect(model.getSnapshot().selected).toBe("dark")
  send("dark", [])
  expect(model.getSnapshot()).toEqual({ themes: [{ id: "default", label: "Default" }], selected: "default", live: true })
  stop()
})

test("ignores untrusted sources, malformed messages and events after disconnect", () => {
  const model = createThemeSelector(["default"])
  const notify = jest.fn()
  const unsubscribe = model.subscribe(notify)
  const stop = model.connect(value => value === origin)
  send("dark", [dark], "https://example.org")
  send("dark", [dark], origin, { postMessage: jest.fn() })
  send("dark", [null])
  send("dark", [{ id: "x y", label: "Invalid" }])
  send("x y", [dark])
  stop()
  send("dark", [dark])
  expect(notify).not.toHaveBeenCalled()
  unsubscribe()
  model.select("default")
  expect(notify).not.toHaveBeenCalled()
})

test("supports CSS-only hosts, delayed overrides and manual selection", () => {
  const model = createThemeSelector(["default"], "dark")
  const stop = model.connect(value => value === origin)
  model.setFallbackThemes(["dark"])
  expect(model.getSnapshot().selected).toBe("dark")
  send("ocean-blue")
  model.setFallbackThemes(["ocean-blue"])
  expect(model.getSnapshot().selected).toBe("ocean-blue")
  send("$root")
  model.select("missing")
  expect(model.getSnapshot().selected).toBe("default")
  stop()
})
