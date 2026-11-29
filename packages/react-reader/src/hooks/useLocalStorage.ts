import React from 'react'
import {
	readNothingStored,
	readStorage,
	storageKey,
	subscribeStorage,
	writeStorage,
} from '../utils/storage'

function parse<T>(raw: string | null, fallback: T): T {
	if (raw === null) return fallback
	try {
		return JSON.parse(raw) as T
	} catch {
		return fallback
	}
}

function useLocalStorage<T>(
	name: string,
	initialValue: T,
): [T, (value: T) => void] {
	const key = storageKey(name)
	const raw = React.useSyncExternalStore(
		subscribeStorage,
		() => readStorage(key),
		readNothingStored,
	)
	// `initialValue` may be a new object on every render (e.g. `{}`): only
	// the stored text decides the value.
	// biome-ignore lint/correctness/useExhaustiveDependencies: keyed on the stored text
	const value = React.useMemo(() => parse(raw, initialValue), [raw])

	const setValue = React.useCallback(
		(nextValue: T) => writeStorage(key, JSON.stringify(nextValue)),
		[key],
	)

	return [value, setValue]
}

export default useLocalStorage
