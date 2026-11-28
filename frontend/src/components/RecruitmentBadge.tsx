import { CircleCheck, CircleHelp, CircleMinus, MessageCircle } from 'lucide-react'
import { RECRUITMENT_HELP, RECRUITMENT_LABEL } from '../lib/format'
import type { Recruitment } from '../types/api'

const ICON = {
  recruiting_stated: CircleCheck,
  inquiries_welcome: MessageCircle,
  unknown: CircleHelp,
  closed_stated: CircleMinus,
} as const

export function RecruitmentBadge({ status, withHelp }: { status: Recruitment; withHelp?: boolean }) {
  const Icon = ICON[status]
  return (
    <span className={`status-badge status-badge--${status.replace('_', '-')}`} title={withHelp ? undefined : RECRUITMENT_HELP[status]}>
      <Icon size={14} strokeWidth={2} aria-hidden="true" />
      {RECRUITMENT_LABEL[status]}
    </span>
  )
}
