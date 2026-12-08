"use client"

import { useSyncExternalStore } from "react"
import { createSeedState, DEMO_VERSION } from "./seed"
import type { DemoState } from "./types"

const STORAGE_KEY = "merivo-demo-state"

let state: DemoState | null = null
const listeners = new Set<() => void>()

function persist(next: DemoState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage can be full or disabled (private mode); the in-memory state still works.
  }
}

function load(): DemoState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState
      if (parsed?.version === DEMO_VERSION && Array.isArray(parsed.products)) {
        return parsed
      }
    }
  } catch {
    // Corrupt storage falls through to a fresh seed.
  }
  const seeded = createSeedState()
  persist(seeded)
  return seeded
}

function emit() {
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      state = null
      emit()
    }
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

export function getDemoState(): DemoState {
  if (!state) state = load()
  return state
}

const getServerSnapshot = () => null

export function setDemoState(updater: (current: DemoState) => DemoState) {
  state = updater(getDemoState())
  persist(state)
  emit()
}

export function resetDemoState() {
  state = createSeedState()
  persist(state)
  emit()
}

/** Returns `null` during server render / hydration, then the persisted demo state. */
export function useDemoState(): DemoState | null {
  return useSyncExternalStore(subscribe, getDemoState, getServerSnapshot)
}
