import { useId, useState } from 'react'
import { ArrowUpRight, Bookmark, BookmarkCheck, ChevronDown, CircleCheck, CircleDashed, Columns3, Undo2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router'
import { displayName, FIT_LABEL, shortSchool, sourceKind } from '../lib/format'
import { evidenceSignals } from '../lib/ranking'
import type { Candidate, Experience } from '../types/api'
import { EvidenceTag } from './EvidenceTag'
import { RecruitmentBadge } from './RecruitmentBadge'
import { SourceChips } from './SourceChips'

interface ResearcherCardProps {
  candidate: Candidate
  experiences: Experience[]
  saved: boolean
  comparing: boolean
  compareFull: boolean
  dismissed?: boolean
  stale?: boolean
  onToggleSave: () => void
  onToggleCompare: () => void
  onDismiss?: () => void
  onRestore?: () => void
}

export function ResearcherCard({
  candidate,
  experiences,
  saved,
  comparing,
  compareFull,
  dismissed,
  stale,
  onToggleSave,
  onToggleCompare,
  onDismiss,
  onRestore,
}: ResearcherCardProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const headingId = `card-${candidate.id}`
  const name = displayName(candidate)

  if (dismissed) {
    return (
      <li className="r-card r-card--dismissed">
        <p>
          <strong>{name}</strong> hidden as not relevant.
        </p>
        <button type="button" className="btn-text" onClick={onRestore}>
          <Undo2 size={14} aria-hidden="true" /> Undo
        </button>
      </li>
    )
  }

  const [first, ...rest] = candidate.fitReasons
  const linked = (ids: string[]) => ids.map((id) => experiences.find((exp) => exp.id === id)?.title).filter(Boolean) as string[]
  const pubs = candidate.publications ?? []
  const signals = evidenceSignals(candidate)

  return (
    <motion.li className={`r-card${comparing ? ' is-comparing' : ''}`} aria-labelledby={headingId}>
      <div className="r-card__top">
        <div className="r-card__identity">
          <p className="r-card__meta">
            {shortSchool(candidate.schoolId)}
            {candidate.department ? ` · ${candidate.department.replace(/\s*\(sample\)$/i, '')}` : ''}
            {candidate.mode === 'demo' && <span className="tag tag--sample">Sample</span>}
            {stale && <span className="tag">From an earlier search</span>}
          </p>
          <h3 id={headingId} className="r-card__name">
            <motion.span layoutId={`name-${candidate.id}`} className="r-card__name-text">
              {name}
            </motion.span>
          </h3>
          {candidate.lab && candidate.lab !== candidate.name && <p className="r-card__lab">{candidate.lab}</p>}
        </div>
        <div className="r-card__quick">
          <button
            type="button"
            className={`icon-btn${saved ? ' is-on' : ''}`}
            aria-pressed={saved}
            aria-label={saved ? `Remove ${name} from saved` : `Save ${name}`}
            onClick={onToggleSave}
          >
            {saved ? <BookmarkCheck size={17} aria-hidden="true" /> : <Bookmark size={17} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {(candidate.researchAreas?.length ?? 0) > 0 && (
        <ul className="area-list" aria-label="Research areas">
          {candidate.researchAreas!.map((area) => (
            <li key={area} className="area">
              {area}
            </li>
          ))}
        </ul>
      )}

      {first && (
        <div className="r-card__why">
          <p className="r-card__why-label">Why you might consider them</p>
          <p className="r-card__why-text">{first.text}</p>
        </div>
      )}

      <ul className="signal-list" aria-label="Evidence at a glance">
        <li className="signal signal--fit">{FIT_LABEL[candidate.fitLevel]}</li>
        {signals.map((signal) => (
          <li key={signal.label} className={`signal${signal.present ? '' : ' signal--absent'}`}>
            {signal.present ? <CircleCheck size={13} aria-hidden="true" /> : <CircleDashed size={13} aria-hidden="true" />}
            {signal.label}
          </li>
        ))}
      </ul>

      <div className="r-card__status">
        <RecruitmentBadge status={candidate.recruitment} />
        <span className="r-card__status-note">{candidate.recruitment === 'unknown' ? 'Research fit doesn’t confirm an opening.' : candidate.recruitmentExplanation}</span>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            className="r-card__more"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <div className="r-card__more-inner">
              <h4 className="mini-title">How this connects to you</h4>
              <ul className="reason-list">
                {[first, ...rest].filter(Boolean).map((reason) => {
                  const exps = linked(reason.experienceIds)
                  return (
                    <li key={reason.text} className="reason">
                      <p>{reason.text}</p>
                      <div className="reason__meta">
                        <EvidenceTag kind="ai" compact />
                        {exps.length > 0 && <span className="reason__basis">Your experience: {exps.join('; ')}</span>}
                        <SourceChips candidate={candidate} ids={reason.sourceIds} />
                      </div>
                    </li>
                  )
                })}
              </ul>
              {pubs.length > 0 && (
                <>
                  <h4 className="mini-title">Relevant publications</h4>
                  <ul className="pub-mini">
                    {pubs.slice(0, 2).map((pub) => (
                      <li key={pub.id}>
                        <span className="pub-mini__title">{pub.title}</span>
                        {pub.year && <span className="pub-mini__year"> · {pub.year}</span>}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <p className="r-card__source-note">
                <EvidenceTag kind={sourceKind(candidate.mode)} compact /> {candidate.sources.length} source{candidate.sources.length === 1 ? '' : 's'} behind this
                recommendation.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="r-card__actions">
        <Link to={`/discover/${encodeURIComponent(candidate.id)}`} className="btn btn-secondary btn-sm" aria-describedby={headingId}>
          View full profile
          <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
        <button type="button" className="btn-text" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((value) => !value)}>
          {open ? 'Less' : 'Reasons and evidence'}
          <ChevronDown size={15} aria-hidden="true" className={`chev${open ? ' is-open' : ''}`} />
        </button>
        <span className="r-card__spacer" />
        <label className={`compare-toggle${comparing ? ' is-on' : ''}${!comparing && compareFull ? ' is-disabled' : ''}`}>
          <input
            type="checkbox"
            checked={comparing}
            disabled={!comparing && compareFull}
            onChange={onToggleCompare}
            aria-describedby={headingId}
          />
          <Columns3 size={14} aria-hidden="true" />
          Compare
        </label>
        {onDismiss && (
          <button type="button" className="btn-text btn-text--muted" aria-describedby={headingId} onClick={onDismiss}>
            Not relevant
          </button>
        )}
      </div>
    </motion.li>
  )
}
