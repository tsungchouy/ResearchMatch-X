import { useState } from 'react'
import { useNavigate } from 'react-router'
import { cleanProfile } from '../lib/validation'
import { createRequestKey, toErrorBody } from '../services/client'
import { useApp } from '../state/context'
import type { ApiErrorBody, Profile } from '../types/api'

function needsReconfirm(code: string): boolean {
  return code === 'PROFILE_NOT_CONFIRMED' || code === 'PROFILE_VERSION_MISMATCH' || code === 'PROFILE_NOT_FOUND'
}

/** Confirms the edited profile if needed, starts a search and opens Discover. Shared by onboarding and refinement. */
export function useRunSearch() {
  const { state, dispatch, service } = useApp()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<ApiErrorBody | null>(null)

  async function confirm(source: Profile) {
    const profile = await service.confirmProfile(cleanProfile(source))
    dispatch({ type: 'PROFILE_CONFIRMED', profile, mode: state.mode })
    return profile
  }

  async function run(draft: Profile | null = state.profileDraft, dirty = state.profileDirty) {
    const source = draft ?? state.confirmedProfile
    if (!source) return false
    const mode = state.mode
    setSubmitting(true)
    setError(null)
    try {
      let profile = state.confirmedProfile
      if (!profile || dirty) {
        profile = await confirm(source)
      }
      try {
        const { jobId } = await service.startSearch(profile, createRequestKey())
        dispatch({ type: 'SEARCH_STARTED', jobId, profileId: profile.id, profileVersion: profile.version, mode })
        navigate('/discover')
        return true
      } catch (caught) {
        // Backend sessions are in-memory — a restart leaves the browser with a confirmed
        // profile the server no longer knows. Re-confirm once, then retry search.
        const body = toErrorBody(caught)
        if (!needsReconfirm(body.code)) throw caught
        profile = await confirm(source)
        const { jobId } = await service.startSearch(profile, createRequestKey())
        dispatch({ type: 'SEARCH_STARTED', jobId, profileId: profile.id, profileVersion: profile.version, mode })
        navigate('/discover')
        return true
      }
    } catch (caught) {
      setError(toErrorBody(caught))
      return false
    } finally {
      setSubmitting(false)
    }
  }

  return { run, submitting, error, clearError: () => setError(null) }
}
