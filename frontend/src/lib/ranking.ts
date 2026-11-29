import type { Priorities } from '../state/reducer'
import type { Candidate } from '../types/api'

const WEIGHT = [0.5, 1, 2]

/**
 * Orders candidates by the student's chosen priorities. Used for ordering only.
 */
export function orderCandidates(candidates: Candidate[], priorities: Priorities): Candidate[] {
  const scored = candidates.map((cand, index) => {
    const interest =
      (cand.fitLevel === 'strong' ? 2 : cand.fitLevel === 'partial' ? 1 : 0) +
      cand.fitReasons.filter((r) => r.interestTerms.length).length * 0.5
    const skills =
      cand.fitReasons.filter((r) => r.experienceIds.length).length +
      (cand.contributions ?? []).filter((c) => c.experienceIds.length || c.skills.length).length * 0.5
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

/** Plain-language evidence counts for expanded views. */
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

export interface MatchPart {
  key: 'overlap' | 'experience' | 'students' | 'depth'
  label: string
  points: number
  max: number
  note: string
}

export interface MatchScore {
  total: number
  parts: MatchPart[]
}

function clamp(n: number, max: number): number {
  return Math.max(0, Math.min(max, Math.round(n)))
}

/**
 * Transparent 0–100 research-fit score from sourced signals.
 * Not an admission probability; recruitment status is excluded on purpose.
 */
export function matchScore(cand: Candidate): MatchScore {
  const linked = new Set(cand.fitReasons.flatMap((r) => r.experienceIds)).size
  const interestHits = cand.fitReasons.filter((r) => r.interestTerms.length).length
  const pubs = cand.publications?.length ?? 0
  const students = cand.studentEvidence?.length ?? 0
  const sources = cand.sources.length

  const overlapMax = 40
  const overlapBase = cand.fitLevel === 'strong' ? 32 : cand.fitLevel === 'partial' ? 18 : 6
  const overlap = clamp(overlapBase + Math.min(interestHits, 3) * 2, overlapMax)

  const experienceMax = 25
  const experience = clamp(linked === 0 ? 4 : 12 + Math.min(linked, 3) * 4, experienceMax)

  const studentsMax = 20
  const studentsPts = clamp(students === 0 ? 0 : 8 + Math.min(students, 3) * 4, studentsMax)

  const depthMax = 15
  const depth = clamp((pubs ? Math.min(pubs, 3) * 3 : 0) + (sources ? Math.min(sources, 3) * 2 : 0), depthMax)

  const parts: MatchPart[] = [
    {
      key: 'overlap',
      label: 'Research overlap',
      points: overlap,
      max: overlapMax,
      note: cand.fitLevel === 'strong' ? 'Clear topic fit' : cand.fitLevel === 'partial' ? 'Partial topic fit' : 'Thin topic evidence',
    },
    {
      key: 'experience',
      label: 'Your experience',
      points: experience,
      max: experienceMax,
      note: linked ? `${linked} linked` : 'Interests only',
    },
    {
      key: 'students',
      label: 'Student work',
      points: studentsPts,
      max: studentsMax,
      note: students ? `${students} verified` : 'None verified',
    },
    {
      key: 'depth',
      label: 'Sources',
      points: depth,
      max: depthMax,
      note: `${sources} source${sources === 1 ? '' : 's'} · ${pubs} pub${pubs === 1 ? '' : 's'}`,
    },
  ]

  return { total: parts.reduce((sum, part) => sum + part.points, 0), parts }
}
