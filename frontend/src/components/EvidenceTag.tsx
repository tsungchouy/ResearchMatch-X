import { CircleDashed, FileText, FlaskConical, ShieldCheck, Sparkles, UserRound } from 'lucide-react'
import type { EvidenceKind } from '../lib/format'

const CONFIG: Record<EvidenceKind, { label: string; icon: typeof ShieldCheck; tone: string }> = {
  verified: { label: 'Verified source', icon: ShieldCheck, tone: 'verified' },
  sample: { label: 'Sample source', icon: FlaskConical, tone: 'sample' },
  ai: { label: 'AI interpretation', icon: Sparkles, tone: 'ai' },
  unavailable: { label: 'Information unavailable', icon: CircleDashed, tone: 'muted' },
  resume: { label: 'From resume', icon: FileText, tone: 'neutral' },
  student: { label: 'Added by you', icon: UserRound, tone: 'student' },
  'ai-suggested': { label: 'AI-suggested', icon: Sparkles, tone: 'ai' },
  'ai-accepted': { label: 'AI-suggested · accepted by you', icon: Sparkles, tone: 'ai' },
}

export function EvidenceTag({ kind, label, compact }: { kind: EvidenceKind; label?: string; compact?: boolean }) {
  const { label: fallback, icon: Icon, tone } = CONFIG[kind]
  return (
    <span className={`evidence-tag evidence-tag--${tone}${compact ? ' evidence-tag--compact' : ''}`}>
      <Icon size={12} strokeWidth={2} aria-hidden="true" />
      {label ?? fallback}
    </span>
  )
}