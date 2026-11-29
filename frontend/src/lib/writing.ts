import type { AssistAction, AssistResponse, AssistSuggestion, Candidate, Experience, Motivation, Profile } from '../types/api'
import { greetingFor, RECRUITMENT_LABEL } from './format'

/**
 * Deterministic writing checks. They never rewrite the email; each finding points at the
 * student's own text and explains why it might be worth a second look.
 */

export interface Finding {
  id: string
  tone: 'ok' | 'note' | 'warning'
  original: string | null
  replacement: string | null
  reason: string
}

let counter = 0
function fid(prefix: string): string {
  counter += 1
  return `${prefix}-${counter}`
}

const GENERIC: { pattern: RegExp; reason: string }[] = [
  { pattern: /\bI hope this (e-?mail|message) finds you well\b/i, reason: 'Common opener that adds little. Start with who you are or why you are writing.' },
  { pattern: /\b(deeply |truly |very )?passionate about\b/i, reason: 'Says enthusiasm without showing it. Name the specific question or result that interests you.' },
  { pattern: /\bgroundbreaking|cutting[- ]edge|pioneering|revolutionary\b/i, reason: 'Flattering adjectives read as generic. Mention what the work actually found or built.' },
  { pattern: /\b(your )?esteemed\b/i, reason: 'Overly formal flattery. A plain, specific sentence is more convincing.' },
  { pattern: /\bI have always been (fascinated|interested|intrigued)\b/i, reason: 'Broad claim. Say when or how your interest started, or drop it.' },
  { pattern: /\bI came across your (profile|website|page|work)\b/i, reason: 'Generic. Say which project or paper caught your attention instead.' },
  { pattern: /\b(would be|am) a (great|perfect|ideal|strong) fit\b/i, reason: 'Let the professor judge fit. Describe the relevant experience and let it speak.' },
  { pattern: /\b(truly |very )?inspir(ing|ed by your work)\b/i, reason: 'Vague praise. Point to a specific idea and what it made you think about.' },
  { pattern: /\bI would be (honored|honoured)\b/i, reason: 'Can sound formulaic. A simple, clear request works better.' },
  { pattern: /\bTo whom it may concern|Dear Sir or Madam|Dear Sir\/Madam\b/i, reason: 'Address the professor by name.' },
  { pattern: /\bin today'?s (rapidly )?(evolving|changing) (world|landscape)\b/i, reason: 'Filler phrase often seen in templated writing.' },
  { pattern: /\b(delve|tapestry|leverage my skills|unique opportunity|invaluable experience)\b/i, reason: 'Stock phrasing. Replace it with a concrete detail in your own words.' },
  { pattern: /\bI am writing to express my (strong |keen )?interest\b/i, reason: 'Template opener. Consider leading with the research question that interests you.' },
  { pattern: /\byour (recent |latest )?(research|work) (on|in) (AI|machine learning|this field|this area)\b/i, reason: 'Very broad. Mention a specific project, paper or question.' },
]

export function findGenericLanguage(text: string): Finding[] {
  const findings: Finding[] = []
  for (const { pattern, reason } of GENERIC) {
    const match = text.match(pattern)
    if (match) findings.push({ id: fid('gen'), tone: 'note', original: match[0], replacement: null, reason })
  }
  return findings
}

const READ_CLAIM = /\b(I (have )?read|after reading|I enjoyed reading|reading your)\b/i
const OPENING_CLAIM = /\b(your (open|available) (position|role|spot)s?|the (open )?(position|opening) (in|at) your lab|you are (currently )?(recruiting|hiring)|your (job|position) posting)\b/i

function normalize(value: string): string {
  return value.toLowerCase().replace(/[“”"’']/g, '').replace(/\s+/g, ' ').trim()
}

/** Checks the research references in the email against the sources and the student's own "read" markings. */
export function checkReferences(text: string, candidate: Candidate, readIds: string[]): Finding[] {
  const findings: Finding[] = []
  const lower = normalize(text)
  const publications = candidate.publications ?? []
  const mentioned = publications.filter((pub) => lower.includes(normalize(pub.title)) || lower.includes(normalize(pub.title.split(':')[0])))

  for (const pub of mentioned) {
    const read = readIds.includes(pub.id)
    findings.push({
      id: fid('ref'),
      tone: 'ok',
      original: pub.title,
      replacement: null,
      reason: `Matches a publication in the sources${pub.year ? ` (${pub.year})` : ''}.${read ? ' You marked it as read.' : ''}`,
    })
    if (!read && READ_CLAIM.test(text)) {
      findings.push({
        id: fid('ref'),
        tone: 'warning',
        original: pub.title,
        replacement: null,
        reason: 'Your email suggests you read this, but you haven’t marked it as read. Only say so if it’s true.',
      })
    }
  }

  const quoted = Array.from(text.matchAll(/[“"]([^”"]{12,200})[”"]/g)).map((match) => match[1])
  for (const title of quoted) {
    const known = publications.some((pub) => normalize(pub.title).includes(normalize(title)) || normalize(title).includes(normalize(pub.title)))
    if (!known) {
      findings.push({
        id: fid('ref'),
        tone: 'warning',
        original: title,
        replacement: null,
        reason: 'This quoted title isn’t in the sources we found. Double-check the exact title before sending.',
      })
    }
  }

  if (!mentioned.length && /\byour (recent |latest )?(paper|publication|article|study)\b/i.test(text)) {
    findings.push({
      id: fid('ref'),
      tone: 'note',
      original: text.match(/\byour (recent |latest )?(paper|publication|article|study)\b/i)?.[0] ?? null,
      replacement: null,
      reason: 'Name the paper or project so the professor knows exactly which work you mean.',
    })
  }

  const opening = text.match(OPENING_CLAIM)
  if (opening && candidate.recruitment !== 'recruiting_stated') {
    findings.push({
      id: fid('ref'),
      tone: 'warning',
      original: opening[0],
      replacement: null,
      reason: `The sources don’t confirm an opening (status: ${RECRUITMENT_LABEL[candidate.recruitment].toLowerCase()}). Ask instead of assuming.`,
    })
  }

  if (!findings.length) {
    findings.push({
      id: fid('ref'),
      tone: 'note',
      original: null,
      replacement: null,
      reason: 'No specific publications are mentioned yet. A concrete reference to work you looked at makes the email more personal.',
    })
  }
  return findings
}

export interface OutlineInput {
  profile: Profile
  candidate: Candidate
  motivation: Motivation
  experiences: Experience[]
  topics: string[]
  signature: string
}

/** A scaffold built only from the student's own notes and profile facts. Gaps stay as bracketed prompts. */
/** Capitalizes and punctuates a note without changing its wording. */
function asSentence(text: string, end = '.'): string {
  const trimmed = text.trim()
  if (!trimmed) return ''
  const capitalized = trimmed[0].toUpperCase() + trimmed.slice(1)
  return /[.!?…]$/.test(capitalized) ? capitalized : capitalized + end
}

export function buildOutline({ profile, candidate, motivation, experiences, topics, signature }: OutlineInput): string {
  const role = [profile.degreeYear?.replace(/^BS,?\s*/i, ''), profile.major ? `${profile.major} student` : 'undergraduate student']
    .filter(Boolean)
    .join(' ')
  const intro = `I am ${signature || '[your name]'}, a ${role}${profile.institution ? ` at ${profile.institution}` : ''}.`
  const topicHint = topics.length ? ` (you chose: ${topics.join('; ')})` : ''
  const experienceHint = experiences.length ? ` (e.g. ${experiences.map((exp) => exp.title).join('; ')})` : ''
  // Labeled scaffold from the student’s notes — not a polished email. Gaps stay in [brackets].
  return [
    greetingFor(candidate),
    '',
    intro,
    '',
    'What draws me to this research:',
    asSentence(motivation.interest) || `[What specifically interests you about this research${topicHint}?]`,
    '',
    'How this connects to my background:',
    asSentence(motivation.connection) || `[How does it connect to your experience or goals${experienceHint}?]`,
    '',
    'What I hope to learn or contribute:',
    asSentence(motivation.contribute) || '[What would you like to learn or contribute?]',
    '',
    'My question:',
    asSentence(motivation.question, '?') || '[Your clear, respectful request or question]',
    '',
    'Thank you for your time.',
    '',
    'Best regards,',
    signature || '[Your name]',
  ].join('\n')
}

export interface LocalDraftInput extends OutlineInput {
  readTitles?: string[]
  availability?: string
}

/**
 * Turns the student’s notes into a full first draft locally (no server).
 * Used for Demo and when the Live session has expired.
 */
export function buildDraftFromNotes({
  profile,
  candidate,
  motivation,
  experiences,
  topics,
  signature,
  readTitles = [],
  availability = '',
}: LocalDraftInput): { subject: string; body: string } {
  const role = [profile.degreeYear?.replace(/^BS,?\s*/i, ''), profile.major ? `${profile.major} student` : 'undergraduate student']
    .filter(Boolean)
    .join(' ')
  const intro = `I am ${signature || '[your name]'}, a ${role}${profile.institution ? ` at ${profile.institution}` : ''}.`
  const topic = topics[0]
  const topicLine = topic
    ? readTitles.some((title) => title.toLowerCase() === topic.toLowerCase())
      ? `I recently read “${topic}”. ${asSentence(motivation.interest)}`.trim()
      : `I am writing because of your work on “${topic}”. ${asSentence(motivation.interest)}`.trim()
    : asSentence(motivation.interest)
  const connection =
    asSentence(motivation.connection) ||
    (experiences.length ? `[How ${experiences.map((exp) => exp.title).join(' / ')} connects to this work.]` : '')
  const contribute = asSentence(motivation.contribute)
  const question = asSentence(motivation.question, '?') || '[Your clear question for the professor.]'
  const avail = availability.trim() ? asSentence(`I am available ${availability.trim()}`) : ''
  const body = [
    greetingFor(candidate),
    '',
    `${intro} ${topicLine}`.trim(),
    '',
    [connection, contribute].filter(Boolean).join(' '),
    '',
    [question, avail].filter(Boolean).join(' '),
    '',
    'Thank you for your time.',
    '',
    'Best regards,',
    signature || '[Your name]',
  ]
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
  return {
    subject: topic ? `Undergraduate interest in ${topic.split(':')[0]!}` : `Undergraduate interest in your research`,
    body,
  }
}

/** Question ideas tied to documented evidence. The student picks one and rewrites it. */
export function suggestQuestions(candidate: Candidate, topicTitles: string[]): string[] {
  const questions: string[] = []
  const evidence = candidate.studentEvidence ?? []
  if (topicTitles[0]) questions.push(`Are there ways an undergraduate could contribute to work related to “${topicTitles[0]}”?`)
  if (evidence.some((item) => item.kind === 'undergraduate_project' || item.kind === 'student_led')) {
    questions.push('What do undergraduate projects in your lab usually involve, and how do students typically get started?')
  }
  if (candidate.recruitment === 'unknown') questions.push('Is your lab considering undergraduate researchers for an upcoming term?')
  if (candidate.recruitment === 'inquiries_welcome') questions.push('What background or preparation do you look for in undergraduates who join the lab?')
  if (candidate.recruitment === 'recruiting_stated') questions.push('Could you tell me more about what the undergraduate role involves day to day?')
  if (candidate.recruitment === 'closed_stated') questions.push('Would it make sense to reach out again when the next application round opens?')
  const develop = (candidate.contributions ?? []).flatMap((item) => item.skillsToDevelop)[0]
  if (develop) questions.push(`Would it be helpful for me to build experience in ${develop.toLowerCase()} before getting involved?`)
  questions.push('Are there readings you would recommend for someone starting out in this area?')
  return Array.from(new Set(questions)).slice(0, 5)
}

export interface StructureCheck {
  id: string
  label: string
  passed: boolean
}

export function structureChecks(subject: string, body: string, signature: string): StructureCheck[] {
  const words = body.trim().split(/\s+/).filter(Boolean).length
  return [
    { id: 'subject', label: 'Has a specific subject line', passed: subject.trim().length >= 8 },
    { id: 'greeting', label: 'Addresses the recipient by name', passed: /^(dear|hello)\s+\S+/i.test(body.trim()) && !/sir or madam|whom it may/i.test(body) },
    { id: 'question', label: 'Includes a clear question or request', passed: /\?/.test(body) || /\b(would|could) (you|it|there)\b/i.test(body) },
    { id: 'length', label: 'Short enough to read quickly (under 250 words)', passed: words > 0 && words <= 250 },
    { id: 'placeholders', label: 'No unfilled [bracketed] prompts', passed: !/\[[^\]]{2,}\]/.test(body) && !/\[[^\]]{2,}\]/.test(subject) },
    { id: 'signature', label: 'Signed with your name', passed: Boolean(signature.trim()) && body.includes(signature.trim()) },
  ]
}

const WORDY: [RegExp, string][] = [
  [/\bin order to\b/i, 'to'],
  [/\bdue to the fact that\b/i, 'because'],
  [/\bat this point in time\b/i, 'now'],
  [/\bI would like to take this opportunity to\b/i, 'I would like to'],
  [/\bI am writing to you today to\b/i, 'I am writing to'],
  [/\bI just wanted to\b/i, 'I wanted to'],
  [/\ba lot of\b/i, 'many'],
  [/\bin the event that\b/i, 'if'],
  [/\bfor the purpose of\b/i, 'for'],
  [/\bwith regard(s)? to\b/i, 'about'],
  [/\bhas the ability to\b/i, 'can'],
  [/\bin the near future\b/i, 'soon'],
]

const MISSPELLED: [RegExp, string][] = [
  [/\balot\b/i, 'a lot'],
  [/\bdefinately\b/i, 'definitely'],
  [/\brecieve\b/i, 'receive'],
  [/\breasearch\b/i, 'research'],
  [/\bprofesser\b/i, 'professor'],
  [/\bseperate\b/i, 'separate'],
  [/\boppurtunity\b/i, 'opportunity'],
  [/\bexperiance\b/i, 'experience'],
]

function suggestion(original: string, replacement: string | null, reason: string): AssistSuggestion {
  return { id: fid('sug'), original, replacement, reason }
}

function sentences(text: string): string[] {
  return text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean)
}

/** Rule-based stand-in for the Live writing assistant, used in Demo mode and when Live is unavailable. */
export function localAssist(action: AssistAction, subject: string, body: string): AssistResponse {
  const suggestions: AssistSuggestion[] = []
  const text = `${subject}\n${body}`
  if (action === 'concise') {
    for (const [pattern, replacement] of WORDY) {
      const match = text.match(pattern)
      if (match) suggestions.push(suggestion(match[0], replacement, 'Shorter wording with the same meaning.'))
    }
    for (const match of text.matchAll(/\b(really|very|extremely|quite) (\w+)/gi)) {
      if (suggestions.length >= 6) break
      suggestions.push(suggestion(match[0], match[2], 'Intensifiers rarely add meaning in a short email.'))
    }
  }
  if (action === 'grammar') {
    for (const [pattern, replacement] of MISSPELLED) {
      const match = text.match(pattern)
      if (match) suggestions.push(suggestion(match[0], replacement, 'Spelling.'))
    }
    const lowerI = text.match(/(^|\s)i(\s|')/)
    if (lowerI) suggestions.push(suggestion(lowerI[0].trim(), lowerI[0].trim().replace(/^i/, 'I'), 'Capitalize “I”.'))
    const repeated = text.match(/\b(\w+)\s+\1\b/i)
    if (repeated) suggestions.push(suggestion(repeated[0], repeated[1], 'Repeated word.'))
    const doubleSpace = text.match(/\S {2,}\S/)
    if (doubleSpace) suggestions.push(suggestion(doubleSpace[0], doubleSpace[0].replace(/ {2,}/, ' '), 'Extra space.'))
    const spaceComma = text.match(/\w ,/)
    if (spaceComma) suggestions.push(suggestion(spaceComma[0], spaceComma[0].replace(' ,', ','), 'No space before a comma.'))
  }
  if (action === 'clarity') {
    for (const sentence of sentences(body)) {
      const count = sentence.split(/\s+/).length
      if (count > 32) suggestions.push(suggestion(sentence, null, `This sentence is ${count} words long. Splitting it may make your point easier to follow.`))
    }
    const vague = body.match(/\b(stuff|things|etc\.?|and so on)\b/i)
    if (vague) suggestions.push(suggestion(vague[0], null, 'Vague wording. Name the specific item you mean.'))
  }
  if (action === 'professionalism') {
    const casual = body.match(/^(hey|hi there|yo|hiya)\b[^\n]*/im)
    if (casual) suggestions.push(suggestion(casual[0], null, 'A first email to a professor usually opens with “Dear Professor [Last name],”.'))
    const demanding = text.match(/\b(I need|please reply (soon|asap)|asap|you must|get back to me)\b/i)
    if (demanding) suggestions.push(suggestion(demanding[0], null, 'This can read as demanding. Frame it as a request the professor can decline.'))
    const exclaim = text.match(/[^!\n]{0,40}!{2,}/)
    if (exclaim) suggestions.push(suggestion(exclaim[0], null, 'Multiple exclamation marks can feel informal.'))
    if (!/\b(thank you|thanks)\b/i.test(body)) {
      suggestions.push(suggestion(body.trim().split('\n').filter(Boolean).slice(-1)[0] ?? body.trim(), null, 'Consider thanking the professor for their time before signing off.'))
    }
  }
  const unique = suggestions.filter((item, index, list) => list.findIndex((other) => other.original === item.original) === index).slice(0, 6)
  const summaries: Record<AssistAction, [string, string]> = {
    concise: ['A few phrases could be shorter.', 'No wordy phrases found by the rule-based check.'],
    grammar: ['A few mechanical issues to fix.', 'No common spelling or spacing issues found. This check is not a full grammar review.'],
    clarity: ['Some sentences may be hard to follow.', 'No very long or vague sentences found.'],
    professionalism: ['A few phrases may read as too casual or demanding.', 'Tone looks appropriate for a first email.'],
  }
  return { action, summary: summaries[action][unique.length ? 0 : 1], suggestions: unique, mode: 'demo' }
}
