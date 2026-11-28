import type { Priorities } from '../state/reducer'
import type { Candidate } from '../types/api'

const WEIGHT = [0.5, 1, 2]

/**
 * Orders candidates by the student's chosen priorities. The weighted sum is used for ordering only and is
 * never shown: it counts documented signals, it is not a probability or a match percentage.
 */
export function orderCandidates(candidates: Candidate[], priorities: Priorities): Candidate[] {
  const scored = candidates.map((cand, index) => {
    const interest = (cand.fitLevel === 'strong' ? 2 : cand.fitLevel === 'partial' ? 1 : 0) + cand.fitReasons.filter((r) => r.interestTerms.length).length * 0.5
    const skills =
      cand.fitReasons.filter((r) => r.experienceIds.length).length + (cand.contributions ?? []).filter((c) => c.experienceIds.length || c.skills.length).length * 0.5
    const students = Math.min(cand.studentEvidence?.length ?? 0, 3)
    const value = interest * WEIGHT[priorities.interests] + skills * WEIGHT[priorities.skills] + students * WEIGHT[priorities.students]
    return { cand, index, value }
  })
  return scored.sort((a, b) => b.value - a.value || a.index - b.index).map(({ cand }) => cand)
}

export interface Signal {
  label: string
  present: boolean
}

/** Plain-language evidence counts shown on cards instead of a score. */
export function evidenceSignals(cand: Candidate): Signal[] {
  const pubs = cand.publications?.length ?? 0
  const students = cand.studentEvidence?.length ?? 0
  const linked = new Set(cand.fitReasons.flatMap((r) => r.experienceIds)).size
  return [
    { label: linked ? `Linked to ${linked} of your experience${linked === 1 ? '' : 's'}` : 'Linked to your interests only', present: linked > 0 },
    { label: pubs ? `${pubs} relevant publication${pubs === 1 ? '' : 's'}` : 'No publications in sources', present: pubs > 0 },
    { label: students ? `${students} student-involvement record${students === 1 ? '' : 's'}` : 'No verified student involvement', present: students > 0 },
  ]
}
