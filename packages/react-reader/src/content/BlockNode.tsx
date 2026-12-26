import type { ContentBlock } from '../utils'
import { CodeNode } from './CodeNode'
import { ParagraphNode } from './ParagraphNode'

export function BlockNode({
	block,
	query,
}: {
	block: ContentBlock
	query?: string
}) {
	if (block.type === 'code') return <CodeNode code={block} query={query} />

	return <ParagraphNode paragraph={block} query={query} />
}
