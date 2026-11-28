import { FileText, Sparkles, UserRound } from 'lucide-react'
import type { Origin } from '../state/reducer'
import { EvidenceTag } from './EvidenceTag'

const LABEL: Record<Origin, string> = { resume: 'From resume', ai: 'AI-suggested, accepted by you', student: 'Added or edited by you' }
const ICON = { resume: FileText, ai: Sparkles, student: UserRound }

export function OriginTag({ origin }: { origin: Origin | undefined }) {
  if (!origin) return null
  return <EvidenceTag kind={origin === 'resume' ? 'resume' : origin === 'ai' ? 'ai-accepted' : 'student'} compact />
}

/** Compact marker for chips, with the full label available to assistive tech and on hover. */
export function OriginDot({ origin }: { origin: Origin | undefined }) {
  if (!origin) return null
  const Icon = ICON[origin]
  return (
    <span className={`origin-dot origin-dot--${origin}`} title={LABEL[origin]}>
      <Icon size={11} strokeWidth={2.2} aria-hidden="true" />
      <span className="visually-hidden">{LABEL[origin]}: </span>
    </span>
  )
}

export function OriginLegend() {
  return (
    <ul className="origin-legend" aria-label="Label meanings">
      {(['resume', 'ai', 'student'] as Origin[]).map((origin) => (
        <li key={origin}>
          <OriginDot origin={origin} />
          <span aria-hidden="true">{LABEL[origin]}</span>
        </li>
      ))}
    </ul>
  )
}
