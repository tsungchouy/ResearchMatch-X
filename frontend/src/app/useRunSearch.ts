import { useState } from 'react'
import { useNavigate } from 'react-router'
import { cleanProfile } from '../lib/validation'
import { createRequestKey, toErrorBody } from '../services/client'
import { useApp } from '../state/context'
import type { ApiErrorBody, Profile } from '../types/api'

/** Confirms the edited profile if needed, starts a search and opens Discover. Shared by onboarding and refinement. */
export function useRunSearch() {
  const { state, dispatch, service } = useApp()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<ApiErrorBody | null>(null)

  async function run(draft: Profile | null = state.profileDraft, dirty = state.profileDirty) {
    if (!draft) return
    const mode = state.mode
    setSubmitting(true)
    setError(null)
    try {
      let profile = state.confirmedProfile
      if (!profile || dirty) {
        profile = await service.confirmProfile(cleanProfile(draft))
        dispatch({ type: 'PROFILE_CONFIRMED', profile, mode })
      }
      const { jobId } = await service.startSearch(profile, createRequestKey())
      dispatch({ type: 'SEARCH_STARTED', jobId, profileId: profile.id, profileVersion: profile.version, mode })
      navigate('/discover')
      return true
    } catch (caught) {
      setError(toErrorBody(caught))
      return false
    } finally {
      setSubmitting(false)
    }
  }

  return { run, submitting, error, clearError: () => setError(null) }
}
