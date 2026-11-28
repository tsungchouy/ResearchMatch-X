import { citationNumbers } from '../lib/format'
import type { Candidate } from '../types/api'

interface SourceChipsProps {
  candidate: Candidate
  ids: string[]
  onSelect?: (sourceId: string) => void
}

/** Inline links from a claim to the source that supports it. */
export function SourceChips({ candidate, ids, onSelect }: SourceChipsProps) {
  const numbers = citationNumbers(candidate)
  const sources = ids.map((id) => candidate.sources.find((source) => source.id === id)).filter((source) => source !== undefined)
  if (!sources.length) return null
  return (
    <span className="source-chips">
      {sources.map((source) => {
        const number = numbers.get(source.id) ?? 0
        return onSelect ? (
          <button
            key={source.id}
            type="button"
            className="source-chip"
            aria-label={`View source ${number}: ${source.title}`}
            onClick={() => onSelect(source.id)}
          >
            <span className="source-chip__num">{number}</span>
            <span className="source-chip__title">{source.title}</span>
          </button>
        ) : (
          <span key={source.id} className="source-chip">
            <span className="source-chip__num">{number}</span>
            <span className="source-chip__title">{source.title}</span>
          </span>
        )
      })}
    </span>
  )
}
