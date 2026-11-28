import { useRef, useState } from 'react'
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CircleDashed,
  Columns3,
  ExternalLink,
  GraduationCap,
  Lightbulb,
  PenLine,
  Users,
} from 'lucide-react'
import { motion } from 'motion/react'
import { Link, useParams } from 'react-router'
import { usePageHeading } from '../app/usePageHeading'
import { EvidenceTag } from '../components/EvidenceTag'
import { JourneyProgress } from '../components/JourneyProgress'
import { usePrepareOutreach } from '../components/PrepareOutreach'
import { RecruitmentBadge } from '../components/RecruitmentBadge'
import { SourceChips } from '../components/SourceChips'
import { SourceLink } from '../components/SourceLink'
import {
  citationNumbers,
  displayName,
  FIT_HELP,
  FIT_LABEL,
  formatDateTime,
  formatPageDate,
  NO_STUDENT_EVIDENCE,
  sourceKind,
  RECRUITMENT_HELP,
  RECRUITMENT_LABEL,
  STUDENT_KIND_LABEL,
} from '../lib/format'
import { useApp } from '../state/context'
import { findCandidate, MAX_COMPARE } from '../state/reducer'
import { schoolName, type Candidate, type Profile } from '../types/api'

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'why', label: 'Why this matches you' },
  { id: 'research', label: 'Research & publications' },
  { id: 'students', label: 'Student research' },
  { id: 'contributions', label: 'Potential contributions' },
  { id: 'opportunity', label: 'Opportunity status' },
  { id: 'sources', label: 'Sources & evidence' },
]

export function ResearcherPage() {
  const { candidateId = '' } = useParams()
  const { state } = useApp()
  const candidate = findCandidate(state, candidateId)
  const profile = state.confirmedProfile ?? state.profileDraft
  if (!candidate) return <MissingResearcher />
  return <ResearcherProfile key={candidate.id} candidate={candidate} profile={profile} />
}

function MissingResearcher() {
  const headingRef = usePageHeading('Researcher not found')
  return (
    <div className="page">
      <div className="empty card card--pad">
        <h1 ref={headingRef} tabIndex={-1} className="section-title">
          This researcher isn’t in your current results.
        </h1>
        <p className="muted">Results are replaced when you search again. Saved researchers stay available from Saved Researchers.</p>
        <div className="action-row">
          <Link to="/discover" className="btn btn-primary">
            Back to Discover
          </Link>
          <Link to="/saved" className="btn btn-ghost">
            Saved researchers
          </Link>
        </div>
      </div>
    </div>
  )
}

