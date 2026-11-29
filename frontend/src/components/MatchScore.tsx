import { matchScore } from '../lib/ranking'
import type { Candidate } from '../types/api'

/** Compact match score with optional breakdown. Keeps copy short on purpose. */
export function MatchScoreBadge({ candidate, details = false }: { candidate: Candidate; details?: boolean }) {
  const score = matchScore(candidate)
  return (
    <div className={`match-score${details ? ' match-score--details' : ''}`}>
      <div className="match-score__pill" title="Research fit from sourced signals — not admission odds">
        <span className="match-score__n">{score.total}</span>
        <span className="match-score__lbl">match</span>
      </div>
      {details && (
        <details className="match-score__why">
          <summary>Why</summary>
          <ul>
            {score.parts.map((part) => (
              <li key={part.key}>
                <span>
                  {part.label} {part.points}/{part.max}
                </span>
                <span className="muted">{part.note}</span>
              </li>
            ))}
          </ul>
          <p className="muted small">Excludes recruitment status.</p>
        </details>
      )}
    </div>
  )
}
