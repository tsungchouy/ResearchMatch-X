import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  Check,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  Info,
  ListTree,
  MessageCircleQuestion,
  ScanSearch,
  Scissors,
  Sparkles,
  SpellCheck,
  Type,
  UserRoundCheck,
  Wand2,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router'
import { usePageHeading } from '../app/usePageHeading'
import { CharCount } from '../components/CharCount'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EvidenceTag } from '../components/EvidenceTag'
import { InlineAlert } from '../components/InlineAlert'
import { JourneyProgress } from '../components/JourneyProgress'
import { PageHeader } from '../components/PageHeader'
import { usePrepareOutreach } from '../components/PrepareOutreach'
import { RecruitmentBadge } from '../components/RecruitmentBadge'
import { useToast } from '../components/Toast'
import { displayName, emailText, safeFileName, shortSchool, wordCount } from '../lib/format'
import { findDraftClaims, unresolvedChecks } from '../lib/claims'
import {
  buildOutline,
  checkReferences,
  findGenericLanguage,
  structureChecks,
  suggestQuestions,
  localAssist,
  type Finding,
} from '../lib/writing'
import { createRequestKey, toErrorBody } from '../services/client'
import { useApp } from '../state/context'
import { draftJobAvailable, REVIEW_ITEMS, type OutreachStep, type ReviewItem } from '../state/reducer'
import { findRecord, STATUS_LABEL } from '../state/tracker'
import { useTracker } from '../state/trackerContext'
import { schoolName, type AssistAction, type Candidate, type DraftRequest, type Motivation } from '../types/api'

const STEPS: { step: OutreachStep; label: string; hint: string }[] = [
  { step: 1, label: 'Research preparation', hint: 'Choose what to discuss' },
  { step: 2, label: 'Your motivation', hint: 'In your own words' },
  { step: 3, label: 'Write', hint: 'AI draft + your edits' },
  { step: 4, label: 'Review', hint: 'Verify claims' },
]

const MIN_INTEREST = 15

const PROMPTS: { key: keyof Motivation; label: string; hint: string; placeholder: string }[] = [
  {
    key: 'interest',
    label: 'What specifically interests you about this research?',
    hint: 'Name a question, method or result. Rough notes are fine.',
    placeholder: 'e.g. how they check whether LLM summaries stay faithful to the source',
  },
  {
    key: 'connection',
    label: 'How does it connect to your experience or goals?',
    hint: 'A class, project or problem you ran into.',
    placeholder: 'e.g. in my class project our summaries sounded right but missed details',
  },
  {
    key: 'contribute',
    label: 'What would you like to learn or contribute?',
    hint: 'Be honest about where you are. Wanting to learn is a fine answer.',
    placeholder: 'e.g. help run evaluation studies, learn how to design annotation guidelines',
  },
  {
    key: 'question',
    label: 'What do you want to ask?',
    hint: 'A clear, respectful question the professor can easily answer, or decline.',
    placeholder: 'e.g. whether there are ways for undergraduates to get involved next summer',
  },
]

const REVIEW_LABEL: Record<ReviewItem, string> = {
  motivation: 'Interest sounds like me',
  references: 'Paper claims are accurate',
  experience: 'Experience isn’t exaggerated',
  request: 'Ask doesn’t invent an opening',
  generic: 'No stock phrases I’d never say',
}

type ToolId = 'outline' | AssistAction | 'generic' | 'references' | 'questions'
type ToolKind = 'local' | 'ai'

const TOOLS: { id: ToolId; label: string; icon: typeof Sparkles; description: string; kind: ToolKind }[] = [
  { id: 'outline', label: 'Create outline from my notes', icon: ListTree, description: 'Arranges your step 2 notes into a labeled scaffold. No new motivation is invented.', kind: 'local' },
  { id: 'generic', label: 'Find generic language', icon: Type, description: 'Stock phrases that sound templated.', kind: 'local' },
  { id: 'references', label: 'Check research references', icon: BookOpenCheck, description: 'Compares mentions to the sources.', kind: 'local' },
  { id: 'questions', label: 'Suggest questions to ask', icon: MessageCircleQuestion, description: 'Ideas based on the evidence.', kind: 'local' },
  { id: 'clarity', label: 'Improve clarity', icon: ScanSearch, description: 'Flags long or vague sentences.', kind: 'ai' },
  { id: 'concise', label: 'Make more concise', icon: Scissors, description: 'Suggests shorter wording.', kind: 'ai' },
  { id: 'grammar', label: 'Check grammar', icon: SpellCheck, description: 'Spelling and mechanics.', kind: 'ai' },
  { id: 'professionalism', label: 'Check professionalism', icon: UserRoundCheck, description: 'Tone for a first email.', kind: 'ai' },
]

const TOOL_GROUPS: { kind: ToolKind; title: string; blurb: string }[] = [
  { kind: 'local', title: 'Checks on your text', blurb: 'Run in the browser. They never rewrite the whole email.' },
  { kind: 'ai', title: 'Optional AI feedback', blurb: 'Suggests changes to passages you already wrote. You choose what to apply.' },
]

interface ToolResult {
  tool: ToolId
  summary: string
  findings: Finding[]
  questions?: string[]
  note?: string
}

