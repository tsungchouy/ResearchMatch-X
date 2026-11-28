import { useEffect, useRef, useState } from 'react'
import { Bookmark, Compass, FlaskConical, PenLine, RotateCcw, UserRound } from 'lucide-react'
import { MotionConfig, motion } from 'motion/react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { useApp } from '../state/context'
import { CompareTray } from './CompareTray'
import { ConfirmDialog } from './ConfirmDialog'
import { InlineAlert } from './InlineAlert'

type ModeConfirm = 'demo' | 'live' | 'reset' | null

const NAV = [
  { to: '/discover', label: 'Discover', icon: Compass, match: (path: string) => path.startsWith('/discover') || path.startsWith('/compare') },
  { to: '/saved', label: 'Saved', longLabel: 'Saved Researchers', icon: Bookmark, match: (path: string) => path.startsWith('/saved') },
  { to: '/outreach', label: 'Outreach', longLabel: 'Outreach Workspace', icon: PenLine, match: (path: string) => path.startsWith('/outreach') || path.startsWith('/tracker') },
  { to: '/profile', label: 'Profile', longLabel: 'My Research Profile', icon: UserRound, match: (path: string) => path.startsWith('/profile') },
]

export function AppShell() {
  const { state, dispatch, resetSession } = useApp()
  const location = useLocation()
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState<ModeConfirm>(null)
  const routeNotice = (location.state as { notice?: string } | null)?.notice ?? null
  const notice = routeNotice ?? state.notice
  const isDemo = state.mode === 'demo'

  const hasWork = Boolean(state.profileDraft || state.resume.file || state.resume.text.trim() || state.saved.length || state.search)

  // History state survives reloads, so move redirect notices into app state right away.
  // Notices belong to the page they were shown on and clear when the path changes.
  const lastPath = useRef(location.pathname)
  useEffect(() => {
    const pathChanged = lastPath.current !== location.pathname
    lastPath.current = location.pathname
    if (routeNotice) {
      dispatch({ type: 'SET_NOTICE', notice: routeNotice })
      navigate(location.pathname, { replace: true, state: null })
    } else if (pathChanged) {
      dispatch({ type: 'SET_NOTICE', notice: null })
      window.scrollTo({ top: 0 })
    }
  }, [routeNotice, location.pathname, navigate, dispatch])

  function goLive() {
    setConfirm(null)
    resetSession('live')
    navigate('/profile', { replace: true })
  }

  function goDemo() {
    setConfirm(null)
    resetSession('demo', 'alex')
    navigate('/profile', { replace: true })
  }

  function requestDemo() {
    if (isDemo) {
      navigate('/profile')
      return
    }
    if (hasWork) setConfirm('demo')
    else goDemo()
  }

  function requestExitDemo() {
    if (hasWork) setConfirm('live')
    else goLive()
  }

  function startOver() {
    if (hasWork) setConfirm('reset')
    else goLive()
  }

  const discoverTarget = state.search ? '/discover' : '/profile'
  const confirmCopy =
    confirm === 'demo'
      ? {
          title: 'Open Demo version?',
          confirmLabel: 'Open Demo version',
          body: 'This clears your current session and loads fictional sample data. Nothing is presented as live university information.',
        }
      : confirm === 'live'
        ? {
            title: 'Exit Demo version?',
            confirmLabel: 'Exit Demo',
            body: 'This clears the sample session and returns you to the live product workflow.',
          }
        : {
            title: 'Start over?',
            confirmLabel: 'Start over',
            body: 'Your profile, results, saved researchers and any draft in this session will be cleared. Emails you saved to the outreach tracker stay in this browser.',
          }

  return (
    <MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 380, damping: 36 }}>
      <div className="app">
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <header className="topbar">
          <div className="topbar__inner glass">
            <Link to={discoverTarget} className="brand" aria-label="ResearchMatch home">
              <span className="brand__mark" aria-hidden="true">
                R
              </span>
              <span className="brand__name">ResearchMatch</span>
            </Link>
            <nav className="topnav" aria-label="Main">
              {NAV.map((item) => {
                const active = item.match(location.pathname)
                return (
                  <Link
                    key={item.to}
                    to={item.to === '/discover' ? discoverTarget : item.to}
                    className={`topnav__link${active ? ' is-active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                  >
                    {active && <motion.span layoutId="topnav-pill" className="topnav__pill" aria-hidden="true" />}
                    <span className="topnav__text">{item.longLabel ?? item.label}</span>
                    {item.to === '/saved' && state.saved.length > 0 && (
                      <span className="topnav__count">
                        {state.saved.length}
                        <span className="visually-hidden"> saved</span>
                      </span>
                    )}
                  </Link>
                )
              })}
            </nav>
            <div className="topbar__meta">
              {isDemo ? (
                <>
                  <span className="mode-tag mode-tag--demo">Demo · Sample data</span>
                  <button type="button" className="btn btn-ghost btn-sm topbar__mode-btn" onClick={requestExitDemo}>
                    Exit Demo
                  </button>
                </>
              ) : (
                <>
                  <span className="mode-tag mode-tag--live">Live</span>
                  <button type="button" className="btn btn-secondary btn-sm topbar__mode-btn" onClick={requestDemo}>
                    <FlaskConical size={14} aria-hidden="true" />
                    Demo version
                  </button>
                </>
              )}
              <button
                type="button"
                className="icon-btn"
                onClick={startOver}
                aria-label="Start over"
                title="Start over"
              >
                <RotateCcw size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>

        <main id="main" className="main">
          {notice && (
            <div className="page-notice">
              <InlineAlert
                tone="info"
                live
                actions={
                  <button type="button" className="btn-text" onClick={() => dispatch({ type: 'SET_NOTICE', notice: null })}>
                    Dismiss
                  </button>
                }
              >
                {notice}
              </InlineAlert>
            </div>
          )}
          <motion.div
            key={location.pathname.split('/').slice(0, 2).join('/')}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>

        <nav className="tabbar glass" aria-label="Main (mobile)">
          {NAV.map(({ to, label, icon: Icon, match }) => {
            const active = match(location.pathname)
            return (
              <Link
                key={to}
                to={to === '/discover' ? discoverTarget : to}
                className={`tabbar__link${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={20} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            )
          })}
        </nav>

        <CompareTray />

        <ConfirmDialog
          open={confirm !== null}
          title={confirmCopy.title}
          confirmLabel={confirmCopy.confirmLabel}
          cancelLabel="Keep working"
          onConfirm={() => (confirm === 'demo' ? goDemo() : goLive())}
          onCancel={() => setConfirm(null)}
        >
          <p>{confirmCopy.body}</p>
        </ConfirmDialog>
      </div>
    </MotionConfig>
  )
}
