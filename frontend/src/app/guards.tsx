import { lazy } from 'react'
import { Navigate } from 'react-router'
import { useApp } from '../state/context'
import { findCandidate } from '../state/reducer'

const DiscoverPage = lazy(() => import('../pages/DiscoverPage').then((m) => ({ default: m.DiscoverPage })))
const OutreachPage = lazy(() => import('../pages/OutreachPage').then((m) => ({ default: m.OutreachPage })))
const OutreachIndex = lazy(() => import('../pages/OutreachPage').then((m) => ({ default: m.OutreachIndex })))

export function RequireDiscover() {
  const { state } = useApp()
  if (!state.confirmedProfile || !state.search) {
    return <Navigate to="/profile" replace state={{ notice: 'Review your research profile and choose Discover researchers to see results.' }} />
  }
  return <DiscoverPage />
}

/** Without a chosen researcher the workspace shows the shortlist instead of redirecting away. */
export function OutreachRoute() {
  const { state } = useApp()
  const selection = state.selection
  const candidate = selection ? findCandidate(state, selection.candidateId) : undefined
  if (!state.confirmedProfile || !selection || !candidate) return <OutreachIndex />
  return <OutreachPage key={candidate.id} candidate={candidate} />
}
