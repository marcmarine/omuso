import type * as omuso from 'omuso'
import { highlightMatches } from '../utils/dom'
import { useContentComponents } from './ContentComponents'

export function CodeNode({
	code,
	query,
}: {
	code: omuso.Code
	query?: string
}) {
	const { code: Code } = useContentComponents()

	return <Code code={code}>{highlightMatches(code.value, query)}</Code>
}
