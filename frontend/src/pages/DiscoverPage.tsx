import { useMemo, useState } from 'react'
import { Info, SlidersHorizontal } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, useNavigate } from 'react-router'
import { usePageHeading } from '../app/usePageHeading'
import { useRunSearch } from '../app/useRunSearch'
import { ChipInput } from '../components/ChipInput'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { InlineAlert } from '../components/InlineAlert'
import { JourneyProgress } from '../components/JourneyProgress'
import { PageHeader } from '../components/PageHeader'
import { ResearcherCard } from '../components/ResearcherCard'
import { FIT_HELP, joinList, RECRUITMENT_LABEL, RECRUITMENT_ORDER, shortSchool } from '../lib/format'
import { orderCandidates } from '../lib/ranking'
import { createRequestKey, toErrorBody } from '../services/client'
import { useApp } from '../state/context'
import { hasDownstreamWork, isTerminal, MAX_COMPARE, type Priorities } from '../state/reducer'
import { SCHOOLS, schoolName, type ApiErrorBody, type Recruitment, type SchoolId, type SearchJob } from '../types/api'

const SCHOOL_STATUS_LABEL = { pending: 'Waiting', searching: 'Searching', complete: 'Done', failed: 'Failed' } as const
const PRIORITY_LABEL = ['Less', 'Normal', 'More']
const PRIORITY_ROWS: { key: keyof Priorities; label: string }[] = [
  { key: 'interests', label: 'Research interest overlap' },
  { key: 'skills', label: 'Links to your skills and experience' },
  { key: 'students', label: 'Documented work with students' },
]

