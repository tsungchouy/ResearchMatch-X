import { useState } from 'react'
import { ArrowUpRight, Pin, X } from 'lucide-react'
import { Link } from 'react-router'
import { usePageHeading } from '../app/usePageHeading'
import { JourneyProgress } from '../components/JourneyProgress'
import { PageHeader } from '../components/PageHeader'
import { usePrepareOutreach } from '../components/PrepareOutreach'
import { RecruitmentBadge } from '../components/RecruitmentBadge'
import { displayName, FIT_LABEL, NO_STUDENT_EVIDENCE } from '../lib/format'
import { useApp } from '../state/context'
import { findCandidate } from '../state/reducer'
import { schoolName, type Candidate } from '../types/api'

interface Row {
  id: string
  label: string
  render: (cand: Candidate) => React.ReactNode
}

const ROWS: Row[] = [
  {
    id: 'where',
    label: 'University & department',
    render: (cand) => (
      <>
        {schoolName(cand.schoolId)}
        {cand.department && <span className="muted"> · {cand.department.replace(/\s*\(sample\)$/i, '')}</span>}
      </>
    ),
  },
  {
    id: 'areas',
    label: 'Research areas',
    render: (cand) => (cand.researchAreas?.length ? cand.researchAreas.join(', ') : <span className="muted">Not listed in sources</span>),
  },
  { id: 'overlap', label: 'Research overlap', render: (cand) => FIT_LABEL[cand.fitLevel] },
  {
    id: 'why',
    label: 'Connection to you (AI interpretation)',
    render: (cand) => cand.fitReasons[0]?.text ?? <span className="muted">No reason given</span>,
  },
  {
    id: 'pubs',
    label: 'Relevant publications',
    render: (cand) =>
      cand.publications?.length ? (
        <ul className="cmp-list">
          {cand.publications.map((pub) => (
            <li key={pub.id}>
              {pub.title}
              {pub.year && <span className="muted"> · {pub.year}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <span className="muted">None found in sources</span>
      ),
  },
  {
    id: 'students',
    label: 'Student involvement',
    render: (cand) =>
      cand.studentEvidence?.length ? (
        <ul className="cmp-list">
          {cand.studentEvidence.map((item) => (
            <li key={item.id}>{item.text}</li>
          ))}
        </ul>
      ) : (
        <span className="muted">{NO_STUDENT_EVIDENCE}</span>
      ),
  },
  {
    id: 'contrib',
    label: 'Where your skills might fit (AI-suggested)',
    render: (cand) =>
      cand.contributions?.length ? (
        <ul className="cmp-list">
          {cand.contributions.map((item) => (
            <li key={item.area}>{item.area}</li>
          ))}
        </ul>
      ) : (
        <span className="muted">No suggestion from available sources</span>
      ),
  },
  { id: 'status', label: 'Opportunity status', render: (cand) => <RecruitmentBadge status={cand.recruitment} /> },
  {
    id: 'unknowns',
    label: 'Still to confirm',
    render: (cand) =>
      cand.unknowns.length ? (
        <ul className="cmp-list">
          {cand.unknowns.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <span className="muted">Nothing noted</span>
      ),
  },
  { id: 'sources', label: 'Sources', render: (cand) => `${cand.sources.length} source page${cand.sources.length === 1 ? '' : 's'}` },
]

export function ComparePage() {
  const { state, dispatch } = useApp()
  const headingRef = usePageHeading('Compare researchers')
  const [pinned, setPinned] = useState<string[]>([])
  const { request, dialog } = usePrepareOutreach()
  const candidates = state.compareIds.map((id) => findCandidate(state, id)).filter(Boolean) as Candidate[]
  const rows = [...ROWS.filter((row) => pinned.includes(row.id)), ...ROWS.filter((row) => !pinned.includes(row.id))]

  const header = (
    <PageHeader
      eyebrow="Step 3 · Explore & compare"
      title="Compare researchers"
      headingRef={headingRef}
      lede="Side by side, using the same evidence as each profile. There’s no overall winner: pin the rows that matter most to you and decide for yourself."
    />
  )

  if (candidates.length < 2) {
    return (
      <div className="page">
        <JourneyProgress />
        {header}
        <div className="empty card card--pad">
          <h2 className="section-title">Choose at least two researchers to compare.</h2>
          <p className="muted">
            {candidates.length === 1 ? `${displayName(candidates[0])} is selected. ` : ''}Use “Compare” on a researcher card. You can compare up to three.
          </p>
          <div className="action-row">
            <Link to={state.search ? '/discover' : '/profile'} className="btn btn-secondary">
              Back to Discover
            </Link>
            {state.saved.length > 0 && (
              <Link to="/saved" className="btn btn-ghost">
                Saved researchers
              </Link>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page page--wide">
      <JourneyProgress />
      {header}
      <div className="cmp-scroll" role="region" aria-label="Comparison table" tabIndex={0}>
        <table className="cmp" style={{ '--cols': candidates.length } as React.CSSProperties}>
          <caption className="visually-hidden">Comparison of {candidates.map(displayName).join(', ')}</caption>
          <thead>
            <tr>
              <td className="cmp__corner">
                <span className="muted small">Pin a row to move it to the top.</span>
              </td>
              {candidates.map((cand) => (
                <th key={cand.id} scope="col" className="cmp__head">
                  <span className="cmp__school">
                    {schoolName(cand.schoolId)}
                    {cand.mode === 'demo' && <span className="tag tag--sample">Sample</span>}
                  </span>
                  <Link to={`/discover/${encodeURIComponent(cand.id)}`} className="cmp__name">
                    {displayName(cand)}
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                  <div className="cmp__actions">
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => request(cand)}>
                      Prepare outreach
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn--sm"
                      aria-label={`Remove ${displayName(cand)} from comparison`}
                      onClick={() => dispatch({ type: 'TOGGLE_COMPARE', candidateId: cand.id })}
                    >
                      <X size={15} aria-hidden="true" />
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const isPinned = pinned.includes(row.id)
              return (
                <tr key={row.id} className={isPinned ? 'is-pinned' : undefined}>
                  <th scope="row" className="cmp__label">
                    <button
                      type="button"
                      className={`pin-btn${isPinned ? ' is-on' : ''}`}
                      aria-pressed={isPinned}
                      aria-label={`${isPinned ? 'Unpin' : 'Pin'} ${row.label}`}
                      onClick={() => setPinned((current) => (isPinned ? current.filter((id) => id !== row.id) : [...current, row.id]))}
                    >
                      <Pin size={13} aria-hidden="true" />
                    </button>
                    {row.label}
                  </th>
                  {candidates.map((cand) => (
                    <td key={cand.id} className="cmp__cell">
                      {row.render(cand)}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="muted small">Open a profile to see the sources behind each row.</p>
      {dialog}
    </div>
  )
}
