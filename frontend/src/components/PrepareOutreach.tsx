import { useState } from 'react'
import { useNavigate } from 'react-router'
import { displayName, RECRUITMENT_LABEL } from '../lib/format'
import { useApp } from '../state/context'
import { jobIdFor, SAVED_JOB_ID } from '../state/reducer'
import type { Candidate } from '../types/api'
import { ConfirmDialog } from './ConfirmDialog'

/**
 * Human review gate before outreach. Nothing is generated when a researcher is chosen;
 * the workspace opens on research preparation.
 */
export function usePrepareOutreach() {
  const { state, dispatch } = useApp()
  const navigate = useNavigate()
  const [pending, setPending] = useState<Candidate | null>(null)
  const [understood, setUnderstood] = useState(false)
  const replacingDraft = Boolean(pending && state.selection && state.selection.candidateId !== pending.id && state.draft.body.trim())

  function request(candidate: Candidate) {
    if (state.selection?.candidateId === candidate.id) {
      navigate('/outreach')
      return
    }
    setUnderstood(false)
    setPending(candidate)
  }

  function confirm() {
    if (!pending) return
    const jobId = jobIdFor(state, pending.id) ?? SAVED_JOB_ID
    dispatch({ type: 'SELECT_CANDIDATE', candidateId: pending.id, jobId })
    setPending(null)
    navigate('/outreach')
  }

  const fromSavedOnly = Boolean(pending && !jobIdFor(state, pending.id))

  const dialog = (
    <ConfirmDialog
      open={Boolean(pending)}
      title={`Before you reach out to ${pending ? displayName(pending) : ''}`}
      confirmLabel="Open outreach workspace"
      cancelLabel="Not yet"
      confirmDisabled={!understood}
      onConfirm={confirm}
      onCancel={() => setPending(null)}
    >
      {pending && (
        <>
          <p>
            Recruitment status: <strong>{RECRUITMENT_LABEL[pending.recruitment]}</strong>. A strong research match doesn’t mean there’s an
            opening, and AI summaries can be wrong.
          </p>
          {fromSavedOnly && (
            <p className="dialog-warning">
              This researcher isn’t in your current search results. You can still prepare outreach with your notes and local writing checks;
              AI draft-from-notes needs a current Discover result.
            </p>
          )}
          {replacingDraft && <p className="dialog-warning">This replaces the outreach draft you started for another researcher.</p>}
          <label className="check-row">
            <input type="checkbox" checked={understood} onChange={(event) => setUnderstood(event.target.checked)} />
            <span>I reviewed this researcher’s evidence and understand that availability may be unconfirmed.</span>
          </label>
        </>
      )}
    </ConfirmDialog>
  )

  return { request, dialog }
}
