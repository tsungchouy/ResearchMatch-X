import type { ReactNode, Ref } from 'react'

interface PageHeaderProps {
  eyebrow?: string
  title: string
  headingRef?: Ref<HTMLHeadingElement>
  lede?: ReactNode
  actions?: ReactNode
}

export function PageHeader({ eyebrow, title, headingRef, lede, actions }: PageHeaderProps) {
  return (
    <header className="page-header">
      <div className="page-header__text">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 ref={headingRef} tabIndex={-1} className="page-title">
          {title}
        </h1>
        {lede && <div className="page-lede">{lede}</div>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  )
}
