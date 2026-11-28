import { Bookmark } from 'lucide-react'
import { Link } from 'react-router'
import { usePageHeading } from '../app/usePageHeading'
import { JourneyProgress } from '../components/JourneyProgress'
import { PageHeader } from '../components/PageHeader'
import { ResearcherCard } from '../components/ResearcherCard'
import { useApp } from '../state/context'
import { MAX_COMPARE } from '../state/reducer'

export function SavedPage() {
  const { state, dispatch } = useApp()
  const headingRef = usePageHeading('Saved researchers')
  const experiences = (state.confirmedProfile ?? state.profileDraft)?.experiences ?? []
  const currentIds = new Set(state.search?.job?.candidates.map((cand) => cand.id) ?? [])

  return (
    <div className="page">
      <JourneyProgress />
      <PageHeader
        eyebrow="Step 3 · Explore & compare"
        title="Saved researchers"
        headingRef={headingRef}
        lede="A shortlist to read more about and compare. Saved researchers stay here when you refine your search."
        actions={
          state.compareIds.length >= 2 ? (
            <Link to="/compare" className="btn btn-primary">
              Compare {state.compareIds.length} researchers
            </Link>
          ) : undefined
        }
      />

      {state.saved.length === 0 ? (
        <div className="empty card card--pad">
          <Bookmark size={22} aria-hidden="true" className="empty__icon" />
          <h2 className="section-title">No saved researchers yet.</h2>
          <p className="muted">Use the bookmark on a researcher card to keep them here while you explore.</p>
          <Link to={state.search ? '/discover' : '/profile'} className="btn btn-secondary">
            {state.search ? 'Back to Discover' : 'Set up your research profile'}
          </Link>
        </div>
      ) : (
        <>
          {state.compareIds.length < 2 && <p className="muted small">Select two or three researchers to compare them side by side.</p>}
          <ol className="card-list">
            {state.saved.map((candidate) => (
              <ResearcherCard
                key={candidate.id}
                candidate={candidate}
                experiences={experiences}
                saved
                stale={state.search ? !currentIds.has(candidate.id) : false}
                comparing={state.compareIds.includes(candidate.id)}
                compareFull={state.compareIds.length >= MAX_COMPARE}
                onToggleSave={() => dispatch({ type: 'TOGGLE_SAVED', candidate })}
                onToggleCompare={() => dispatch({ type: 'TOGGLE_COMPARE', candidateId: candidate.id })}
              />
            ))}
          </ol>
        </>
      )}
    </div>
  )
}
