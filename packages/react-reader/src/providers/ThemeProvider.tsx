import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useSyncExternalStore,
} from 'react'
import {
	readNothingStored,
	readStorage,
	storageKey,
	subscribeStorage,
	writeStorage,
} from '../utils/storage'

type Theme = 'light' | 'dark'

const STORAGE_KEY = storageKey('theme')
const THEME_ATTRIBUTE = 'data-omuso-theme'
const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)'

function isTheme(value: string | null): value is Theme {
	return value === 'light' || value === 'dark'
}
export type ThemeState = {
	theme: Theme
	toggle: () => void
}

const ThemeContext = createContext<ThemeState | undefined>(undefined)

function subscribeSystemTheme(listener: () => void): () => void {
	const media = window.matchMedia(DARK_SCHEME_QUERY)
	media.addEventListener('change', listener)
	return () => media.removeEventListener('change', listener)
}

const readSystemTheme = (): Theme =>
	window.matchMedia(DARK_SCHEME_QUERY).matches ? 'dark' : 'light'

// The server can't know the system theme: it renders light, and so does
// the hydrating client, so their markup matches.
const readServerTheme = (): Theme => 'light'

const readStoredTheme = () => readStorage(STORAGE_KEY)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
	// Only set when the user picks a theme; until then we follow the system.
	const savedTheme = useSyncExternalStore(
		subscribeStorage,
		readStoredTheme,
		readNothingStored,
	)
	const systemTheme = useSyncExternalStore(
		subscribeSystemTheme,
		readSystemTheme,
		readServerTheme,
	)
	const theme = isTheme(savedTheme) ? savedTheme : systemTheme

	useEffect(() => {
		if (typeof window !== 'undefined') {
			document.documentElement.setAttribute(THEME_ATTRIBUTE, theme)
		}
	}, [theme])

	const toggle = useCallback(() => {
		writeStorage(STORAGE_KEY, theme === 'light' ? 'dark' : 'light')
	}, [theme])

	const value = useMemo(() => ({ theme, toggle }), [theme, toggle])

	return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

/**
 * The color theme: the one the user picked, or the system's until then.
 */
export function useReaderTheme(): ThemeState {
	const context = useContext(ThemeContext)
	if (context === undefined) {
		throw new Error('useReaderTheme must be used within a reader Root')
	}
	return context
}
