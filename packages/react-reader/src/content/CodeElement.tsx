import type React from 'react'
import { classes } from '../utils'

export function CodeElement({
	value,
	language,
	className,
	...rest
}: {
	value: string | React.ReactNode
	language?: string
	className?: string
} & React.HTMLAttributes<HTMLPreElement>) {
	return (
		<pre {...rest} className={classes('om-code', className)}>
			<code className={language && `language-${language}`}>{value}</code>
		</pre>
	)
}
