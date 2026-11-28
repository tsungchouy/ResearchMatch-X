import { Check } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { useApp } from '../state/context'

type StepId = 'profile' | 'discover' | 'explore' | 'outreach'

/** Where the student is in the journey. Every unlocked step stays reachable; nothing is a forced wizard. */
export function JourneyProgress() {
  const { state } = useApp()
  const { pathname } = useLocation()
  const hasResults = Boolean(state.search)
  const current: StepId = pathname.startsWith('/profile')
    ? 'profile'
    : pathname === '/discover'
      ? 'discover'
      : pathname.startsWith('/discover/') || pathname.startsWith('/compare') || pathname.startsWith('/saved')
        ? 'explore'
        : 'outreach'

  const steps: { id: StepId; label: string; to: string; done: boolean; unlocked: boolean }[] = [
    { id: 'profile', label: 'Research profile', to: '/profile', done: Boolean(state.confirmedProfile), unlocked: true },
    { id: 'discover', label: 'Discover', to: '/discover', done: hasResults && current !== 'discover', unlocked: hasResults },
    {
      id: 'explore',
      label: 'Explore & compare',
      to: state.compareIds.length >= 2 ? '/compare' : '/saved',
      done: Boolean(state.selection),
      unlocked: hasResults || state.saved.length > 0,
    },
    { id: 'outreach', label: 'Prepare outreach', to: '/outreach', done: false, unlocked: Boolean(state.selection) },
  ]

  return (
    <nav className="journey" aria-label="Research journey">
      <ol className="journey__list">
        {steps.map((step, index) => {
          const isCurrent = step.id === current
          const content = (
            <>
              <span className="journey__marker" aria-hidden="true">
                {step.done && !isCurrent ? <Check size={12} strokeWidth={2.5} /> : index + 1}
              </span>
              <span className="journey__label">{step.label}</span>
            </>
          )
          return (
            <li key={step.id} className={`journey__step${isCurrent ? ' is-current' : ''}${step.done ? ' is-done' : ''}`}>
              {step.unlocked && !isCurrent ? (
                <Link to={step.to} className="journey__link">
                  {content}
                </Link>
              ) : (
                <span className="journey__link" aria-current={isCurrent ? 'step' : undefined} aria-disabled={!step.unlocked || undefined}>
                  {content}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
