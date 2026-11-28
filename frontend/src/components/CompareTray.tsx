import { Columns3, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, useLocation } from 'react-router'
import { displayName } from '../lib/format'
import { useApp } from '../state/context'
import { findCandidate, MAX_COMPARE } from '../state/reducer'

/** Floating tray that collects up to three researchers for side-by-side comparison. */
export function CompareTray() {
  const { state, dispatch } = useApp()
  const { pathname } = useLocation()
  const selected = state.compareIds.map((id) => findCandidate(state, id)).filter((cand) => cand !== undefined)
  const visible = selected.length > 0 && !pathname.startsWith('/compare') && !pathname.startsWith('/outreach')

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          className="compare-tray glass"
          aria-label="Comparison tray"
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
        >
          <div className="compare-tray__label">
            <Columns3 size={16} aria-hidden="true" />
            <span>
              Compare <span className="compare-tray__count">{selected.length}/{MAX_COMPARE}</span>
            </span>
          </div>
          <ul className="compare-tray__list">
            {selected.map((cand) => (
              <li key={cand.id} className="compare-tray__item">
                <span className="compare-tray__name">{displayName(cand)}</span>
                <button
                  type="button"
                  className="compare-tray__remove"
                  aria-label={`Remove ${displayName(cand)} from comparison`}
                  onClick={() => dispatch({ type: 'TOGGLE_COMPARE', candidateId: cand.id })}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          {selected.length >= 2 ? (
            <Link to="/compare" className="btn btn-primary btn-sm">
              Compare side by side
            </Link>
          ) : (
            <span className="compare-tray__hint">Add one more to compare</span>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
