import type { Manifest } from 'omuso'
import { resolveLanguage, sectionLevel } from '.'
import {
	anchorForHash,
	COVER_PATH,
	getSearchQuery,
	parseRoute,
	type RouteState,
	stripBasePath,
} from './routes'
import { storageKey } from './storage'

const LOCATION_STORAGE_KEY = storageKey('location')

export type ReaderLocation = {
	language: string
	path: string
	/**
	 * A section within the page to scroll to.
	 */
	anchor?: string
}

function readStoredLocation(
	defaultLanguage: string | undefined,
	availableLanguages: string[],
): ReaderLocation {
	const fallback = {
		language: resolveLanguage([defaultLanguage], availableLanguages),
		path: COVER_PATH,
	}

	if (typeof window === 'undefined') return fallback

	try {
		const raw = window.localStorage.getItem(LOCATION_STORAGE_KEY)
		if (!raw) return fallback

		const parsed = JSON.parse(raw) as Partial<ReaderLocation>
		if (
			typeof parsed?.language === 'string' &&
			typeof parsed?.path === 'string'
		) {
			return {
				language: resolveLanguage(
					[parsed.language, defaultLanguage],
					availableLanguages,
				),
				path: parsed.path,
			}
		}
	} catch {
		// ignore malformed storage
	}

	return fallback
}

/**
 * Stores the page only: the anchor is where the reader was sent, not where
 * they stopped reading.
 */
export function writeStoredLocation({ language, path }: ReaderLocation) {
	if (typeof window === 'undefined') return
	window.localStorage.setItem(
		LOCATION_STORAGE_KEY,
		JSON.stringify({ language, path }),
	)
}

export function isSameLocation(a: ReaderLocation, b: ReaderLocation) {
	return a.language === b.language && a.path === b.path && a.anchor === b.anchor
}

/**
 * Sections deeper than `maxPageDepth` have no page of their own: they open
 * at their ancestor's page, scrolled to them (or to the anchor they had).
 * Returns the same object when the location already is a page.
 */
export function toPageLocation(
	location: ReaderLocation,
	maxPageDepth: number,
): ReaderLocation {
	const { path, anchor } = location
	if (path === COVER_PATH || sectionLevel(path) <= maxPageDepth) {
		return location
	}

	return {
		...location,
		path: path.split('.').slice(0, maxPageDepth).join('.'),
		anchor: anchor ?? path,
	}
}

function withAnchor(
	location: ReaderLocation,
	hash: string,
	manifestMap: Record<string, Manifest>,
): ReaderLocation {
	const manifest = manifestMap[location.language]
	const anchor = manifest && anchorForHash(location.path, hash, manifest)
	return anchor ? { ...location, anchor } : location
}

function resolvePathInLanguage(
	pathname: string,
	language: string,
	manifestMap: Record<string, Manifest>,
): string | undefined {
	const manifest = manifestMap[language]
	if (!manifest?.pathBySlug) return undefined

	const directMatch = manifest.pathBySlug[pathname]
	if (directMatch !== undefined) return directMatch

	try {
		const decodedPathname = decodeURIComponent(pathname)
		if (decodedPathname === pathname) return undefined
		return manifest.pathBySlug[decodedPathname]
	} catch {
		return undefined
	}
}

export function resolveReaderLocation(
	route: RouteState,
	preferredLanguage: string,
	availableLanguages: string[],
	manifestMap: Record<string, Manifest>,
): ReaderLocation | undefined {
	const pathname = route.pathname || '/'
	if (pathname === '/') {
		return { language: preferredLanguage, path: COVER_PATH }
	}

	const preferredPath = resolvePathInLanguage(
		pathname,
		preferredLanguage,
		manifestMap,
	)
	if (preferredPath !== undefined) {
		return withAnchor(
			{ language: preferredLanguage, path: preferredPath },
			route.hash,
			manifestMap,
		)
	}

	for (const language of availableLanguages) {
		if (language === preferredLanguage) continue
		const path = resolvePathInLanguage(pathname, language, manifestMap)
		if (path !== undefined) {
			return withAnchor({ language, path }, route.hash, manifestMap)
		}
	}

	return undefined
}

/**
 * The reader route for the initial location, or `undefined` when it lies
 * outside `basePath`.
 */
function getInitialRoute(
	externalLocation: Partial<Location> | undefined,
	basePath: string,
): RouteState | undefined {
	const publicRoute = parseRoute(externalLocation)
	const routePathname = stripBasePath(publicRoute.pathname, basePath)

	return routePathname === undefined
		? undefined
		: { ...publicRoute, pathname: routePathname }
}

/**
 * Without `useStorage`, it ignores the stored location, as the server does,
 * so the first render can match server-rendered markup.
 */
export function getInitialLocation(
	externalLocation: Partial<Location> | undefined,
	basePath: string,
	defaultLanguage: string | undefined,
	availableLanguages: string[],
	manifestMap: Record<string, Manifest>,
	useStorage = true,
): ReaderLocation {
	const route = getInitialRoute(externalLocation, basePath)
	const storedLocation = useStorage
		? readStoredLocation(defaultLanguage, availableLanguages)
		: {
				language: resolveLanguage([defaultLanguage], availableLanguages),
				path: COVER_PATH,
			}

	return (
		(route
			? resolveReaderLocation(
					route,
					storedLocation.language,
					availableLanguages,
					manifestMap,
				)
			: undefined) ?? storedLocation
	)
}

export function getInitialSearchQuery(
	externalLocation: Partial<Location> | undefined,
	basePath: string,
): string | undefined {
	const route = getInitialRoute(externalLocation, basePath)
	return route ? getSearchQuery(route) : undefined
}
