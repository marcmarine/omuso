import { useEffect, useRef } from 'react'
import { useReader } from '../providers/BookContextProvider'
import Content from './Content'
import Cover from './Cover'

export default function Page({ children }: { children?: React.ReactNode }) {
	const { session, anchor } = useReader().state
	const path = session.currentSection?.path
	const ref = useRef<HTMLDivElement>(null)

	// On every page or anchor change, scroll to the anchor's section, or
	// back to the top when there is none or it isn't rendered (e.g. a page
	// that lists its subsections instead of showing them). The section's
	// `scroll-margin-top` leaves room above it, as with native anchors.
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs on page change
	useEffect(() => {
		const page = ref.current
		if (!page) return

		// Section paths are digits and dots, so they are safe in a selector.
		const target = anchor && page.querySelector(`[id="${anchor}"]`)
		const top = target
			? target.getBoundingClientRect().top -
				page.getBoundingClientRect().top +
				page.scrollTop -
				(Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0)
			: 0
		page.scrollTo({ top })
	}, [path, anchor])

	return (
		<div ref={ref} className="om-page">
			{children ?? (
				<>
					<Cover />
					<Content />
				</>
			)}
		</div>
	)
}
