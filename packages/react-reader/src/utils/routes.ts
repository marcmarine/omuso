import { isPathWithin, type Manifest } from 'omuso'

/**
 * The path of the cover, which is not a section of the document.
 */
export const COVER_PATH = '0'

/**
 * Returns the slug for a section path, or `undefined` when the book was
 * parsed with `slugStyle: 'none'` and has no URLs.
 */
export function slugForPath(
	path: string,
	manifest: Manifest,
): string | undefined {
	if (manifest.slugStyle === 'none') return undefined
	if (path === COVER_PATH) return '/'
	return manifest.slugs[path]
}

/**
 * The URL hash for a section shown within a page: the section's slug
 * relative to the page's (`/cap` and `/cap/grupo/hija` → `#grupo/hija`).
 * Empty when the anchor doesn't lie within the page or there are no slugs.
 */
export function hashForAnchor(
	path: string,
	anchor: string | undefined,
	manifest: Manifest,
): string {
	if (!anchor || !isAnchorWithin(anchor, path)) return ''

	const pageSlug = slugForPath(path, manifest)
	const anchorSlug = slugForPath(anchor, manifest)
	if (!pageSlug || !anchorSlug?.startsWith(`${pageSlug}/`)) return ''

	return `#${anchorSlug.slice(pageSlug.length + 1)}`
}

/**
 * The section a URL hash points to within a page; undoes `hashForAnchor`.
 */
export function anchorForHash(
	path: string,
	hash: string,
	manifest: Manifest,
): string | undefined {
	const fragment = hash.replace(/^#/, '')
	const pageSlug = slugForPath(path, manifest)
	if (!fragment || !pageSlug || path === COVER_PATH) return undefined

	const slug = `${pageSlug}/${fragment}`
	let anchor = manifest.pathBySlug[slug]
	if (anchor === undefined) {
		try {
			anchor = manifest.pathBySlug[decodeURIComponent(slug)]
		} catch {
			return undefined
		}
	}
	return anchor !== undefined && isAnchorWithin(anchor, path)
		? anchor
		: undefined
}

/**
 * Whether `anchor` can be an anchor of the page at `path`: one of its
 * subsections, at any depth.
 */
export function isAnchorWithin(anchor: string, path: string): boolean {
	return path !== COVER_PATH && anchor !== path && isPathWithin(anchor, path)
}

export function normalizeBasePath(basePath?: string): string {
	if (!basePath) return ''

	const trimmed = basePath.trim()
	if (!trimmed || trimmed === '/') return ''

	const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
	const normalized = withLeadingSlash.replace(/\/+$/, '')

	return normalized === '/' ? '' : normalized
}

function normalizePathname(pathname: string): string {
	if (!pathname) return '/'

	const withLeadingSlash = pathname.startsWith('/') ? pathname : `/${pathname}`

	if (withLeadingSlash.length > 1) {
		return withLeadingSlash.replace(/\/+$/, '')
	}

	return withLeadingSlash
}

export function prependBasePath(pathname: string, basePath: string): string {
	const normalizedPathname = normalizePathname(pathname)
	if (!basePath) return normalizedPathname

	if (normalizedPathname === '/') return basePath
	return `${basePath}${normalizedPathname}`
}

export function stripBasePath(
	pathname: string,
	basePath: string,
): string | undefined {
	const normalizedPathname = normalizePathname(pathname)
	if (!basePath) return normalizedPathname

	if (normalizedPathname === basePath) return '/'
	if (normalizedPathname.startsWith(`${basePath}/`)) {
		return normalizedPathname.slice(basePath.length) || '/'
	}

	return undefined
}

export type RouteState = {
	pathname: string
	search: string
	/**
	 * With the leading `#`, or empty.
	 */
	hash: string
}

export function getWindowRoute(): RouteState {
	if (typeof window === 'undefined') {
		return { pathname: '/', search: '', hash: '' }
	}

	return {
		pathname: window.location.pathname || '/',
		search: window.location.search || '',
		hash: window.location.hash || '',
	}
}

export function parseRoute(input?: string | Partial<Location>): RouteState {
	if (typeof input === 'string') {
		if (!input) return { pathname: '/', search: '', hash: '' }

		try {
			const origin =
				typeof window !== 'undefined'
					? window.location.origin
					: 'http://localhost'
			const parsed = new URL(input, origin)
			return {
				pathname: parsed.pathname || '/',
				search: parsed.search || '',
				hash: parsed.hash || '',
			}
		} catch {
			const [beforeHash, ...afterHash] = input.split('#')
			const [rawPathname, ...rest] = (beforeHash ?? '').split('?')
			return {
				pathname: rawPathname || '/',
				search: rest.length > 0 ? `?${rest.join('?')}` : '',
				hash: afterHash.length > 0 ? `#${afterHash.join('#')}` : '',
			}
		}
	}

	const windowRoute = getWindowRoute()

	if (input) {
		return {
			pathname: input.pathname || windowRoute.pathname,
			search: input.search ?? windowRoute.search,
			hash: input.hash ?? windowRoute.hash,
		}
	}

	return windowRoute
}

export function getSearchQuery(route: RouteState): string | undefined {
	return new URLSearchParams(route.search).get('query') || undefined
}
