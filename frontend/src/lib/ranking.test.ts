import { describe, expect, it } from 'vitest'
import { sampleCandidates } from '../fixtures/demo'
import { matchScore } from './ranking'

const candidates = sampleCandidates('alex', ['cmu', 'stanford', 'uw'], ['demo-exp-alex-1'], '2026-10-17T00:00:00Z')

describe('matchScore', () => {
  it('scores higher when overlap, experience, and student evidence are present', () => {
    const rich = candidates.find((c) => (c.studentEvidence?.length ?? 0) > 0 && c.fitLevel === 'strong')!
    const thin = candidates.find((c) => (c.studentEvidence?.length ?? 0) === 0)!
    expect(matchScore(rich).total).toBeGreaterThan(matchScore(thin).total)
    expect(matchScore(rich).parts).toHaveLength(4)
    expect(matchScore(rich).parts.reduce((sum, part) => sum + part.points, 0)).toBe(matchScore(rich).total)
  })

  it('stays within 0–100 and excludes recruitment from the parts list', () => {
    for (const cand of candidates) {
      const score = matchScore(cand)
      expect(score.total).toBeGreaterThanOrEqual(0)
      expect(score.total).toBeLessThanOrEqual(100)
      expect(score.parts.every((part) => part.key !== ('recruitment' as never))).toBe(true)
    }
  })
})
