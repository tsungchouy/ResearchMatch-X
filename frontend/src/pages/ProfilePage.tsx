import { useEffect, useRef, useState } from 'react'
import { ArrowRight, FileUp, FlaskConical, GraduationCap } from 'lucide-react'
import { Link } from 'react-router'
import { usePageHeading } from '../app/usePageHeading'
import { useRunSearch } from '../app/useRunSearch'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { FileDropzone } from '../components/FileDropzone'
import { InlineAlert } from '../components/InlineAlert'
import { JourneyProgress } from '../components/JourneyProgress'
import { OriginLegend } from '../components/OriginTag'
import { PageHeader } from '../components/PageHeader'
import { PreferencesForm } from '../components/PreferencesForm'
import { ProfileEditor } from '../components/ProfileEditor'
import { PRESETS, type PresetId } from '../fixtures/demo'
import { validateProfile, type FieldErrors } from '../lib/validation'
import { createRequestKey, toErrorBody } from '../services/client'
import { useApp } from '../state/context'
import { hasDownstreamWork, type AppMode } from '../state/reducer'

const MIN_TEXT = 100
const MAX_TEXT = 20_000

type PendingSwitch = { mode: AppMode; preset?: PresetId } | null

export function ProfilePage() {
  const { state, dispatch, service, resetSession } = useApp()
  const headingRef = usePageHeading('My research profile')
  const profileHeadingRef = useRef<HTMLHeadingElement>(null)
  const focusProfileHeading = useRef(false)
  const [localFileError, setLocalFileError] = useState<string | null>(null)
  const [textError, setTextError] = useState<string | null>(null)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [confirmInvalidate, setConfirmInvalidate] = useState(false)
  const [pendingSwitch, setPendingSwitch] = useState<PendingSwitch>(null)
  const { run, submitting, error: submitError } = useRunSearch()

  const isDemo = state.mode === 'demo'
  const liveUnavailable = !isDemo && state.health.checked && !state.health.liveConfigured
  const extracting = state.extraction.status === 'loading'
  const serverError = state.extraction.error
  const hasInput = Boolean(state.profileDraft || state.resume.file || state.resume.text.trim())

  useEffect(() => {
    if (state.profileDraft && focusProfileHeading.current) {
      focusProfileHeading.current = false
      profileHeadingRef.current?.focus()
    }
  }, [state.profileDraft])

  function requestSwitch(mode: AppMode, preset?: PresetId) {
    if (hasInput || state.saved.length) setPendingSwitch({ mode, preset })
    else applySwitch({ mode, preset })
  }

  function applySwitch(target: NonNullable<PendingSwitch>) {
    setPendingSwitch(null)
    setErrors({})
    setLocalFileError(null)
    setTextError(null)
    resetSession(target.mode, target.preset)
  }

  async function extract() {
    if (state.resume.tab === 'pdf') {
      if (!state.resume.file) {
        setLocalFileError('Choose a PDF first, or paste text instead.')
        return
      }
    } else {
      const length = state.resume.text.trim().length
      if (length < MIN_TEXT || length > MAX_TEXT) {
        setTextError(length < MIN_TEXT ? `Add a bit more detail — at least ${MIN_TEXT} characters.` : `Keep it under ${MAX_TEXT.toLocaleString()} characters.`)
        document.getElementById('resume-text')?.focus()
        return
      }
    }
    setTextError(null)
    const token = createRequestKey()
    dispatch({ type: 'EXTRACT_START', token })
    try {
      const input =
        state.resume.tab === 'pdf' && state.resume.file
          ? ({ kind: 'pdf', file: state.resume.file } as const)
          : ({ kind: 'text', text: state.resume.text.trim() } as const)
      const profile = await service.extractProfile(input)
      focusProfileHeading.current = true
      dispatch({ type: 'EXTRACT_SUCCESS', token, profile })
    } catch (error) {
      dispatch({ type: 'EXTRACT_FAILURE', token, error: toErrorBody(error) })
    }
  }

  function submit() {
    if (!state.profileDraft) return
    const { errors: found, order } = validateProfile(state.profileDraft)
    setErrors(found)
    if (order.length) {
      document.getElementById(order[0])?.focus()
      return
    }
    const willInvalidate = state.profileDirty && Boolean(state.confirmedProfile) && hasDownstreamWork(state)
    if (willInvalidate || state.draft.edited || (state.search && !state.profileDirty && state.draft.email)) {
      setConfirmInvalidate(true)
      return
    }
    void run()
  }

  const findDisabledReason = !state.profileDraft
    ? 'Add your background first.'
    : liveUnavailable
      ? 'Live search is not configured.'
      : !state.reviewChecked
        ? 'Confirm that you have reviewed your profile.'
        : null

  const fileError = localFileError ?? (state.resume.tab === 'pdf' ? (serverError?.message ?? null) : null)
  const textServerError = state.resume.tab === 'text' ? (serverError?.message ?? null) : null
  const presetLabel = PRESETS.find((preset) => preset.id === state.demoPreset)?.label ?? 'sample'

  const samples = (
    <div className="sample-grid" role="group" aria-label="Choose a sample student">
      {PRESETS.map((preset, index) => (
        <button
          key={preset.id}
          type="button"
          className={`sample-card${index === 0 ? ' sample-card--primary' : ''}${state.demoPreset === preset.id ? ' is-selected' : ''}`}
          aria-pressed={state.demoPreset === preset.id}
          onClick={() => (state.demoPreset === preset.id ? undefined : requestSwitch('demo', preset.id))}
        >
          <span className="sample-card__label">{preset.label}</span>
          <span className="sample-card__desc">{preset.description}</span>
        </button>
      ))}
    </div>
  )

  return (
    <div className="page">
      <JourneyProgress />
      <PageHeader
        eyebrow="Step 1 · Research profile"
        title="My research profile"
        headingRef={headingRef}
        lede="Tell us about your background and what you want to explore. You stay in control of every detail we use."
      />

      {!state.profileDraft && (
        <div className={`onboard${isDemo ? '' : ' onboard--solo'}`}>
          <section className="card card--pad onboard__primary" aria-labelledby="start-resume">
            <div className="onboard__icon" aria-hidden="true">
              <FileUp size={20} />
            </div>
            <h2 id="start-resume" className="section-title">
              Start from your resume
            </h2>
            <p className="card__sub">We extract your education, skills and projects. You review everything before it’s used.</p>
            {liveUnavailable && (
              <InlineAlert tone="info" title={state.health.reachable ? 'Resume reading needs Live mode, which isn’t configured.' : 'The server is unreachable right now.'}>
                <p>
                  Configure Live in the backend environment, or open <strong>Demo version</strong> in the header to explore with clearly labeled sample
                  data.
                </p>
              </InlineAlert>
            )}
            <ResumeInput
              disabled={extracting || liveUnavailable}
              fileError={fileError}
              textError={textError ?? textServerError}
              onLocalFileError={setLocalFileError}
              onClearTextError={() => setTextError(null)}
            />
            <div className="action-row">
              <button type="button" className="btn btn-primary" onClick={extract} disabled={extracting || liveUnavailable}>
                {extracting ? 'Reading your background…' : 'Review extracted profile'}
              </button>
            </div>
            <div aria-live="polite" className="visually-hidden">
              {extracting ? 'Reading your background…' : ''}
            </div>
            {extracting && (
              <div className="skeleton-stack" aria-hidden="true">
                <span className="skeleton" />
                <span className="skeleton skeleton--short" />
              </div>
            )}
          </section>

          {isDemo && (
            <section className="card card--pad onboard__samples" aria-labelledby="start-sample">
              <div className="onboard__icon onboard__icon--sample" aria-hidden="true">
                <FlaskConical size={20} />
              </div>
              <h2 id="start-sample" className="section-title">
                Demo sample students
              </h2>
              <p className="card__sub">Fictional students, researchers and sources, clearly labeled. No resume is read and no live search runs.</p>
              {samples}
            </section>
          )}
        </div>
      )}

      {state.profileDraft && (
        <>
          {isDemo ? (
            <InlineAlert
              tone="warning"
              title={`Sample student · ${presetLabel}`}
              actions={
                <button type="button" className="btn-text" onClick={() => requestSwitch('live')}>
                  Leave sample workflow
                </button>
              }
            >
              <p>Everything below is fictional sample data. It works offline and is never presented as live university information.</p>
              <details className="disclosure">
                <summary>Switch sample student</summary>
                {samples}
              </details>
            </InlineAlert>
          ) : (
            <details className="disclosure disclosure--card">
              <summary>
                <GraduationCap size={15} aria-hidden="true" /> Re-read a different resume
              </summary>
              <ResumeInput
                disabled={extracting || liveUnavailable}
                fileError={fileError}
                textError={textError ?? textServerError}
                onLocalFileError={setLocalFileError}
                onClearTextError={() => setTextError(null)}
              />
              <div className="action-row">
                <button type="button" className="btn btn-secondary" onClick={extract} disabled={extracting || liveUnavailable}>
                  {extracting ? 'Reading your background…' : 'Read again'}
                </button>
              </div>
            </details>
          )}

          <div className="legend-row">
            <span className="muted">Labels show where each detail came from:</span>
            <OriginLegend />
          </div>

          <div className="profile-grid">
            <ProfileEditor
              ref={profileHeadingRef}
              profile={state.profileDraft}
              meta={state.profileMeta}
              errors={errors}
              onChange={(profile) => dispatch({ type: 'EDIT_PROFILE', profile })}
            />
            <PreferencesForm
              preferences={state.profileDraft.preferences}
              meta={state.profileMeta}
              suggestions={state.profileDraft.suggestedInterests ?? []}
              errors={errors}
              onChange={(preferences) => state.profileDraft && dispatch({ type: 'EDIT_PROFILE', profile: { ...state.profileDraft, preferences } })}
              onAcceptSuggestion={(term) => dispatch({ type: 'ACCEPT_SUGGESTED_INTEREST', term })}
              onDismissSuggestion={(term) => dispatch({ type: 'DISMISS_SUGGESTED_INTEREST', term })}
            />
          </div>

          <section className="confirm-bar card" aria-label="Confirm and discover">
            {state.confirmedProfile && state.profileDirty && (
              <InlineAlert
                tone="info"
                actions={
                  <button type="button" className="btn-text" onClick={() => dispatch({ type: 'DISCARD_PROFILE_EDITS' })}>
                    Discard changes
                  </button>
                }
              >
                <p>You have unsaved changes. Searching again will use them and replace your current results. Saved researchers stay.</p>
              </InlineAlert>
            )}
            <div className="confirm-bar__row">
              <label className="check-row">
                <input type="checkbox" checked={state.reviewChecked} onChange={(event) => dispatch({ type: 'SET_REVIEW_CHECKED', checked: event.target.checked })} />
                <span>I have reviewed my background and preferences.</span>
              </label>
              <div className="confirm-bar__actions">
                {state.search && !state.profileDirty && (
                  <Link to="/discover" className="btn btn-ghost">
                    View current results
                  </Link>
                )}
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={submit}
                  disabled={Boolean(findDisabledReason) || submitting}
                  aria-describedby={findDisabledReason ? 'find-hint' : undefined}
                >
                  {submitting ? 'Starting search…' : 'Discover researchers'}
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
            {findDisabledReason && (
              <p id="find-hint" className="field__hint confirm-bar__hint">
                {findDisabledReason}
              </p>
            )}
            {submitError && (
              <InlineAlert tone="error" title="The search couldn’t start.">
                <p>{submitError.message}</p>
              </InlineAlert>
            )}
          </section>
        </>
      )}

      <ConfirmDialog
        open={confirmInvalidate}
        title="Replace your current results?"
        confirmLabel="Search again"
        cancelLabel="Keep current results"
        onConfirm={() => {
          setConfirmInvalidate(false)
          void run()
        }}
        onCancel={() => setConfirmInvalidate(false)}
      >
        <p>
          A new search replaces your current results{state.draft.email || state.draft.body ? ' and clears your outreach draft' : ''}. Saved
          researchers stay. Copy your draft first if you want to keep it.
        </p>
      </ConfirmDialog>
      <ConfirmDialog
        open={Boolean(pendingSwitch)}
        title={pendingSwitch?.mode === 'demo' ? 'Switch to a sample student?' : 'Leave the sample workflow?'}
        confirmLabel={pendingSwitch?.mode === 'demo' ? 'Use sample' : 'Leave sample'}
        cancelLabel="Stay here"
        onConfirm={() => pendingSwitch && applySwitch(pendingSwitch)}
        onCancel={() => setPendingSwitch(null)}
      >
        <p>This resets the session. Your current input, results, saved researchers and any draft will be cleared.</p>
      </ConfirmDialog>
    </div>
  )
}