export function OutreachPage({ candidate }: { candidate: Candidate }) {
  const { state, dispatch } = useApp()
  const headingRef = usePageHeading('Outreach workspace')
  const profile = state.confirmedProfile!
  const { outreach } = state
  const step = outreach.step
  const name = displayName(candidate)

  const interestReady = outreach.motivation.interest.trim().length >= MIN_INTEREST
  const done: Record<OutreachStep, boolean> = {
    1: outreach.discussIds.length > 0,
    2: interestReady,
    3: state.draft.body.trim().length > 0,
    4: REVIEW_ITEMS.every((item) => outreach.review[item]),
  }

  const focusOnEnter = useRef(false)

  function go(next: OutreachStep) {
    focusOnEnter.current = true
    dispatch({ type: 'SET_OUTREACH', patch: { step: next } })
  }

  function focusStepTitle() {
    if (!focusOnEnter.current) return
    focusOnEnter.current = false
    document.getElementById('workspace-step-title')?.focus()
  }

  return (
    <div className="page page--wide">
      <JourneyProgress />
      <Link to={`/discover/${encodeURIComponent(candidate.id)}`} className="back-link">
        <ArrowLeft size={15} aria-hidden="true" /> {name}’s profile
      </Link>
      <PageHeader
        eyebrow="Step 4 · Prepare outreach"
        title="Outreach workspace"
        headingRef={headingRef}
        lede="You write the email. The tools here help you prepare, give feedback on specific passages, and check your references. Nothing is sent from this app."
      />

      <div className="ws-context card">
        <div>
          <p className="r-card__meta">
            {schoolName(candidate.schoolId)}
            {candidate.mode === 'demo' && <span className="tag tag--sample">Sample</span>}
          </p>
          <p className="ws-context__name">{name}</p>
        </div>
        <RecruitmentBadge status={candidate.recruitment} />
      </div>

      <nav className="ws-steps" aria-label="Outreach steps">
        <ol>
          {STEPS.map((item) => (
            <li key={item.step}>
              <button
                type="button"
                className={`ws-step${step === item.step ? ' is-current' : ''}${done[item.step] ? ' is-done' : ''}`}
                aria-current={step === item.step ? 'step' : undefined}
                onClick={() => go(item.step)}
              >
                <span className="ws-step__num" aria-hidden="true">
                  {done[item.step] && step !== item.step ? <Check size={13} /> : item.step}
                </span>
                <span className="ws-step__text">
                  <span className="ws-step__label">{item.label}</span>
                  <span className="ws-step__hint">{item.hint}</span>
                </span>
                {done[item.step] && <span className="visually-hidden"> (done)</span>}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          onAnimationComplete={(definition) => {
            if (typeof definition === 'object' && 'opacity' in definition && definition.opacity === 1) focusStepTitle()
          }}
        >
          {step === 1 && <PrepStep candidate={candidate} onNext={() => go(2)} />}
          {step === 2 && <MotivationStep candidate={candidate} onBack={() => go(1)} onNext={() => go(3)} />}
          {step === 3 && <WriteStep candidate={candidate} interestReady={interestReady} onBack={() => go(2)} onNext={() => go(4)} onGoNotes={() => go(2)} />}
          {step === 4 && <ReviewStep candidate={candidate} profileName={profile.name ?? ''} onBack={() => go(3)} />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function StepTitle({ children, sub }: { children: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="ws-title">
      <h2 id="workspace-step-title" tabIndex={-1} className="section-title">
        {children}
      </h2>
      {sub && <p className="muted">{sub}</p>}
    </div>
  )
}

function StepNav({ onBack, onNext, nextLabel, nextHint }: { onBack?: () => void; onNext?: () => void; nextLabel?: string; nextHint?: string | null }) {
  return (
    <div className="ws-nav">
      {onBack ? (
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          <ArrowLeft size={15} aria-hidden="true" /> Back
        </button>
      ) : (
        <span />
      )}
      {onNext && (
        <div className="ws-nav__next">
          {nextHint && <span className="muted small">{nextHint}</span>}
          <button type="button" className="btn btn-primary" onClick={onNext}>
            {nextLabel ?? 'Continue'} <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}

function PrepStep({ candidate, onNext }: { candidate: Candidate; onNext: () => void }) {
  const { state, dispatch } = useApp()
  const { outreach } = state
  const profile = state.confirmedProfile!
  const pubs = candidate.publications ?? []
  const areas = candidate.researchAreas ?? []
  const toggle = (list: 'discussIds' | 'readIds' | 'selectedExperienceIds', id: string, on: boolean) => dispatch({ type: 'TOGGLE_OUTREACH_ID', list, id, on })

  return (
    <section className="ws-panel card card--pad" aria-labelledby="workspace-step-title">
      <StepTitle sub="Pick one or two things you genuinely want to talk about. Specific beats comprehensive.">What would you like to discuss?</StepTitle>

      <h3 className="mini-title">Publications and projects from the sources</h3>
      {pubs.length === 0 ? (
        <p className="empty-evidence">
          <CircleDashed size={16} aria-hidden="true" /> No publications were found in the sources. You can still discuss a research area below.
        </p>
      ) : (
        <ul className="topic-list">
          {pubs.map((pub) => {
            const discuss = outreach.discussIds.includes(pub.id)
            const read = outreach.readIds.includes(pub.id)
            return (
              <li key={pub.id} className={`topic${discuss ? ' is-on' : ''}`}>
                <div className="topic__body">
                  <p className="topic__title">{pub.title}</p>
                  <p className="topic__meta">{[pub.venue, pub.year].filter(Boolean).join(' · ') || 'Year not listed'}</p>
                </div>
                <div className="topic__controls">
                  <label className="check-row check-row--compact">
                    <input type="checkbox" checked={discuss} onChange={(event) => toggle('discussIds', pub.id, event.target.checked)} />
                    <span>Discuss</span>
                  </label>
                  <label className="check-row check-row--compact">
                    <input type="checkbox" checked={read} onChange={(event) => toggle('readIds', pub.id, event.target.checked)} />
                    <span>I’ve read it</span>
                  </label>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <p className="field__hint">
        <Info size={13} aria-hidden="true" /> Only tick “I’ve read it” for papers you actually read. Drafts and reference checks never claim you read anything you didn’t mark.
      </p>

      {areas.length > 0 && (
        <>
          <h3 className="mini-title">Research areas</h3>
          <div className="toggle-pills">
            {areas.map((area) => {
              const id = `area:${area}`
              const on = outreach.discussIds.includes(id)
              return (
                <label key={id} className={`toggle-pill${on ? ' is-on' : ''}`}>
                  <input type="checkbox" className="visually-hidden" checked={on} onChange={(event) => toggle('discussIds', id, event.target.checked)} />
                  {area}
                </label>
              )
            })}
          </div>
        </>
      )}

      <h3 className="mini-title">Experiences you might mention</h3>
      {profile.experiences.length === 0 ? (
        <p className="muted small">Your profile has no experiences listed. You can write about your coursework and interests instead.</p>
      ) : (
        <div className="check-rows">
          {profile.experiences.map((exp) => (
            <label key={exp.id} className="check-row">
              <input type="checkbox" checked={outreach.selectedExperienceIds.includes(exp.id)} onChange={(event) => toggle('selectedExperienceIds', exp.id, event.target.checked)} />
              <span>{exp.title}</span>
            </label>
          ))}
        </div>
      )}

      <StepNav onNext={onNext} nextHint={outreach.discussIds.length === 0 ? 'You can continue without choosing a topic.' : null} />
    </section>
  )
}

function MotivationStep({ candidate, onBack, onNext }: { candidate: Candidate; onBack: () => void; onNext: () => void }) {
  const { state, dispatch } = useApp()
  const { outreach } = state
  const topics = topicTitles(candidate, outreach.discussIds)

  return (
    <section className="ws-panel card card--pad" aria-labelledby="workspace-step-title">
      <StepTitle sub="These notes are yours. They’re the raw material for your email, and the only content any draft can use.">In your own words</StepTitle>
      {topics.length > 0 && (
        <p className="ws-topics">
          <span className="reason__k">You chose to discuss</span> {topics.join(' · ')}
        </p>
      )}
      <div className="prompt-list">
        {PROMPTS.map((prompt, index) => {
          const value = outreach.motivation[prompt.key]
          const id = `motivation-${prompt.key}`
          return (
            <div key={prompt.key} className="field prompt">
              <label className="field__label" htmlFor={id}>
                <span className="prompt__num" aria-hidden="true">
                  {index + 1}
                </span>
                {prompt.label}
                {prompt.key === 'interest' && <span className="field__req"> (needed for draft help)</span>}
              </label>
              <p className="field__hint" id={`${id}-hint`}>
                {prompt.hint}
              </p>
              <textarea
                id={id}
                className="textarea textarea--notes"
                value={value}
                maxLength={600}
                placeholder={prompt.placeholder}
                aria-describedby={`${id}-hint`}
                onChange={(event) => dispatch({ type: 'SET_MOTIVATION', patch: { [prompt.key]: event.target.value } })}
              />
              <CharCount length={value.length} max={600} />
            </div>
          )
        })}
      </div>

      <details className="disclosure">
        <summary>Sign-off details</summary>
        <div className="form-grid">
          <div className="field">
            <label className="field__label" htmlFor="outreach-signature">
              Your name
            </label>
            <input
              id="outreach-signature"
              className="input"
              value={outreach.signatureName}
              maxLength={120}
              onChange={(event) => dispatch({ type: 'SET_OUTREACH', patch: { signatureName: event.target.value } })}
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="outreach-availability">
              Availability
            </label>
            <input
              id="outreach-availability"
              className="input"
              value={outreach.availability}
              maxLength={160}
              placeholder="e.g. from June 2027 to August 2027"
              onChange={(event) => dispatch({ type: 'SET_OUTREACH', patch: { availability: event.target.value } })}
            />
          </div>
        </div>
      </details>
      <StepNav onBack={onBack} onNext={onNext} nextLabel="Start writing" />
    </section>
  )
}

function WriteStep({
  candidate,
  interestReady,
  onBack,
  onNext,
  onGoNotes,
}: {
  candidate: Candidate
  interestReady: boolean
  onBack: () => void
  onNext: () => void
  onGoNotes: () => void
}) {
  const { state, dispatch, service } = useApp()
  const { outreach, draft } = state
  const profile = state.confirmedProfile!
  const selection = state.selection!
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const [result, setResult] = useState<ToolResult | null>(null)
  const [running, setRunning] = useState<ToolId | null>(null)
  const [toolError, setToolError] = useState<string | null>(null)
  const [applied, setApplied] = useState<string[]>([])
  const [confirm, setConfirm] = useState<'outline' | 'draft' | null>(null)
  const [draftOpen, setDraftOpen] = useState(false)
  const [verifiedClaims, setVerifiedClaims] = useState<string[]>([])
  const words = wordCount(draft.body)
  const loading = draft.status === 'loading'
  const hasText = draft.body.trim().length > 0
  const topics = topicTitles(candidate, outreach.discussIds)
  const experiences = profile.experiences.filter((exp) => outreach.selectedExperienceIds.includes(exp.id))
  const readTitles = (candidate.publications ?? []).filter((pub) => outreach.readIds.includes(pub.id)).map((pub) => pub.title)
  const claims = findDraftClaims(draft.body, candidate, { readTitles, discussTitles: topics })
  const pendingClaims = unresolvedChecks(claims, new Set(verifiedClaims))

  function edit(patch: { subject?: string; body?: string }) {
    dispatch({ type: 'EDIT_DRAFT', ...patch })
  }

  function insertOutline() {
    setConfirm(null)
    const body = buildOutline({ profile, candidate, motivation: outreach.motivation, experiences, topics, signature: outreach.signatureName.trim() })
    edit({ body, subject: draft.subject || (topics[0] ? `Undergraduate interest in ${shortTopic(topics[0])}` : '') })
    setResult({
      tool: 'outline',
      summary: 'Scaffold added from your notes. Edit the labeled sections into a natural email; replace any [brackets] in your own words.',
      findings: [],
      note: 'Local outline — your wording only, with section labels. Not an AI draft.',
    })
  }

  async function runTool(tool: ToolId) {
    setToolError(null)
    setApplied([])
    if (tool === 'outline') {
      if (hasText) setConfirm('outline')
      else insertOutline()
      return
    }
    if (tool === 'questions') {
      setResult({
        tool,
        summary: 'Question ideas based on the evidence. Pick one and rewrite it in your own voice.',
        findings: [],
        questions: suggestQuestions(candidate, topics),
        note: 'Local suggestions from the profile evidence — not a generated email.',
      })
      return
    }
    if (!hasText) {
      setResult(null)
      setToolError('Write something first. Feedback tools look at the text you’ve written.')
      return
    }
    if (tool === 'generic') {
      const findings = findGenericLanguage(`${draft.subject}\n${draft.body}`)
      setResult({
        tool,
        summary: findings.length ? 'These phrases often appear in templated emails.' : 'No common stock phrases found.',
        findings,
        note: 'Local rule-based check. It can’t tell who wrote the text, and it never rewrites the email for you.',
      })
      return
    }
    if (tool === 'references') {
      const findings = checkReferences(`${draft.subject}\n${draft.body}`, candidate, outreach.readIds)
      setResult({
        tool,
        summary: 'Compared what your email mentions with the publications in the sources and the papers you marked as read.',
        findings,
        note: 'Local check against the sources and your “I’ve read it” marks.',
      })
      return
    }
    setRunning(tool)
    try {
      const response = await service.assist({ action: tool, subject: draft.subject.slice(0, 200), body: draft.body.slice(0, 5000) })
      setResult({
        tool,
        summary: response.summary,
        findings: response.suggestions.map((item) => ({ ...item, tone: 'note' })),
        note:
          response.mode === 'demo'
            ? 'Demo mode: rule-based substitute for AI feedback. Suggestions still point at your text.'
            : 'AI feedback on passages from your text. Apply only what you agree with.',
      })
    } catch (error) {
      const fallback = localAssist(tool, draft.subject, draft.body)
      setResult({
        tool,
        summary: fallback.summary,
        findings: fallback.suggestions.map((item) => ({ ...item, tone: 'note' })),
        note: `AI feedback is unavailable (${toErrorBody(error).message}). Showing local rule-based checks instead.`,
      })
    } finally {
      setRunning(null)
    }
  }

  function applyFinding(finding: Finding) {
    if (!finding.original || finding.replacement === null) return
    if (draft.body.includes(finding.original)) edit({ body: draft.body.replace(finding.original, finding.replacement) })
    else if (draft.subject.includes(finding.original)) edit({ subject: draft.subject.replace(finding.original, finding.replacement) })
    setApplied((list) => [...list, finding.id])
  }

  function insertAtCursor(text: string) {
    const node = bodyRef.current
    const start = node?.selectionStart ?? draft.body.length
    const end = node?.selectionEnd ?? start
    const body = `${draft.body.slice(0, start)}${text}${draft.body.slice(end)}`
    edit({ body })
    requestAnimationFrame(() => {
      node?.focus()
      node?.setSelectionRange(start, start + text.length)
    })
  }

  const noteGaps = draftGaps(outreach.motivation, topics.length > 0)
  const aiSuggestions = draft.email?.suggestions?.filter(Boolean) ?? []
  const liveDraftReady = draftJobAvailable(selection.jobId)

  async function generate() {
    setConfirm(null)
    const key = createRequestKey()
    const sessionGone = (code: string) =>
      code === 'SEARCH_UNAVAILABLE' ||
      code === 'JOB_NOT_FOUND' ||
      code === 'CANDIDATE_NOT_FOUND' ||
      code === 'PROFILE_NOT_CONFIRMED' ||
      code === 'PROFILE_VERSION_MISMATCH' ||
      code === 'STALE_SEARCH'

    if (!liveDraftReady) {
      dispatch({ type: 'DRAFT_START', key })
      dispatch({
        type: 'DRAFT_FAILURE',
        key,
        error: {
          code: 'SEARCH_UNAVAILABLE',
          message: 'AI revise needs a current Discover result. Outline only still works locally.',
          retryable: false,
        },
      })
      return
    }
    const request: DraftRequest = {
      profileId: profile.id,
      profileVersion: profile.version,
      jobId: selection.jobId,
      candidateId: candidate.id,
      selectedExperienceIds: outreach.selectedExperienceIds,
      educationOnly: outreach.selectedExperienceIds.length === 0,
      userRequest: outreach.motivation.question.trim().slice(0, 500),
      signatureName: outreach.signatureName.trim(),
      availability: outreach.availability.trim(),
      reviewConfirmed: selection.reviewConfirmed,
      motivation: outreach.motivation,
      discussTitles: topics.slice(0, 6),
      readTitles,
    }
    dispatch({ type: 'DRAFT_START', key })
    try {
      const email = await service.generateDraft(request, key, candidate, profile)
      dispatch({ type: 'DRAFT_SUCCESS', key, draft: email })
      setVerifiedClaims([])
      setResult(null)
    } catch (error) {
      const body = toErrorBody(error)
      dispatch({
        type: 'DRAFT_FAILURE',
        key,
        error: sessionGone(body.code)
          ? {
              ...body,
              message: 'Live session expired. Run Discover again for an AI-revised draft. Outline only still works here.',
            }
          : body,
      })
    }
  }

  return (
    <div className="ws-write">
      <section className="ws-panel card card--pad editor" aria-labelledby="workspace-step-title" aria-busy={loading}>
        <StepTitle sub="AI revises your notes into a first draft. You steer and verify.">Write your email</StepTitle>
        {!hasText && (
          <div className="start-options">
            <button
              type="button"
              className="start-option start-option--primary"
              disabled={loading || !liveDraftReady}
              onClick={() => {
                if (!interestReady) onGoNotes()
                else void generate()
              }}
            >
              <Wand2 size={18} aria-hidden="true" />
              <span>
                <strong>AI revise from my notes</strong>
                <span className="muted small">
                  {!interestReady
                    ? 'Add interest notes first'
                    : liveDraftReady
                      ? 'Polishes your notes into a draft'
                      : 'Needs a current Discover result'}
                </span>
              </span>
            </button>
            <button type="button" className="start-option" onClick={() => runTool('outline')}>
              <ListTree size={18} aria-hidden="true" />
              <span>
                <strong>Outline only</strong>
                <span className="muted small">Local scaffold — no LLM</span>
              </span>
            </button>
          </div>
        )}
        {!hasText && interestReady && noteGaps.length > 0 && (
          <p className="field__hint gap-hint">
            Might strengthen:{' '}
            {noteGaps.map((gap, index) => (
              <span key={gap}>
                {index > 0 ? ' · ' : ''}
                {gap}
              </span>
            ))}
            .{' '}
            <button type="button" className="btn-text btn-text--sm" onClick={onGoNotes}>
              Add in notes
            </button>
          </p>
        )}
        {hasText && aiSuggestions.length > 0 && !draft.edited && (
          <details className="disclosure draft-suggestions">
            <summary>Suggestions ({aiSuggestions.length})</summary>
            <ul className="draft-suggestions__list">
              {aiSuggestions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <button type="button" className="btn-text btn-text--sm" onClick={onGoNotes}>
              Edit notes, then regenerate
            </button>
          </details>
        )}
        {hasText && pendingClaims.length > 0 && (
          <div className="claim-box">
            <p className="claim-box__title">
              Check {pendingClaims.length} claim{pendingClaims.length === 1 ? '' : 's'}
            </p>
            <ul className="claim-list">
              {pendingClaims.map((claim) => (
                <li key={claim.id}>
                  <q>{claim.span}</q>
                  <span className="muted small">{claim.reason}</span>
                  <button
                    type="button"
                    className="btn-text btn-text--sm"
                    onClick={() => setVerifiedClaims((ids) => (ids.includes(claim.id) ? ids : [...ids, claim.id]))}
                  >
                    Verified
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {draft.email && draft.stale && (
          <InlineAlert tone="warning" title="Your notes changed after the draft was written.">
            <p>Keep editing, or ask for a new draft from your notes below.</p>
          </InlineAlert>
        )}
        {draft.error && draft.error.message && (
          <InlineAlert
            tone="error"
            title="The draft couldn’t be written."
            actions={
              ['SEARCH_UNAVAILABLE', 'JOB_NOT_FOUND', 'CANDIDATE_NOT_FOUND', 'PROFILE_NOT_CONFIRMED', 'PROFILE_VERSION_MISMATCH', 'STALE_SEARCH'].includes(
                draft.error.code,
              ) ? (
                <Link to="/profile" className="btn-text">
                  Discover again
                </Link>
              ) : undefined
            }
          >
            <p>{draft.error.message}</p>
          </InlineAlert>
        )}
        <div className="field">
          <label className="field__label" htmlFor="email-subject">
            Subject
          </label>
          <input id="email-subject" className="input" value={draft.subject} maxLength={200} onChange={(event) => edit({ subject: event.target.value })} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="email-body">
            Email
          </label>
          <textarea
            id="email-body"
            ref={bodyRef}
            className="textarea textarea--email"
            value={draft.body}
            maxLength={5000}
            aria-describedby="email-count"
            placeholder={`Dear Professor…`}
            onChange={(event) => edit({ body: event.target.value })}
          />
          <p id="email-count" className="field__count">
            {words} words{words > 0 && (words < 100 || words > 220) ? ' · Most first emails are 120–200 words' : ''}
            {draft.email && !draft.edited ? ' · Draft from your notes, not yet edited' : ''}
          </p>
        </div>
        <div aria-live="polite" className="visually-hidden">
          {loading ? 'Organizing your notes into a draft…' : ''}
        </div>
        <StepNav onBack={onBack} onNext={onNext} nextLabel="Review" nextHint={hasText ? null : 'Write your email first.'} />
      </section>

      <aside className="ws-tools" aria-label="Writing tools">
        <div className="ws-tools__card card">
          <h2 className="mini-title">Writing tools</h2>
          <p className="muted small">Local checks first; optional AI feedback points at your text. You choose what to change. Nothing is sent for you.</p>
          {TOOL_GROUPS.map((group) => (
            <div key={group.kind} className="tool-group">
              <h3 className="tool-group__title">{group.title}</h3>
              <p className="muted small">{group.blurb}</p>
              <ul className="tool-list">
                {TOOLS.filter((tool) => tool.kind === group.kind).map((tool) => {
                  const Icon = tool.icon
                  return (
                    <li key={tool.id}>
                      <button
                        type="button"
                        className={`tool${result?.tool === tool.id ? ' is-active' : ''}`}
                        onClick={() => void runTool(tool.id)}
                        disabled={Boolean(running) || loading}
                        aria-describedby={`tool-${tool.id}`}
                      >
                        <Icon size={15} aria-hidden="true" />
                        <span className="tool__label">{running === tool.id ? 'Checking…' : tool.label}</span>
                      </button>
                      <span id={`tool-${tool.id}`} className="visually-hidden">
                        {tool.description}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}

          <div aria-live="polite">
            {toolError && <p className="tool-error">{toolError}</p>}
            {result && (
              <div className="tool-result">
                <p className="tool-result__summary">{result.summary}</p>
                {result.note && <p className="muted small">{result.note}</p>}
                {result.findings.length > 0 && (
                  <ul className="finding-list">
                    {result.findings.map((finding) => (
                      <li key={finding.id} className={`finding finding--${finding.tone}`}>
                        {finding.tone === 'ok' ? (
                          <CircleCheck size={14} aria-hidden="true" />
                        ) : finding.tone === 'warning' ? (
                          <CircleAlert size={14} aria-hidden="true" />
                        ) : (
                          <Info size={14} aria-hidden="true" />
                        )}
                        <div className="finding__body">
                          {finding.original && <q className="finding__quote">{finding.original}</q>}
                          {finding.replacement !== null && finding.replacement !== undefined && (
                            <p className="finding__replace">
                              Suggest: <strong>{finding.replacement || '(remove)'}</strong>
                            </p>
                          )}
                          <p className="finding__reason">{finding.reason}</p>
                          {finding.replacement !== null && finding.replacement !== undefined && finding.original && (
                            <button type="button" className="btn-text btn-text--sm" disabled={applied.includes(finding.id)} onClick={() => applyFinding(finding)}>
                              {applied.includes(finding.id) ? 'Applied' : 'Apply change'}
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {result.questions && (
                  <ul className="finding-list">
                    {result.questions.map((question) => (
                      <li key={question} className="finding finding--note">
                        <MessageCircleQuestion size={14} aria-hidden="true" />
                        <div className="finding__body">
                          <p>{question}</p>
                          <button type="button" className="btn-text btn-text--sm" onClick={() => insertAtCursor(question)}>
                            Insert at cursor
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {result.tool === 'questions' && <EvidenceTag kind="ai-suggested" label="Suggested from the evidence" compact />}
              </div>
            )}
          </div>
        </div>

        <div className="ws-tools__card card ws-draft">
          <button type="button" className="disclosure-btn" aria-expanded={draftOpen} aria-controls="draft-from-notes" onClick={() => setDraftOpen((open) => !open)}>
            <Wand2 size={15} aria-hidden="true" />
            Regenerate draft
          </button>
          {draftOpen && (
            <div id="draft-from-notes" className="ws-draft__body">
              <p className="small">Rebuilds from your notes and topics. Check flagged claims after.</p>
              {!liveDraftReady && (
                <p className="field__hint">
                  AI revise needs a current result.{' '}
                  <Link to="/discover" className="btn-text btn-text--sm">
                    Discover again
                  </Link>
                </p>
              )}
              {!interestReady ? (
                <p className="field__hint">
                  Add interest notes first.{' '}
                  <button type="button" className="btn-text btn-text--sm" onClick={onGoNotes}>
                    Go to your notes
                  </button>
                </p>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={loading || !liveDraftReady}
                  onClick={() => (hasText ? setConfirm('draft') : void generate())}
                >
                  {loading ? 'Revising…' : 'AI revise from notes'}
                </button>
              )}
            </div>
          )}
        </div>
      </aside>

      <ConfirmDialog
        open={confirm !== null}
        title={confirm === 'outline' ? 'Replace your text with an outline?' : 'Replace your text with a draft?'}
        confirmLabel={confirm === 'outline' ? 'Replace with outline' : 'Replace with draft'}
        cancelLabel="Keep my text"
        onConfirm={() => (confirm === 'outline' ? insertOutline() : void generate())}
        onCancel={() => setConfirm(null)}
      >
        <p>Your current email text will be replaced. Copy anything you want to keep first.</p>
      </ConfirmDialog>
    </div>
  )
}

function ReviewStep({ candidate, profileName, onBack }: { candidate: Candidate; profileName: string; onBack: () => void }) {
  const { state, dispatch } = useApp()
  const tracker = useTracker()
  const toast = useToast()
  const { outreach, draft } = state
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [verifiedClaims, setVerifiedClaims] = useState<string[]>([])
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const signature = outreach.signatureName || profileName
  const checks = useMemo(() => structureChecks(draft.subject, draft.body, signature), [draft.subject, draft.body, signature])
  const topics = useMemo(() => topicTitles(candidate, outreach.discussIds), [candidate, outreach.discussIds])
  const readTitles = useMemo(
    () => (candidate.publications ?? []).filter((pub) => outreach.readIds.includes(pub.id)).map((pub) => pub.title),
    [candidate.publications, outreach.readIds],
  )
  const claims = useMemo(
    () => findDraftClaims(draft.body, candidate, { readTitles, discussTitles: topics }),
    [draft.body, candidate, readTitles, topics],
  )
  const pendingClaims = unresolvedChecks(claims, new Set(verifiedClaims))
  const refWarnings = useMemo(
    () => checkReferences(`${draft.subject}\n${draft.body}`, candidate, outreach.readIds).filter((finding) => finding.tone === 'warning'),
    [draft.subject, draft.body, candidate, outreach.readIds],
  )
  const allReviewed = REVIEW_ITEMS.every((item) => outreach.review[item])
  const hasText = draft.body.trim().length > 0
  const ready = allReviewed && hasText && pendingClaims.length === 0
  const record = findRecord(tracker.records, candidate.id, candidate.mode)
  const trackerState = !record ? 'unsaved' : record.subject === draft.subject && record.body === draft.body ? 'saved' : 'changed'

  useEffect(() => () => clearTimeout(copyTimer.current), [])

  async function copy() {
    clearTimeout(copyTimer.current)
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(emailText(draft.subject, draft.body))
      setCopyState('copied')
      copyTimer.current = setTimeout(() => setCopyState('idle'), 2000)
    } catch {
      setCopyState('failed')
    }
  }

  function download() {
    const blob = new Blob([emailText(draft.subject, draft.body)], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = safeFileName(candidate.id)
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast(`Downloaded ${safeFileName(candidate.id)}`)
  }

  function save() {
    const outcome = tracker.saveDraft(candidate, { subject: draft.subject, body: draft.body })
    toast(outcome === 'created' ? 'Saved to your tracker' : 'Tracker copy updated')
  }

  return (
    <section className="ws-panel card card--pad" aria-labelledby="workspace-step-title">
      <StepTitle sub="Verify flagged claims, then take the email with you.">Review</StepTitle>

      {!hasText ? (
        <InlineAlert tone="info">
          <p>No email yet — go back to Write.</p>
        </InlineAlert>
      ) : (
        <div className="review-grid">
          <div className="review-preview">
            <p className="reason__k">Subject</p>
            <p className="review-preview__subject">{draft.subject || <span className="muted">No subject</span>}</p>
            <p className="reason__k">Email</p>
            <pre className="review-preview__body">{draft.body}</pre>
          </div>
          <div className="review-checks">
            {pendingClaims.length > 0 && (
              <div className="claim-box">
                <p className="claim-box__title">Needs your check</p>
                <ul className="claim-list">
                  {pendingClaims.map((claim) => (
                    <li key={claim.id}>
                      <q>{claim.span}</q>
                      <span className="muted small">{claim.reason}</span>
                      <button
                        type="button"
                        className="btn-text btn-text--sm"
                        onClick={() => setVerifiedClaims((ids) => (ids.includes(claim.id) ? ids : [...ids, claim.id]))}
                      >
                        Verified
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <ul className="check-list check-list--status">
              {checks.map((check) => (
                <li key={check.id} className={check.passed ? 'is-pass' : 'is-todo'}>
                  {check.passed ? <CircleCheck size={14} aria-hidden="true" /> : <CircleDashed size={14} aria-hidden="true" />}
                  {check.label}
                </li>
              ))}
            </ul>
            {refWarnings.length > 0 && (
              <p className="muted small">
                {refWarnings.length} reference warning{refWarnings.length === 1 ? '' : 's'} — edit in Write if needed.
              </p>
            )}

            <fieldset className="fieldset">
              <legend className="mini-title">Confirm</legend>
              <div className="check-rows">
                {REVIEW_ITEMS.map((item) => (
                  <label key={item} className="check-row">
                    <input type="checkbox" checked={Boolean(outreach.review[item])} onChange={(event) => dispatch({ type: 'SET_REVIEW_ITEM', item, checked: event.target.checked })} />
                    <span>{REVIEW_LABEL[item]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </div>
      )}

      <div className="finish">
        <div className="finish__actions">
          <button type="button" className="btn btn-primary" disabled={!ready} onClick={copy}>
            {copyState === 'copied' ? 'Copied' : 'Copy email'}
          </button>
          <button type="button" className="btn btn-secondary" disabled={!ready} onClick={download}>
            Download .txt
          </button>
          <button type="button" className="btn btn-secondary" disabled={!ready || trackerState === 'saved'} onClick={save}>
            {trackerState === 'saved' ? 'Saved to tracker' : trackerState === 'changed' ? 'Update tracker copy' : 'Save to tracker'}
          </button>
        </div>
        {!ready && hasText && (
          <p className="muted small">
            {pendingClaims.length ? `Verify ${pendingClaims.length} claim${pendingClaims.length === 1 ? '' : 's'}, then ` : ''}
            confirm the checklist to copy or save.
          </p>
        )}
        {copyState === 'failed' && (
          <InlineAlert tone="warning">
            <p>Copy failed — select the preview and copy manually.</p>
          </InlineAlert>
        )}
        {record && (
          <p className="muted small">
            Tracker · {STATUS_LABEL[record.status]}. <Link to="/tracker">Open</Link>
          </p>
        )}
        <p className="finish__note">Never sends email for you.</p>
      </div>
      <StepNav onBack={onBack} />
    </section>
  )
}

function topicTitles(candidate: Candidate, ids: string[]): string[] {
  const pubs = candidate.publications ?? []
  return ids
    .map((id) => (id.startsWith('area:') ? id.slice(5) : pubs.find((pub) => pub.id === id)?.title))
    .filter((title): title is string => Boolean(title))
}

/** Short tags for notes that would strengthen an AI revise pass. */
function draftGaps(motivation: Motivation, hasTopic: boolean): string[] {
  const gaps: string[] = []
  if (motivation.connection.trim().length < 12) gaps.push('connection')
  if (motivation.contribute.trim().length < 8) gaps.push('what you’d contribute')
  if (motivation.question.trim().length < 8) gaps.push('your question')
  if (hasTopic && motivation.interest.trim().length < 40) gaps.push('one concrete detail from the topic')
  return gaps.slice(0, 3)
}

function shortTopic(title: string): string {
  const head = title.split(':')[0].trim()
  return head.length > 60 ? `${head.slice(0, 57)}…` : head
}

/** Shown at /outreach before a researcher is chosen. */
export function OutreachIndex() {
  const { state } = useApp()
  const tracker = useTracker()
  const headingRef = usePageHeading('Outreach workspace')
  const { request, dialog } = usePrepareOutreach()
  const shortlist = state.saved.length ? state.saved : []

  return (
    <div className="page">
      <JourneyProgress />
      <PageHeader
        eyebrow="Step 4 · Prepare outreach"
        title="Outreach workspace"
        headingRef={headingRef}
        lede="Prepare a thoughtful email to one researcher at a time. You’ll choose what to discuss, write your motivation, and get feedback on your own draft."
      />
      {!state.confirmedProfile ? (
        <div className="empty card card--pad">
          <h2 className="section-title">Start with your research profile.</h2>
          <p className="muted">The workspace uses your profile and a researcher you’ve reviewed.</p>
          <Link to="/profile" className="btn btn-primary">
            Set up your profile
          </Link>
        </div>
      ) : shortlist.length === 0 ? (
        <div className="empty card card--pad">
          <h2 className="section-title">Choose a researcher first.</h2>
          <p className="muted">Open a researcher’s profile and choose “Prepare outreach”, or save a few researchers to pick from here.</p>
          <Link to={state.search ? '/discover' : '/profile'} className="btn btn-primary">
            Go to Discover
          </Link>
        </div>
      ) : (
        <section className="card card--pad" aria-labelledby="pick-title">
          <h2 id="pick-title" className="section-title">
            Who would you like to write to?
          </h2>
          <ul className="pick-list">
            {shortlist.map((cand) => (
              <li key={cand.id} className="pick">
                <div>
                  <p className="pick__name">{displayName(cand)}</p>
                  <p className="muted small">{shortSchool(cand.schoolId)}</p>
                </div>
                <RecruitmentBadge status={cand.recruitment} />
                <div className="pick__actions">
                  <Link to={`/discover/${encodeURIComponent(cand.id)}`} className="btn-text">
                    Review profile
                  </Link>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => request(cand)}>
                    Prepare outreach
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {tracker.records.length > 0 && (
        <p className="muted small">
          You have {tracker.records.length} email{tracker.records.length === 1 ? '' : 's'} in your <Link to="/tracker">outreach tracker</Link>.
        </p>
      )}
      {dialog}
    </div>
  )
}
