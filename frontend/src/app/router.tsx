import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import { AppShell } from '../components/AppShell'
import { ProfilePage } from '../pages/ProfilePage'
import { OutreachRoute, RequireDiscover } from './guards'

const ComparePage = lazy(() => import('../pages/ComparePage').then((m) => ({ default: m.ComparePage })))
const ResearcherPage = lazy(() => import('../pages/ResearcherPage').then((m) => ({ default: m.ResearcherPage })))
const SavedPage = lazy(() => import('../pages/SavedPage').then((m) => ({ default: m.SavedPage })))
const TrackerPage = lazy(() => import('../pages/TrackerPage').then((m) => ({ default: m.TrackerPage })))

function LazyPage({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<div className="page"><p className="muted">Loading…</p></div>}>{children}</Suspense>
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/profile" replace /> },
      { path: 'profile', element: <ProfilePage /> },
      {
        path: 'discover',
        element: (
          <LazyPage>
            <RequireDiscover />
          </LazyPage>
        ),
      },
      {
        path: 'discover/:candidateId',
        element: (
          <LazyPage>
            <ResearcherPage />
          </LazyPage>
        ),
      },
      { path: 'matches', element: <Navigate to="/discover" replace /> },
      {
        path: 'compare',
        element: (
          <LazyPage>
            <ComparePage />
          </LazyPage>
        ),
      },
      {
        path: 'saved',
        element: (
          <LazyPage>
            <SavedPage />
          </LazyPage>
        ),
      },
      {
        path: 'outreach',
        element: (
          <LazyPage>
            <OutreachRoute />
          </LazyPage>
        ),
      },
      {
        path: 'tracker',
        element: (
          <LazyPage>
            <TrackerPage />
          </LazyPage>
        ),
      },
      { path: '*', element: <Navigate to="/profile" replace /> },
    ],
  },
])