interface ResumeInputProps {
  disabled: boolean
  fileError: string | null
  textError: string | null
  onLocalFileError: (message: string | null) => void
  onClearTextError: () => void
}

function ResumeInput({ disabled, fileError, textError, onLocalFileError, onClearTextError }: ResumeInputProps) {
  const { state, dispatch } = useApp()
  const tabs = [
    { id: 'pdf' as const, label: 'Upload PDF' },
    { id: 'text' as const, label: 'Paste text' },
  ]
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  function select(tab: 'pdf' | 'text', focus = false) {
    dispatch({ type: 'SET_RESUME_TAB', tab })
    onLocalFileError(null)
    onClearTextError()
    if (focus) tabRefs.current[tab]?.focus()
  }

  const length = state.resume.text.trim().length

  return (
    <div className="resume-input">
      <div
        role="tablist"
        aria-label="How to share your background"
        className="segmented"
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            event.preventDefault()
            select(state.resume.tab === 'pdf' ? 'text' : 'pdf', true)
          }
        }}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            ref={(node) => {
              tabRefs.current[tab.id] = node
            }}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={state.resume.tab === tab.id}
            aria-controls={`panel-${tab.id}`}
            tabIndex={state.resume.tab === tab.id ? 0 : -1}
            className={`segmented__option${state.resume.tab === tab.id ? ' is-active' : ''}`}
            onClick={() => select(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="panel-pdf" aria-labelledby="tab-pdf" hidden={state.resume.tab !== 'pdf'} className="tabpanel">
        <FileDropzone
          file={state.resume.file}
          error={fileError}
          disabled={disabled}
          onFile={(file) => dispatch({ type: 'SET_RESUME_FILE', file })}
          onLocalError={onLocalFileError}
          onPasteInstead={() => select('text', true)}
        />
      </div>
      <div role="tabpanel" id="panel-text" aria-labelledby="tab-text" hidden={state.resume.tab !== 'text'} className="tabpanel">
        <div className="field">
          <label htmlFor="resume-text" className="visually-hidden">
            Resume or background text
          </label>
          <textarea
            id="resume-text"
            className={`textarea textarea--resume${textError ? ' has-error' : ''}`}
            placeholder="Paste your resume, or a short summary of your coursework, projects and skills."
            value={state.resume.text}
            maxLength={MAX_TEXT + 1000}
            disabled={disabled}
            aria-invalid={textError ? true : undefined}
            aria-describedby={`resume-text-count${textError ? ' resume-text-error' : ''}`}
            onChange={(event) => {
              dispatch({ type: 'SET_RESUME_TEXT', text: event.target.value })
              onClearTextError()
            }}
          />
          <p id="resume-text-count" className="field__count">
            {length.toLocaleString()} / {MAX_TEXT.toLocaleString()} characters · at least {MIN_TEXT}
          </p>
          {textError && (
            <p id="resume-text-error" className="field-error" role="alert">
              {textError}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
