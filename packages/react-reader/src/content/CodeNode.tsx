import type * as omuso from 'omuso'
import { highlightMatches } from '../utils/dom'
import { CodeElement } from './CodeElement'

export function CodeNode({
	code,
	query,
}: {
	code: omuso.Code
	query?: string
}) {
	return (
		<CodeElement
			language={code.language}
			value={highlightMatches(code.value, query)}
		/>
	)
}
