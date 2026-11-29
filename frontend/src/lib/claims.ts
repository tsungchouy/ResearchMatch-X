import type { Candidate, DraftRequest } from '../types/api'

export type ClaimTone = 'ok' | 'check'

export interface DraftClaim {
  id: string
  tone: ClaimTone
  span: string
  reason: string
}

const READ_CLAIM = /\b(I (have )?read|after reading|I enjoyed reading)\b/i
const OPENING_CLAIM = /\b(your (open|available) (position|role)s?|you are (currently )?(recruiting|hiring)|the (open )?position in your lab)\b/i
const BRACKET = /\[[^\]]{3,120}\]/g

/** Flags draft spans the student should verify before sending. */
export function findDraftClaims(body: string, candidate: Candidate, request: Pick<DraftRequest, 'readTitles' | 'discussTitles'>): DraftClaim[] {
  const claims: DraftClaim[] = []
  let n = 0
  const id = (prefix: string) => `${prefix}-${++n}`

  const readSet = new Set(request.readTitles.map((t) => t.toLowerCase()))
  for (const title of request.discussTitles) {
    if (body.includes(title) && READ_CLAIM.test(body) && !readSet.has(title.toLowerCase())) {
      claims.push({
        id: id('read'),
        tone: 'check',
        span: title,
        reason: 'Draft implies you read this. Confirm, or remove the claim.',
      })
    }
  }

  if (READ_CLAIM.test(body) && request.readTitles.length === 0) {
    const match = body.match(READ_CLAIM)
    claims.push({
      id: id('read'),
      tone: 'check',
      span: match?.[0] ?? 'I read',
      reason: 'Reading claim with nothing marked as read.',
    })
  }

  const opening = body.match(OPENING_CLAIM)
  if (opening && candidate.recruitment !== 'recruiting_stated') {
    claims.push({
      id: id('open'),
      tone: 'check',
      span: opening[0],
      reason: 'Sources don’t confirm an opening.',
    })
  }

  for (const match of body.matchAll(BRACKET)) {
    claims.push({
      id: id('gap'),
      tone: 'check',
      span: match[0],
      reason: 'Fill or delete this placeholder.',
    })
  }

  const contrib = (candidate.contributions ?? [])[0]
  if (contrib?.area && body.toLowerCase().includes(contrib.area.toLowerCase())) {
    claims.push({
      id: id('ai'),
      tone: 'check',
      span: contrib.area,
      reason: 'AI-suggested contribution — check it matches what you can do.',
    })
  }

  // Deduplicate by span+reason
  const seen = new Set<string>()
  return claims.filter((claim) => {
    const key = `${claim.span}::${claim.reason}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export function unresolvedChecks(claims: DraftClaim[], verified: Set<string>): DraftClaim[] {
  return claims.filter((claim) => claim.tone === 'check' && !verified.has(claim.id))
}
