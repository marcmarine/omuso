import { parse } from '../parser'
import type { Root } from '../parser/types'
import { buildManifest } from './manifest'
import { buildSearchState } from './search'
import { findFirstSection, generateReadingSession } from './session'
import type {
	BookContext,
	BookContextConfig,
	Manifest,
	SearchOptions,
	SearchState,
	SectionReference,
	SessionOptions,
} from './types'

/**
 * Defines a property computed on first read, and a plain value from then on.
 */
function defineLazy<T>(
	target: Record<string, T>,
	key: string,
	compute: () => T,
): void {
	Object.defineProperty(target, key, {
		enumerable: true,
		configurable: true,
		get() {
			const value = compute()
			Object.defineProperty(target, key, {
				value,
				enumerable: true,
				configurable: true,
				writable: true,
			})
			return value
		},
	})
}

/**
 * Creates an isolated book context from `config`. State lives in a closure,
 * so methods work when destructured (`const { session } = ctx`) and each
 * instance is independent from the others.
 *
 * Without `config` it returns an empty context to be filled with the
 * deprecated `init()`.
 */
export const createContext = (config?: BookContextConfig): BookContext => {
	const state = {
		roots: {} as Record<string, Root>,
		manifests: {} as Record<string, Manifest>,
		maxNavigationDepth: Infinity as number | undefined,
		languages: [] as Array<string>,
		omittedPaths: [] as Array<string>,
	}

	const init = (config: BookContextConfig): BookContext => {
		const markdowns = config.markdowns
		const slugStyle = config.slugStyle ?? 'kebab'
		state.languages = Object.keys(markdowns)
		state.maxNavigationDepth =
			config.maxNavigationDepth ?? state.maxNavigationDepth
		state.omittedPaths = config.omitPaths ?? state.omittedPaths
		state.roots = {}
		state.manifests = {}

		// Captured so a later `init` doesn't affect languages not parsed yet.
		const { roots, manifests, omittedPaths } = state

		for (const lang of state.languages) {
			const markdown = markdowns[lang] as string

			defineLazy(roots, lang, () => parse(markdown, { slugStyle }))
			defineLazy(manifests, lang, () =>
				buildManifest(roots[lang] as Root, omittedPaths, slugStyle),
			)
		}

		return ctx
	}

	const manifest = (lang: string): Manifest => {
		return state.manifests[lang] as Manifest
	}

	const session = (
		path: string,
		query: string = '',
		lang: string,
		options?: SessionOptions,
	) => {
		const root = state.roots[lang] as Root
		const manifest = state.manifests[lang] as Manifest

		return generateReadingSession(
			root.content,
			manifest,
			path,
			query,
			lang,
			state.maxNavigationDepth,
			state.omittedPaths,
			options?.filter,
		)
	}

	const search = (
		query: string = '',
		lang: string,
		options?: SearchOptions,
	): SearchState => {
		const root = state.roots[lang] as Root

		return buildSearchState(
			root.content,
			query,
			state.omittedPaths,
			options?.filter,
		)
	}

	const firstSection = (
		lang: string,
		options?: SessionOptions,
	): SectionReference | null =>
		findFirstSection(
			state.manifests[lang] as Manifest,
			state.maxNavigationDepth,
			state.omittedPaths,
			options?.filter,
		)

	const ctx: BookContext = {
		get roots() {
			return state.roots
		},
		get manifests() {
			return state.manifests
		},
		get maxNavigationDepth() {
			return state.maxNavigationDepth
		},
		get languages() {
			return state.languages
		},
		get omittedPaths() {
			return state.omittedPaths
		},
		init,
		manifest,
		session,
		search,
		firstSection,
	}

	if (config) init(config)

	return ctx
}

/**
 * Shared singleton context.
 *
 * @deprecated Its state is shared by every module in the process, so two
 * books loaded with it overwrite each other. Use `createContext(config)`
 * instead.
 */
export const context = createContext()
