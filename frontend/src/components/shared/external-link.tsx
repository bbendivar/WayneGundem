import type { ComponentProps } from 'react'

/** Dış bağlantı. Akıştan gelen http(s) dışı adresler bağlantı yapılmaz. */
export function ExternalLink({ href, children, ...props }: ComponentProps<'a'>) {
  if (!href || !/^https?:\/\//i.test(href)) return <span {...props}>{children}</span>
  return (
    <a {...props} href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}
