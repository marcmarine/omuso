/**
 * Namespaces a local-storage key so the reader does not clash with the
 * host site.
 */
export function storageKey(name: string): string {
	return `omuso:${name}`
}

// What the reader stored, read through `useSyncExternalStore`: the server
// and the hydrating client both see nothing stored, so their markup
// matches, and the stored values apply right after hydration.
const listeners = new Set<() => void>()
// Keeps values when `localStorage` is unavailable (e.g. blocked), so the
// state still changes for the session.
const memory = new Map<string, string>()

export function subscribeStorage(listener: () => void): () => void {
	listeners.add(listener)
	window.addEventListener('storage', listener)
	return () => {
		listeners.delete(listener)
		window.removeEventListener('storage', listener)
	}
}

export function readStorage(key: string): string | null {
	if (memory.has(key)) return memory.get(key) ?? null
	try {
		return window.localStorage.getItem(key)
	} catch {
		return null
	}
}

export function writeStorage(key: string, value: string) {
	if (readStorage(key) === value) return
	try {
		window.localStorage.setItem(key, value)
		memory.delete(key)
	} catch {
		memory.set(key, value)
	}
	for (const listener of listeners) listener()
}

export const readNothingStored = () => null