function ResearcherProfile({ candidate, profile }: { candidate: Candidate; profile: Profile | null }) {
  const { state, dispatch } = useApp()
  const name = displayName(candidate)
  const headingRef = usePageHeading(name)
  const [activeSource, setActiveSource] = useState<string | null>(null)
  const sourceRefs = useRef(new Map<string, HTMLLIElement>())
  const { request, dialog } = usePrepareOutreach()
  const numbers = citationNumbers(candidate)
  const isSaved = state.saved.some((cand) => cand.id === candidate.id)
  const comparing = state.compareIds.includes(candidate.id)
  const experiences = profile?.experiences ?? []
  const publications = candidate.publications ?? []
  const evidence = candidate.studentEvidence ?? []
  const contributions = candidate.contributions ?? []
  const homepage = candidate.sources.find((source) => source.id === candidate.homepageSourceId)
  const recruitmentSources = candidate.sources.filter((source) => candidate.recruitmentSourceIds.includes(source.id))
  const verifiedKind = sourceKind(candidate.mode)

  function showSource(sourceId: string) {
    setActiveSource(sourceId)
    requestAnimationFrame(() => {
      const node = sourceRefs.current.get(sourceId)
      node?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      node?.focus({ preventScroll: true })
    })
  }

  const expTitle = (id: string) => experiences.find((exp) => exp.id === id)?.title

  return (
    <div className="page page--wide">
      <JourneyProgress />
      <Link to={state.search ? '/discover' : '/saved'} className="back-link">
        <ArrowLeft size={15} aria-hidden="true" /> {state.search ? 'All researchers' : 'Saved researchers'}
      </Link>

      <header className="profile-hero card">
        <div className="profile-hero__main">
          <p className="r-card__meta">
            {schoolName(candidate.schoolId)}
            {candidate.mode === 'demo' && <span className="tag tag--sample">Sample</span>}
          </p>
          <h1 ref={headingRef} tabIndex={-1} className="profile-hero__name">
            <motion.span layoutId={`name-${candidate.id}`} className="r-card__name-text">
              {name}
            </motion.span>
          </h1>
          {candidate.lab && candidate.lab !== candidate.name && <p className="profile-hero__lab">{candidate.lab}</p>}
          <p className="profile-hero__summary">{candidate.researchSummary}</p>
        </div>
        <div className="profile-hero__actions">
          <button type="button" className="btn btn-primary" onClick={() => request(candidate)}>
            <PenLine size={16} aria-hidden="true" />
            Prepare outreach
          </button>
          <button type="button" className={`btn btn-secondary${isSaved ? ' is-active' : ''}`} aria-pressed={isSaved} onClick={() => dispatch({ type: 'TOGGLE_SAVED', candidate })}>
            {isSaved ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}
            {isSaved ? 'Saved' : 'Save'}
          </button>
          <button
            type="button"
            className={`btn btn-secondary${comparing ? ' is-active' : ''}`}
            aria-pressed={comparing}
            disabled={!comparing && state.compareIds.length >= MAX_COMPARE}
            onClick={() => dispatch({ type: 'TOGGLE_COMPARE', candidateId: candidate.id })}
          >
            <Columns3 size={16} aria-hidden="true" />
            {comparing ? 'In comparison' : 'Compare'}
          </button>
        </div>
      </header>

      <div className="profile-layout">
        <nav className="section-nav" aria-label="On this page">
          <ul>
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>{section.label}</a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="profile-sections">
          <section id="overview" className="p-section card" aria-labelledby="overview-title">
            <SectionHead id="overview-title" letter="A" title="Academic overview" />
            <dl className="facts">
              <div>
                <dt>University</dt>
                <dd>{schoolName(candidate.schoolId)}</dd>
              </div>
              <div>
                <dt>Department</dt>
                <dd>{candidate.department ?? <Unavailable />}</dd>
              </div>
              <div>
                <dt>{candidate.entityType === 'lab' ? 'Group' : 'Lab or group'}</dt>
                <dd>{candidate.lab ?? <Unavailable />}</dd>
              </div>
              <div>
                <dt>Research areas</dt>
                <dd>
                  {candidate.researchAreas?.length ? (
                    <ul className="area-list">
                      {candidate.researchAreas.map((area) => (
                        <li key={area} className="area">
                          {area}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Unavailable />
                  )}
                </dd>
              </div>
              <div>
                <dt>Official page</dt>
                <dd>
                  {homepage ? (
                    <SourceLink source={homepage} number={numbers.get(homepage.id) ?? 0} opened={state.openedSourceIds.includes(homepage.id)} onOpen={(id) => dispatch({ type: 'SOURCE_OPENED', sourceId: id })} />
                  ) : (
                    <Unavailable />
                  )}
                </dd>
              </div>
            </dl>
            <p className="section-foot">
              <EvidenceTag kind={verifiedKind} compact /> Only details that appear in the sources are shown.
            </p>
          </section>

          <section id="why" className="p-section card" aria-labelledby="why-title">
            <SectionHead id="why-title" letter="B" title="Why this researcher matches you" aside={<span className="fit-label" title={FIT_HELP}>{FIT_LABEL[candidate.fitLevel]}</span>} />
            <p className="section-intro">Each reason links something in your profile to what the sources say. The connection itself is an AI interpretation: check it against the source.</p>
            <ul className="reason-list reason-list--lg">
              {candidate.fitReasons.map((reason) => {
                const exps = reason.experienceIds.map(expTitle).filter(Boolean)
                return (
                  <li key={reason.text} className="reason">
                    <p className="reason__text">{reason.text}</p>
                    <div className="reason__grid">
                      <div>
                        <span className="reason__k">From your profile</span>
                        <span className="reason__v">{exps.length ? exps.join('; ') : `Interest: ${reason.interestTerms.join(', ')}`}</span>
                      </div>
                      <div>
                        <span className="reason__k">Evidence</span>
                        <span className="reason__v">
                          <SourceChips candidate={candidate} ids={reason.sourceIds} onSelect={showSource} />
                        </span>
                      </div>
                    </div>
                    <EvidenceTag kind="ai" compact />
                  </li>
                )
              })}
            </ul>
          </section>

          <section id="research" className="p-section card" aria-labelledby="research-title">
            <SectionHead id="research-title" letter="C" title="Research & publications" />
            {publications.length === 0 ? (
              <EmptyEvidence text="No publications or projects were found in the sources for this researcher. Check their official page for a full list." />
            ) : (
              <ol className="pub-list">
                {publications.map((pub) => (
                  <li key={pub.id} className="pub">
                    <p className="pub__title">{pub.title}</p>
                    <p className="pub__meta">
                      {[pub.authors.join(', '), pub.venue, pub.year].filter(Boolean).join(' · ') || 'Authors and year not listed in the source'}
                    </p>
                    {pub.relevance && (
                      <p className="pub__relevance">
                        <Lightbulb size={14} aria-hidden="true" />
                        <span>{pub.relevance}</span>
                        <EvidenceTag kind="ai" compact />
                      </p>
                    )}
                    <div className="pub__source">
                      <EvidenceTag kind={verifiedKind} compact />
                      <SourceChips candidate={candidate} ids={pub.sourceIds} onSelect={showSource} />
                    </div>
                  </li>
                ))}
              </ol>
            )}
            <p className="section-foot muted small">Listed because they relate to your interests, not because they are the researcher’s most important work.</p>
          </section>

          <section id="students" className="p-section card p-section--highlight" aria-labelledby="students-title">
            <SectionHead id="students-title" letter="D" title="Student research & collaboration" icon={<Users size={16} aria-hidden="true" />} />
            <p className="section-intro">
              Past work with students can help you judge whether this lab is a good fit for an undergraduate. We only show what a source states
              explicitly. We never assume a co-author is a student.
            </p>
            {evidence.length === 0 ? (
              <EmptyEvidence text={NO_STUDENT_EVIDENCE} hint="This doesn’t mean the lab doesn’t work with students, only that the sources we found don’t say. You could ask about it in your email." />
            ) : (
              <ul className="student-list">
                {evidence.map((item) => (
                  <li key={item.id} className="student-item">
                    <span className="student-item__kind">
                      <GraduationCap size={14} aria-hidden="true" />
                      {STUDENT_KIND_LABEL[item.kind]}
                    </span>
                    <p>{item.text}</p>
                    <div className="pub__source">
                      <EvidenceTag kind={verifiedKind} compact />
                      <SourceChips candidate={candidate} ids={item.sourceIds} onSelect={showSource} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section id="contributions" className="p-section card" aria-labelledby="contrib-title">
            <SectionHead id="contrib-title" letter="E" title="How your skills might contribute" aside={<EvidenceTag kind="ai-suggested" />} />
            <p className="section-intro">Possibilities suggested by AI from your profile and the documented research. These are not confirmed tasks or openings.</p>
            {contributions.length === 0 ? (
              <EmptyEvidence text="We couldn’t suggest specific contributions from the available sources." hint="Reading one of the researcher’s recent projects may help you see where your skills fit." />
            ) : (
              <ul className="contrib-list">
                {contributions.map((item) => (
                  <li key={item.area + item.text} className="contrib">
                    <p className="contrib__area">{item.area}</p>
                    <p className="contrib__text">{item.text}</p>
                    <div className="contrib__basis">
                      {item.skills.map((skill) => (
                        <span key={skill} className="pill pill--have">
                          {skill}
                        </span>
                      ))}
                      {item.experienceIds.map((id) => expTitle(id) && (
                        <span key={id} className="pill pill--have">
                          {expTitle(id)}
                        </span>
                      ))}
                    </div>
                    {item.skillsToDevelop.length > 0 && (
                      <p className="contrib__develop">
                        <span className="reason__k">You might need to develop</span>
                        {item.skillsToDevelop.map((skill) => (
                          <span key={skill} className="pill pill--develop">
                            {skill}
                          </span>
                        ))}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section id="opportunity" className="p-section card" aria-labelledby="opp-title">
            <SectionHead id="opp-title" letter="F" title="Research opportunity status" />
            <div className={`opportunity opportunity--${candidate.recruitment.replace('_', '-')}`}>
              <RecruitmentBadge status={candidate.recruitment} withHelp />
              <p className="opportunity__explain">{candidate.recruitmentExplanation}</p>
              <p className="opportunity__meaning">{RECRUITMENT_HELP[candidate.recruitment]}</p>
              {recruitmentSources.length > 0 ? (
                <ul className="opportunity__sources">
                  {recruitmentSources.map((source) => (
                    <li key={source.id}>
                      <SourceChips candidate={candidate} ids={[source.id]} onSelect={showSource} />
                      <span className="muted small">
                        {formatPageDate(source.publishedAt) ? `Page dated ${formatPageDate(source.publishedAt)}` : 'Page date not shown'} · retrieved{' '}
                        {formatDateTime(source.retrievedAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted small">
                  <CircleDashed size={13} aria-hidden="true" /> No source states the current recruiting status.
                </p>
              )}
            </div>
            <p className="callout">Research fit and recruitment are separate. A strong match never means a professor is recruiting.</p>
            {candidate.unknowns.length > 0 && (
              <>
                <h3 className="mini-title">Still to confirm</h3>
                <ul className="check-list">
                  {candidate.unknowns.map((unknown) => (
                    <li key={unknown}>{unknown}</li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section id="sources" className="p-section card" aria-labelledby="sources-title">
            <SectionHead id="sources-title" letter="G" title="Sources & evidence" />
            <p className="section-intro">
              {candidate.mode === 'demo'
                ? 'These are fictional sample sources for the demo. They are not live university pages.'
                : 'Source summaries are AI paraphrases, not quotations. Open each page to confirm what it says.'}
            </p>
            <ol className="source-list">
              {candidate.sources.map((source) => (
                <li
                  key={source.id}
                  ref={(node) => {
                    if (node) sourceRefs.current.set(source.id, node)
                    else sourceRefs.current.delete(source.id)
                  }}
                  tabIndex={-1}
                  className={`source-item${activeSource === source.id ? ' is-active' : ''}`}
                >
                  <SourceLink source={source} number={numbers.get(source.id) ?? 0} opened={state.openedSourceIds.includes(source.id)} onOpen={(id) => dispatch({ type: 'SOURCE_OPENED', sourceId: id })} detailed />
                  {source.summary && <p className="source-item__summary">{source.summary}</p>}
                  <p className="source-item__dates">
                    Retrieved {formatDateTime(source.retrievedAt)} · {formatPageDate(source.publishedAt) ? `page dated ${formatPageDate(source.publishedAt)}` : 'page date not shown'}
                  </p>
                </li>
              ))}
            </ol>
            {candidate.mode !== 'demo' && (
              <p className="section-foot muted small">
                <ExternalLink size={13} aria-hidden="true" /> If a link is broken or moved, search the university site for the researcher’s name.
              </p>
            )}
          </section>
        </div>

        <aside className="glance" aria-label="At a glance">
          <details className="glance__details card">
            <summary className="glance__summary">
              <span className="mini-title">At a glance</span>
              <span className="muted small glance__summary-meta">
                {FIT_LABEL[candidate.fitLevel]} · {RECRUITMENT_LABEL[candidate.recruitment]}
              </span>
            </summary>
            <div className="glance__body">
              <dl className="glance__list">
                <div>
                  <dt>Research overlap</dt>
                  <dd>{FIT_LABEL[candidate.fitLevel]}</dd>
                </div>
                <div>
                  <dt>Opportunity</dt>
                  <dd>
                    <RecruitmentBadge status={candidate.recruitment} />
                  </dd>
                </div>
                <div>
                  <dt>Student involvement</dt>
                  <dd>{evidence.length ? `${evidence.length} documented record${evidence.length === 1 ? '' : 's'}` : 'Not verified'}</dd>
                </div>
                <div>
                  <dt>Evidence</dt>
                  <dd>
                    {candidate.sources.length} source{candidate.sources.length === 1 ? '' : 's'} · {publications.length} publication
                    {publications.length === 1 ? '' : 's'}
                  </dd>
                </div>
              </dl>
              <button type="button" className="btn btn-primary btn-block" onClick={() => request(candidate)}>
                Prepare outreach
              </button>
              <p className="muted small">You’ll write your own motivation first. Nothing is generated automatically.</p>
            </div>
          </details>
        </aside>
      </div>
      {dialog}
    </div>
  )
}

function SectionHead({ id, letter, title, aside, icon }: { id: string; letter: string; title: string; aside?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="p-section__head">
      <span className="p-section__letter" aria-hidden="true">
        {letter}
      </span>
      <h2 id={id} className="p-section__title">
        {icon}
        {title}
      </h2>
      {aside && <div className="p-section__aside">{aside}</div>}
    </div>
  )
}

function Unavailable() {
  return <EvidenceTag kind="unavailable" compact />
}

function EmptyEvidence({ text, hint }: { text: string; hint?: string }) {
  return (
    <div className="empty-evidence">
      <CircleDashed size={18} aria-hidden="true" />
      <div>
        <p className="empty-evidence__text">{text}</p>
        {hint && <p className="muted small">{hint}</p>}
      </div>
    </div>
  )
}
