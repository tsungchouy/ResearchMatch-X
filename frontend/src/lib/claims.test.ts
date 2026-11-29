import { describe, expect, it } from 'vitest'
import { sampleCandidates } from '../fixtures/demo'
import { findDraftClaims, unresolvedChecks } from './claims'

const candidate = sampleCandidates('alex', ['cmu'], [], '2026-10-17T00:00:00Z').find((c) => c.publications?.length)!

describe('findDraftClaims', () => {
  it('flags reading claims when the paper was not marked as read', () => {
    const title = candidate.publications![0].title
    const claims = findDraftClaims(`I read “${title}” last week.`, candidate, { readTitles: [], discussTitles: [title] })
    expect(claims.some((claim) => claim.tone === 'check' && /read/i.test(claim.reason))).toBe(true)
  })

  it('flags placeholders and opening assumptions', () => {
    const claims = findDraftClaims('I hope to join your open position.\n\n[Add your question.]', candidate, {
      readTitles: [],
      discussTitles: [],
    })
    expect(claims.some((claim) => claim.span.includes('open position') || /opening/i.test(claim.reason))).toBe(true)
    expect(claims.some((claim) => claim.span.includes('[Add your question.]'))).toBe(true)
  })

  it('treats verified ids as resolved', () => {
    const claims = findDraftClaims('I read something.\n[gap]', candidate, { readTitles: [], discussTitles: [] })
    const first = claims[0]
    expect(unresolvedChecks(claims, new Set([first.id])).every((claim) => claim.id !== first.id)).toBe(true)
  })
})