export function DiscoverPage() {
  const { state, dispatch, service, resetSession } = useApp()
  const navigate = useNavigate()
  const search = state.search!
  const profile = state.confirmedProfile!
  const job = search.job
  const displayed: SearchJob | null = isTerminal(job) ? job : search.previousJob
  const running = !isTerminal(job) && !search.error
  const showProgress = running && !displayed

  const title = showProgress || (search.error && !displayed) ? 'Finding relevant research…' : 'Researchers to consider'
  const headingRef = usePageHeading(title)
  const [actionError, setActionError] = useState<ApiErrorBody | null>(null)
  const [busy, setBusy] = useState(false)
  const [refineOpen, setRefineOpen] = useState(false)
  const [refineInterests, setRefineInterests] = useState<string[]>(profile.preferences.interests)
  const [refineSchools, setRefineSchools] = useState<SchoolId[]>(profile.preferences.schools)
  const [confirmRefine, setConfirmRefine] = useState(false)
  const { run: runSearch, submitting, error: refineError } = useRunSearch()

  const searchedSchools =
    (job ?? displayed)?.schools ??
    profile.preferences.schools.map((schoolId) => ({ schoolId, name: schoolName(schoolId), status: 'pending' as const }))

  const candidates = useMemo(() => displayed?.candidates ?? [], [displayed])
  const ordered = useMemo(() => orderCandidates(candidates, state.priorities), [candidates, state.priorities])
  const filtered = ordered.filter(
    (cand) =>
      (state.filters.school === 'all' || cand.schoolId === state.filters.school) &&
      (state.filters.recruitment === 'all' || cand.recruitment === state.filters.recruitment),
  )

  const failedSchools = (displayed?.schools ?? []).filter((school) => school.status === 'failed')
  const filtersActive = state.filters.school !== 'all' || state.filters.recruitment !== 'all'
  const savedIds = new Set(state.saved.map((cand) => cand.id))
  const refineChanged =
    refineInterests.join('|') !== profile.preferences.interests.join('|') || refineSchools.join('|') !== profile.preferences.schools.join('|')

  async function cancel() {
    setBusy(true)
    setActionError(null)
    try {
      const updated = await service.cancelSearch(search.jobId)
      dispatch({ type: 'SEARCH_UPDATED', jobId: search.jobId, job: updated })
    } catch (error) {
      setActionError(toErrorBody(error))
    } finally {
      setBusy(false)
    }
  }

  async function retryFailed() {
    if (!displayed) return
    setBusy(true)
    setActionError(null)
    try {
      const ids = failedSchools.map((school) => school.schoolId)
      const { jobId } = await service.retrySearch(displayed.id, ids, createRequestKey())
      dispatch({ type: 'SEARCH_STARTED', jobId, profileId: profile.id, profileVersion: profile.version, mode: state.mode, retry: true })
    } catch (error) {
      setActionError(toErrorBody(error))
    } finally {
      setBusy(false)
    }
  }

  async function searchAgain() {
    setBusy(true)
    setActionError(null)
    try {
      const { jobId } = await service.startSearch(profile, createRequestKey())
      dispatch({ type: 'SEARCH_STARTED', jobId, profileId: profile.id, profileVersion: profile.version, mode: state.mode })
    } catch (error) {
      setActionError(toErrorBody(error))
    } finally {
      setBusy(false)
    }
  }

  function applyRefine() {
    if (refineInterests.length < 1 || refineSchools.length < 1) return
    if (hasDownstreamWork(state) && (state.selection || state.draft.body.trim())) {
      setConfirmRefine(true)
      return
    }
    void doRefine()
  }

  async function doRefine() {
    setConfirmRefine(false)
    const next = { ...profile, preferences: { ...profile.preferences, interests: refineInterests, schools: refineSchools } }
    dispatch({ type: 'EDIT_PROFILE', profile: next })
    const ok = await runSearch(next, true)
    if (ok) setRefineOpen(false)
  }

  const header = (
    <PageHeader
      eyebrow="Step 2 · Discover"
      title={title}
      headingRef={headingRef}
      lede={
        <>
          Based on your interests in <strong>{joinList(profile.preferences.interests)}</strong>. Each recommendation explains how the research
          connects to your background and links to its sources. It does not confirm that a position is open.
        </>
      }
    />
  )

  if (search.error && !displayed) {
    const gone = search.error.code === 'JOB_NOT_FOUND'
    return (
      <div className="page">
        <JourneyProgress />
        {header}
        <InlineAlert
          tone="error"
          title={gone ? 'This search is no longer available.' : 'We lost contact with the search.'}
          actions={
            gone ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  resetSession(state.mode, state.demoPreset ?? undefined)
                  navigate('/profile')
                }}
              >
                Start over
              </button>
            ) : (
              <button type="button" className="btn btn-secondary" onClick={() => dispatch({ type: 'SEARCH_RESUME_POLLING', jobId: search.jobId })}>
                Check again
              </button>
            )
          }
        >
          <p>{gone ? 'The server may have restarted. Your session data is not kept on the server.' : search.error.message}</p>
        </InlineAlert>
      </div>
    )
  }

  if (showProgress) {
    const current = job?.currentSchoolId
    return (
      <div className="page">
        <JourneyProgress />
        {header}
        <div className="progress-card glass" aria-busy="true">
          <p className="progress-card__stage" aria-live="polite">
            {job?.status === 'organizing' ? 'Checking sources and organizing what we found…' : current ? `Reading ${schoolName(current)} pages…` : 'Starting search…'}
          </p>
          <ol className="progress-steps">
            {searchedSchools.map((school) => (
              <li key={school.schoolId} className={`progress-step progress-step--${school.status}`}>
                <span className="progress-step__dot" aria-hidden="true" />
                <span className="progress-step__name">{school.name}</span>
                <span className="progress-step__status">{SCHOOL_STATUS_LABEL[school.status]}</span>
              </li>
            ))}
          </ol>
          <p className="progress-card__note">We only keep researchers we can tie to a source page. Searches can take a minute in Live mode.</p>
          {actionError && (
            <InlineAlert tone="error">
              <p>{actionError.message}</p>
            </InlineAlert>
          )}
          <button type="button" className="btn btn-secondary btn-sm" onClick={cancel} disabled={busy}>
            Cancel search
          </button>
        </div>
        <ul className="card-list" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <li key={index} className="r-card r-card--skeleton">
              <span className="skeleton skeleton--meta" />
              <span className="skeleton skeleton--title" />
              <span className="skeleton" />
              <span className="skeleton skeleton--short" />
            </li>
          ))}
        </ul>
      </div>
    )
  }

  if (job?.status === 'cancelled' && !search.previousJob) {
    return (
      <div className="page">
        <JourneyProgress />
        {header}
        <div className="empty card card--pad">
          <h2 className="section-title">Search cancelled.</h2>
          <p className="muted">No results were kept from this search.</p>
          <div className="action-row">
            <button type="button" className="btn btn-primary" onClick={searchAgain} disabled={busy}>
              Search again
            </button>
            <Link to="/profile" className="btn btn-ghost">
              Edit preferences
            </Link>
          </div>
          {actionError && (
            <InlineAlert tone="error">
              <p>{actionError.message}</p>
            </InlineAlert>
          )}
        </div>
      </div>
    )
  }

  const schoolOptions: SchoolId[] = (displayed?.schools ?? []).map((school) => school.schoolId)

  return (
    <div className="page">
      <JourneyProgress />
      {header}

      <div className="toolbar glass" role="region" aria-label="Filter and refine results">
        <p className="toolbar__count" id="results-count">
          {candidates.length === 1 ? '1 researcher' : `${candidates.length} researchers`}
          {filtersActive && filtered.length !== candidates.length ? ` · ${filtered.length} shown` : ''}
        </p>
        <div className="toolbar__filters">
          <label className="toolbar__field">
            <span className="visually-hidden">University</span>
            <select className="select select--sm" aria-label="University" value={state.filters.school} onChange={(event) => dispatch({ type: 'SET_FILTER', school: event.target.value as SchoolId | 'all' })}>
              <option value="all">All universities</option>
              {schoolOptions.map((id) => (
                <option key={id} value={id}>
                  {schoolName(id)}
                </option>
              ))}
            </select>
          </label>
          <label className="toolbar__field">
            <span className="visually-hidden">Recruitment status</span>
            <select
              className="select select--sm"
              aria-label="Recruitment status"
              value={state.filters.recruitment}
              onChange={(event) => dispatch({ type: 'SET_FILTER', recruitment: event.target.value as Recruitment | 'all' })}
            >
              <option value="all">Any recruitment status</option>
              {RECRUITMENT_ORDER.map((status) => (
                <option key={status} value={status}>
                  {RECRUITMENT_LABEL[status]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="button" className={`btn btn-secondary btn-sm${refineOpen ? ' is-active' : ''}`} aria-expanded={refineOpen} aria-controls="refine-panel" onClick={() => setRefineOpen((open) => !open)}>
          <SlidersHorizontal size={15} aria-hidden="true" />
          Refine
        </button>
      </div>

      <AnimatePresence initial={false}>
        {refineOpen && (
          <motion.section
            id="refine-panel"
            className="refine card"
            aria-label="Refine your results"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            <div className="refine__inner">
              <div className="refine__col">
                <h2 className="mini-title">What matters most to you?</h2>
                <p className="muted small">This only changes the order of results. We don’t calculate a match percentage.</p>
                <div className="priority-rows">
                  {PRIORITY_ROWS.map(({ key, label }) => (
                    <div key={key} className="priority-row" role="group" aria-label={label}>
                      <span className="priority-row__label">{label}</span>
                      <div className="segmented segmented--sm">
                        {PRIORITY_LABEL.map((text, value) => (
                          <button
                            key={text}
                            type="button"
                            className={`segmented__option${state.priorities[key] === value ? ' is-active' : ''}`}
                            aria-pressed={state.priorities[key] === value}
                            onClick={() => dispatch({ type: 'SET_PRIORITIES', priorities: { [key]: value } })}
                          >
                            {text}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="refine__col">
                <h2 className="mini-title">Search for something different</h2>
                <ChipInput id="refine-interests" label="Research interests" values={refineInterests} onChange={setRefineInterests} max={5} minLength={2} maxLength={80} />
                <fieldset className="fieldset">
                  <legend className="field__label">Universities</legend>
                  <div className="toggle-pills">
                    {SCHOOLS.map((school) => {
                      const on = refineSchools.includes(school.id)
                      return (
                        <label key={school.id} className={`toggle-pill toggle-pill--sm${on ? ' is-on' : ''}`}>
                          <input
                            type="checkbox"
                            className="visually-hidden"
                            checked={on}
                            onChange={(event) =>
                              setRefineSchools((current) =>
                                SCHOOLS.map((s) => s.id).filter((id) => (id === school.id ? event.target.checked : current.includes(id))),
                              )
                            }
                          />
                          {shortSchool(school.id)}
                        </label>
                      )
                    })}
                  </div>
                </fieldset>
                {refineError && (
                  <InlineAlert tone="error">
                    <p>{refineError.message}</p>
                  </InlineAlert>
                )}
                <div className="action-row">
                  <button type="button" className="btn btn-primary btn-sm" disabled={!refineChanged || submitting || !refineInterests.length || !refineSchools.length} onClick={applyRefine}>
                    {submitting ? 'Updating…' : 'Update results'}
                  </button>
                  <Link to="/profile" className="btn-text">
                    Edit full profile
                  </Link>
                </div>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {displayed?.mode === 'demo' && (
        <p className="sample-note">
          <Info size={14} aria-hidden="true" /> Sample data: these researchers, labs, publications and sources are fictional, not live university pages.
        </p>
      )}

      {running && search.previousJob && (
        <InlineAlert tone="info" live>
          <p>Retrying {joinList((job?.schools ?? search.previousJob.schools).filter((s) => s.status !== 'complete').map((s) => s.name))}…</p>
        </InlineAlert>
      )}

      {search.error && displayed && (
        <InlineAlert
          tone="error"
          actions={
            <button type="button" className="btn-text" onClick={() => dispatch({ type: 'SEARCH_RESUME_POLLING', jobId: search.jobId })}>
              Check again
            </button>
          }
        >
          <p>{search.error.message}</p>
        </InlineAlert>
      )}

      {!running && failedSchools.length > 0 && displayed && displayed.status !== 'failed' && (
        <InlineAlert
          tone="warning"
          actions={
            <button type="button" className="btn btn-secondary btn-sm" onClick={retryFailed} disabled={busy}>
              {failedSchools.length === 1 ? 'Retry failed school' : 'Retry failed schools'}
            </button>
          }
        >
          <p>
            Results from {displayed.schools.length - failedSchools.length} of {displayed.schools.length} universities.{' '}
            {joinList(failedSchools.map((s) => shortSchool(s.schoolId)))} could not be searched, so this list is incomplete.
          </p>
        </InlineAlert>
      )}

      {actionError && (
        <InlineAlert tone="error">
          <p>{actionError.message}</p>
        </InlineAlert>
      )}

      {displayed?.status === 'failed' ? (
        <div className="empty card card--pad">
          <h2 className="section-title">We couldn’t search these universities.</h2>
          <ul className="plain-list">
            {failedSchools.map((school) => (
              <li key={school.schoolId}>
                {school.name}: {school.errorMessage ?? 'Search failed.'}
              </li>
            ))}
          </ul>
          <div className="action-row">
            <button type="button" className="btn btn-primary" onClick={retryFailed} disabled={busy || running}>
              Try again
            </button>
            <Link to="/profile" className="btn btn-ghost">
              Edit preferences
            </Link>
          </div>
        </div>
      ) : candidates.length === 0 ? (
        <div className="empty card card--pad">
          <h2 className="section-title">No source-backed researchers found.</h2>
          <p className="muted">We only show researchers we can tie to a source page. Try a broader interest, different wording, or another university.</p>
          <button type="button" className="btn btn-secondary" onClick={() => setRefineOpen(true)}>
            Refine your search
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty card card--pad">
          <h2 className="section-title">No researchers match these filters.</h2>
          <p className="muted">{candidates.length} researchers are hidden by the current filters.</p>
          <button type="button" className="btn btn-secondary" onClick={() => dispatch({ type: 'CLEAR_FILTERS' })}>
            Clear filters
          </button>
        </div>
      ) : (
        <ol className="card-list" aria-labelledby="results-count">
          {filtered.map((candidate) => (
            <ResearcherCard
              key={candidate.id}
              candidate={candidate}
              experiences={profile.experiences}
              saved={savedIds.has(candidate.id)}
              comparing={state.compareIds.includes(candidate.id)}
              compareFull={state.compareIds.length >= MAX_COMPARE}
              dismissed={state.dismissedIds.includes(candidate.id)}
              onToggleSave={() => dispatch({ type: 'TOGGLE_SAVED', candidate })}
              onToggleCompare={() => dispatch({ type: 'TOGGLE_COMPARE', candidateId: candidate.id })}
              onDismiss={() => dispatch({ type: 'DISMISS_CANDIDATE', candidateId: candidate.id })}
              onRestore={() => dispatch({ type: 'RESTORE_CANDIDATE', candidateId: candidate.id })}
            />
          ))}
        </ol>
      )}

      {displayed && (
        <details className="disclosure about-results">
          <summary>How to read these results</summary>
          <ul className="plain-list">
            <li>{FIT_HELP}</li>
            <li>“Why you might consider them” is an AI interpretation that links your profile to the cited pages. Open the sources to check it.</li>
            <li>Recruitment status only reflects what a source page says. Unknown is the most common and honest answer.</li>
            {displayed.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </details>
      )}

      <ConfirmDialog
        open={confirmRefine}
        title="Update results and clear your draft?"
        confirmLabel="Update results"
        cancelLabel="Keep current results"
        onConfirm={() => void doRefine()}
        onCancel={() => setConfirmRefine(false)}
      >
        <p>New results replace the current list and clear the outreach workspace. Saved researchers stay. Copy your draft first if you want to keep it.</p>
      </ConfirmDialog>
    </div>
  )
}
