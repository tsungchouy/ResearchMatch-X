import { describe, expect, it } from 'vitest'
import { presetProfile, sampleCandidates } from '../fixtures/demo'
import { buildDraftFromNotes, buildOutline, checkReferences, findGenericLanguage } from './writing'

const profile = presetProfile('alex', 'p')
const candidate = sampleCandidates('alex', ['cmu', 'stanford', 'uw'], [], '2026-10-17T00:00:00Z').find((c) => c.publications?.length)!
const motivation = { interest: 'how readers judge summaries', connection: '', contribute: 'learn study design.', question: 'can undergraduates help' }

describe('buildOutline', () => {
  it('keeps the student’s wording under labeled scaffold sections', () => {
    const outline = buildOutline({ profile, candidate, motivation, experiences: [], topics: [], signature: 'Alex' })
    expect(outline).toContain('What draws me to this research:\nHow readers judge summaries.')
    expect(outline).toContain('What I hope to learn or contribute:\nLearn study design.')
    expect(outline).toContain('My question:\nCan undergraduates help?')
  })

  it('leaves bracketed prompts for empty notes instead of inventing text', () => {
    const outline = buildOutline({ profile, candidate, motivation, experiences: [], topics: [], signature: 'Alex' })
    expect(outline).toMatch(/How this connects to my background:\n\[How does it connect to your experience or goals\?\]/)
  })
})

describe('buildDraftFromNotes', () => {
  it('turns filled notes into a continuous email body', () => {
    const draft = buildDraftFromNotes({
      profile,
      candidate,
      motivation: {
        interest: 'how readers judge summaries',
        connection: 'my class project had the same issue',
        contribute: 'learn study design',
        question: 'can undergraduates help',
      },
      experiences: [],
      topics: [candidate.publications![0]!.title],
      signature: 'Alex',
      readTitles: [candidate.publications![0]!.title],
    })
    expect(draft.body).toContain('Dear')
    expect(draft.body).toContain('How readers judge summaries.')
    expect(draft.body).toContain('My class project had the same issue.')
    expect(draft.body).not.toContain('What draws me to this research:')
  })
})

describe('writing checks', () => {
  it('points at generic phrases in the student’s own text without rewriting them', () => {
    const findings = findGenericLanguage('I hope this email finds you well. I am passionate about AI.')
    expect(findings.map((f) => f.original)).toEqual(['I hope this email finds you well', 'passionate about'])
    expect(findings.every((f) => f.replacement === null)).toBe(true)
  })

  it('warns when the email claims reading a paper the student did not mark as read', () => {
    const pub = candidate.publications![0]
    const text = `I read “${pub.title}” last week.`
    expect(checkReferences(text, candidate, []).some((f) => f.tone === 'warning' && /haven’t marked it as read/.test(f.reason))).toBe(true)
    expect(checkReferences(text, candidate, [pub.id]).some((f) => f.tone === 'warning')).toBe(false)
  })

  it('flags quoted titles that are not in the sources', () => {
    const findings = checkReferences('Your paper “A Completely Invented Title About Things” was great.', candidate, [])
    expect(findings.some((f) => /isn’t in the sources/.test(f.reason))).toBe(true)
  })
})
