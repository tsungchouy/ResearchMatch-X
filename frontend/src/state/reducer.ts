import type { PresetId } from '../fixtures/demo'
import type { ApiErrorBody, Candidate, EmailDraft, Motivation, Profile, Recruitment, SchoolId, SearchJob } from '../types/api'
import { TERMINAL_STATUSES } from '../types/api'

export type AppMode = 'live' | 'demo'

/** Where a profile detail came from, so AI-inferred information is never silently treated as fact. */
export type Origin = 'resume' | 'ai' | 'student'
export type ProfileField = 'name' | 'institution' | 'degreeYear' | 'major'

export interface ProfileMeta {
  fields: Partial<Record<ProfileField, Origin>>
  skills: Record<string, Origin>
  experiences: Record<string, Origin>
  interests: Record<string, Origin>
  dismissedSuggestions: string[]
}

export interface SearchState {
  jobId: string
  profileId: string
  profileVersion: number
  mode: AppMode
  job: SearchJob | null
  /** Results from the job this one retries, shown until the retry reports back. */
  previousJob: SearchJob | null
  error: ApiErrorBody | null
}

export type OutreachStep = 1 | 2 | 3 | 4

export const REVIEW_ITEMS = ['motivation', 'references', 'experience', 'request', 'generic'] as const
export type ReviewItem = (typeof REVIEW_ITEMS)[number]

export interface OutreachInputs {
  step: OutreachStep
  selectedExperienceIds: string[]
  /** Publication ids or `area:<name>` the student wants to discuss. */
  discussIds: string[]
  /** Publication ids the student says they have actually read. */
  readIds: string[]
  motivation: Motivation
  signatureName: string
  availability: string
  review: Partial<Record<ReviewItem, boolean>>
}

export interface DraftState {
  email: EmailDraft | null
  subject: string
  body: string
  edited: boolean
  stale: boolean
  status: 'idle' | 'loading' | 'error'
  error: ApiErrorBody | null
  requestKey: string | null
}

export interface Selection {
  candidateId: string
  jobId: string
  reviewConfirmed: boolean
}

/** Relative importance used only to order results. 0 = less, 1 = normal, 2 = more. */
export interface Priorities {
  interests: number
  skills: number
  students: number
}

export interface AppState {
  sessionId: string
  mode: AppMode
  demoPreset: PresetId | null
  health: { checked: boolean; reachable: boolean; liveConfigured: boolean }
  resume: { tab: 'pdf' | 'text'; file: File | null; text: string }
  extraction: { status: 'idle' | 'loading' | 'error'; error: ApiErrorBody | null; token: string | null }
  profileDraft: Profile | null
  profileMeta: ProfileMeta
  confirmedProfile: Profile | null
  reviewChecked: boolean
  profileDirty: boolean
  search: SearchState | null
  dismissedIds: string[]
  filters: { school: SchoolId | 'all'; recruitment: Recruitment | 'all' }
  priorities: Priorities
  openedSourceIds: string[]
  saved: Candidate[]
  compareIds: string[]
  selection: Selection | null
  outreach: OutreachInputs
  draft: DraftState
  notice: string | null
}

export const MAX_COMPARE = 3

export const emptyMotivation: Motivation = { interest: '', connection: '', contribute: '', question: '' }

export const emptyOutreach: OutreachInputs = {
  step: 1,
  selectedExperienceIds: [],
  discussIds: [],
  readIds: [],
  motivation: emptyMotivation,
  signatureName: '',
  availability: '',
  review: {},
}

export const emptyDraft: DraftState = {
  email: null,
  subject: '',
  body: '',
  edited: false,
  stale: false,
  status: 'idle',
  error: null,
  requestKey: null,
}

export const emptyMeta: ProfileMeta = { fields: {}, skills: {}, experiences: {}, interests: {}, dismissedSuggestions: [] }

export const defaultPriorities: Priorities = { interests: 1, skills: 1, students: 1 }

export function initialState(sessionId: string, notice: string | null = null): AppState {
  return {
    sessionId,
    mode: 'live',
    demoPreset: null,
    health: { checked: false, reachable: false, liveConfigured: false },
    resume: { tab: 'pdf', file: null, text: '' },
    extraction: { status: 'idle', error: null, token: null },
    profileDraft: null,
    profileMeta: emptyMeta,
    confirmedProfile: null,
    reviewChecked: false,
    profileDirty: false,
    search: null,
    dismissedIds: [],
    filters: { school: 'all', recruitment: 'all' },
    priorities: defaultPriorities,
    openedSourceIds: [],
    saved: [],
    compareIds: [],
    selection: null,
    outreach: emptyOutreach,
    draft: emptyDraft,
    notice,
  }
}

export type Action =
  | { type: 'HEALTH_LOADED'; reachable: boolean; liveConfigured: boolean }
  | { type: 'RESET_SESSION'; sessionId: string; mode: AppMode; preset?: PresetId; profile?: Profile }
  | { type: 'SET_RESUME_TAB'; tab: 'pdf' | 'text' }
  | { type: 'SET_RESUME_FILE'; file: File | null }
  | { type: 'SET_RESUME_TEXT'; text: string }
  | { type: 'EXTRACT_START'; token: string }
  | { type: 'EXTRACT_SUCCESS'; token: string; profile: Profile }
  | { type: 'EXTRACT_FAILURE'; token: string; error: ApiErrorBody }
  | { type: 'EDIT_PROFILE'; profile: Profile }
  | { type: 'ACCEPT_SUGGESTED_INTEREST'; term: string }
  | { type: 'DISMISS_SUGGESTED_INTEREST'; term: string }
  | { type: 'SET_REVIEW_CHECKED'; checked: boolean }
  | { type: 'DISCARD_PROFILE_EDITS' }
  | { type: 'PROFILE_CONFIRMED'; profile: Profile; mode: AppMode }
  | { type: 'SEARCH_STARTED'; jobId: string; profileId: string; profileVersion: number; mode: AppMode; retry?: boolean }
  | { type: 'SEARCH_UPDATED'; jobId: string; job: SearchJob }
  | { type: 'SEARCH_ERROR'; jobId: string; error: ApiErrorBody }
  | { type: 'SEARCH_RESUME_POLLING'; jobId: string }
  | { type: 'SET_FILTER'; school?: SchoolId | 'all'; recruitment?: Recruitment | 'all' }
  | { type: 'CLEAR_FILTERS' }
  | { type: 'SET_PRIORITIES'; priorities: Partial<Priorities> }
  | { type: 'DISMISS_CANDIDATE'; candidateId: string }
  | { type: 'RESTORE_CANDIDATE'; candidateId: string }
  | { type: 'SOURCE_OPENED'; sourceId: string }
  | { type: 'TOGGLE_SAVED'; candidate: Candidate }
  | { type: 'TOGGLE_COMPARE'; candidateId: string }
  | { type: 'CLEAR_COMPARE' }
  | { type: 'SELECT_CANDIDATE'; candidateId: string; jobId: string }
  | { type: 'SET_OUTREACH'; patch: Partial<OutreachInputs> }
  | { type: 'SET_MOTIVATION'; patch: Partial<Motivation> }
  | { type: 'TOGGLE_OUTREACH_ID'; list: 'discussIds' | 'readIds' | 'selectedExperienceIds'; id: string; on: boolean }
  | { type: 'SET_REVIEW_ITEM'; item: ReviewItem; checked: boolean }
  | { type: 'DRAFT_START'; key: string }
  | { type: 'DRAFT_SUCCESS'; key: string; draft: EmailDraft }
  | { type: 'DRAFT_FAILURE'; key: string; error: ApiErrorBody }
  | { type: 'EDIT_DRAFT'; subject?: string; body?: string }
  | { type: 'DISCARD_DRAFT' }
  | { type: 'SET_NOTICE'; notice: string | null }

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function formatMonth(value: string | null): string | null {
  if (!value) return null
  const [year, month] = value.split('-').map(Number)
  if (!year || !month) return null
  return `${MONTHS[month - 1]} ${year}`
}

export function availabilityText(profile: Profile | null): string {
  if (!profile) return ''
  const start = formatMonth(profile.preferences.startMonth)
  const end = formatMonth(profile.preferences.endMonth)
  if (start && end) return `from ${start} to ${end}`
  if (start) return `starting ${start}`
  if (end) return `until ${end}`
  return ''
}

function outreachDefaults(profile: Profile | null): OutreachInputs {
  return { ...emptyOutreach, signatureName: profile?.name ?? '', availability: availabilityText(profile) }
}

const key = (value: string) => value.trim().toLowerCase()

/** Everything extracted from a resume (or a sample resume) starts out labeled as such. */
export function metaFromResume(profile: Profile): ProfileMeta {
  const fields: ProfileMeta['fields'] = {}
  for (const field of ['name', 'institution', 'degreeYear', 'major'] as ProfileField[]) {
    if (profile[field]) fields[field] = 'resume'
  }
  return {
    fields,
    skills: Object.fromEntries(profile.skills.map((skill) => [key(skill), 'resume' as Origin])),
    experiences: Object.fromEntries(profile.experiences.map((exp) => [exp.id, 'resume' as Origin])),
    interests: Object.fromEntries(profile.preferences.interests.map((term) => [key(term), 'student' as Origin])),
    dismissedSuggestions: [],
  }
}

/** Anything the student changes becomes theirs; untouched details keep their original label. */
function trackEdits(meta: ProfileMeta, before: Profile | null, after: Profile): ProfileMeta {
  const fields = { ...meta.fields }
  for (const field of ['name', 'institution', 'degreeYear', 'major'] as ProfileField[]) {
    if ((before?.[field] ?? null) !== (after[field] ?? null)) {
      if (after[field]) fields[field] = 'student'
      else delete fields[field]
    }
  }
  const skills: Record<string, Origin> = {}
  for (const skill of after.skills) skills[key(skill)] = meta.skills[key(skill)] ?? 'student'
  const experiences: Record<string, Origin> = {}
  for (const exp of after.experiences) {
    const old = before?.experiences.find((item) => item.id === exp.id)
    const changed = !old || old.title !== exp.title || old.description !== exp.description
    experiences[exp.id] = changed ? 'student' : (meta.experiences[exp.id] ?? 'student')
  }
  const interests: Record<string, Origin> = {}
  for (const term of after.preferences.interests) interests[key(term)] = meta.interests[key(term)] ?? 'student'
  return { ...meta, fields, skills, experiences, interests }
}

/** Everything that depends on the confirmed profile or on a particular search. Saved researchers stay. */
function clearDownstream(state: AppState): AppState {
  const savedIds = new Set(state.saved.map((cand) => cand.id))
  return {
    ...state,
    search: null,
    dismissedIds: [],
    filters: { school: 'all', recruitment: 'all' },
    openedSourceIds: [],
    compareIds: state.compareIds.filter((id) => savedIds.has(id)),
    selection: null,
    outreach: emptyOutreach,
    draft: emptyDraft,
  }
}

export function isTerminal(job: SearchJob | null): boolean {
  return Boolean(job && TERMINAL_STATUSES.includes(job.status))
}

export function hasDownstreamWork(state: AppState): boolean {
  return Boolean(state.search || state.selection || state.draft.email || state.draft.body.trim())
}

/** Every candidate the student can currently reach: the latest results first, then saved snapshots. */
export function knownCandidates(state: AppState): Candidate[] {
  const seen = new Set<string>()
  const out: Candidate[] = []
  const jobs = [state.search?.job, state.search?.previousJob].filter((job): job is SearchJob => Boolean(job))
  for (const cand of [...jobs.flatMap((job) => job.candidates), ...state.saved]) {
    if (!seen.has(cand.id)) {
      seen.add(cand.id)
      out.push(cand)
    }
  }
  return out
}

export function findCandidate(state: AppState, id: string): Candidate | undefined {
  return knownCandidates(state).find((cand) => cand.id === id)
}

/**
 * The search job that still contains this candidate. Returns null for saved-only snapshots
 * so Live drafting doesn’t POST against a job that no longer has them.
 */
export function jobIdFor(state: AppState, candidateId: string): string | null {
  const jobs = [state.search?.job, state.search?.previousJob].filter((job): job is SearchJob => Boolean(job))
  return jobs.find((job) => job.candidates.some((cand) => cand.id === candidateId))?.id ?? null
}

/** Sentinel job id when outreach is opened from a saved researcher outside a live search job. */
export const SAVED_JOB_ID = 'saved'

export function draftJobAvailable(jobId: string): boolean {
  return Boolean(jobId) && jobId !== SAVED_JOB_ID
}

const CONTENT_KEYS: (keyof OutreachInputs)[] = ['selectedExperienceIds', 'discussIds', 'readIds', 'motivation', 'signatureName', 'availability']

function markStale(state: AppState, patch: Partial<OutreachInputs>): DraftState {
  const changesContent = Object.keys(patch).some((name) => CONTENT_KEYS.includes(name as keyof OutreachInputs))
  return state.draft.email && changesContent ? { ...state.draft, stale: true } : state.draft
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'HEALTH_LOADED':
      return { ...state, health: { checked: true, reachable: action.reachable, liveConfigured: action.liveConfigured } }

    case 'RESET_SESSION': {
      const fresh = initialState(action.sessionId)
      return {
        ...fresh,
        health: state.health,
        mode: action.mode,
        demoPreset: action.preset ?? null,
        profileDraft: action.profile ?? null,
        profileMeta: action.profile ? metaFromResume(action.profile) : emptyMeta,
        profileDirty: Boolean(action.profile),
      }
    }

    case 'SET_RESUME_TAB':
      return { ...state, resume: { ...state.resume, tab: action.tab }, extraction: { ...state.extraction, error: null } }
    case 'SET_RESUME_FILE':
      return { ...state, resume: { ...state.resume, file: action.file }, extraction: { ...state.extraction, error: null } }
    case 'SET_RESUME_TEXT':
      return { ...state, resume: { ...state.resume, text: action.text } }

    case 'EXTRACT_START':
      return { ...state, extraction: { status: 'loading', error: null, token: action.token } }
    case 'EXTRACT_SUCCESS': {
      if (state.extraction.token !== action.token) return state
      const keepPreferences = state.profileDraft?.preferences
      const profile = keepPreferences ? { ...action.profile, preferences: keepPreferences } : action.profile
      const meta = metaFromResume(profile)
      if (keepPreferences) meta.interests = { ...state.profileMeta.interests }
      return {
        ...state,
        extraction: { status: 'idle', error: null, token: null },
        profileDraft: profile,
        profileMeta: meta,
        profileDirty: true,
        reviewChecked: false,
      }
    }
    case 'EXTRACT_FAILURE':
      if (state.extraction.token !== action.token) return state
      return { ...state, extraction: { status: 'error', error: action.error, token: null } }

    case 'EDIT_PROFILE':
      return {
        ...state,
        profileDraft: action.profile,
        profileMeta: trackEdits(state.profileMeta, state.profileDraft, action.profile),
        profileDirty: true,
        reviewChecked: false,
      }
    case 'ACCEPT_SUGGESTED_INTEREST': {
      const profile = state.profileDraft
      if (!profile || profile.preferences.interests.length >= 5) return state
      if (profile.preferences.interests.some((term) => key(term) === key(action.term))) return state
      const next = { ...profile, preferences: { ...profile.preferences, interests: [...profile.preferences.interests, action.term] } }
      return {
        ...state,
        profileDraft: next,
        profileMeta: { ...state.profileMeta, interests: { ...state.profileMeta.interests, [key(action.term)]: 'ai' } },
        profileDirty: true,
        reviewChecked: false,
      }
    }
    case 'DISMISS_SUGGESTED_INTEREST':
      return {
        ...state,
        profileMeta: { ...state.profileMeta, dismissedSuggestions: [...state.profileMeta.dismissedSuggestions, key(action.term)] },
      }
    case 'SET_REVIEW_CHECKED':
      return { ...state, reviewChecked: action.checked }
    case 'DISCARD_PROFILE_EDITS':
      if (!state.confirmedProfile) return state
      return { ...state, profileDraft: structuredClone(state.confirmedProfile), profileDirty: false, reviewChecked: true }

    case 'PROFILE_CONFIRMED': {
      if (action.mode !== state.mode) return state
      const base = state.confirmedProfile?.version === action.profile.version ? state : clearDownstream(state)
      return { ...base, confirmedProfile: action.profile, profileDraft: structuredClone(action.profile), profileDirty: false }
    }

    case 'SEARCH_STARTED': {
      if (action.mode !== state.mode || action.profileVersion !== state.confirmedProfile?.version) return state
      const previous = action.retry ? (state.search?.job ?? state.search?.previousJob ?? null) : null
      const base = action.retry ? state : { ...clearDownstream(state), confirmedProfile: state.confirmedProfile }
      return {
        ...base,
        search: {
          jobId: action.jobId,
          profileId: action.profileId,
          profileVersion: action.profileVersion,
          mode: action.mode,
          job: null,
          previousJob: previous,
          error: null,
        },
      }
    }
    case 'SEARCH_UPDATED': {
      const search = state.search
      if (!search || search.jobId !== action.jobId) return state
      if (action.job.profileVersion !== state.confirmedProfile?.version || action.job.mode !== state.mode) return state
      return { ...state, search: { ...search, job: action.job, previousJob: isTerminal(action.job) ? null : search.previousJob } }
    }
    case 'SEARCH_ERROR': {
      const search = state.search
      if (!search || search.jobId !== action.jobId) return state
      return { ...state, search: { ...search, error: action.error } }
    }
    case 'SEARCH_RESUME_POLLING': {
      const search = state.search
      if (!search || search.jobId !== action.jobId) return state
      return { ...state, search: { ...search, error: null } }
    }

    case 'SET_FILTER':
      return {
        ...state,
        filters: {
          school: action.school ?? state.filters.school,
          recruitment: action.recruitment ?? state.filters.recruitment,
        },
      }
    case 'CLEAR_FILTERS':
      return { ...state, filters: { school: 'all', recruitment: 'all' } }
    case 'SET_PRIORITIES':
      return { ...state, priorities: { ...state.priorities, ...action.priorities } }
    case 'DISMISS_CANDIDATE':
      return state.dismissedIds.includes(action.candidateId)
        ? state
        : {
            ...state,
            dismissedIds: [...state.dismissedIds, action.candidateId],
            compareIds: state.compareIds.filter((id) => id !== action.candidateId),
          }
    case 'RESTORE_CANDIDATE':
      return { ...state, dismissedIds: state.dismissedIds.filter((id) => id !== action.candidateId) }
    case 'SOURCE_OPENED':
      return state.openedSourceIds.includes(action.sourceId)
        ? state
        : { ...state, openedSourceIds: [...state.openedSourceIds, action.sourceId] }

    case 'TOGGLE_SAVED': {
      const exists = state.saved.some((cand) => cand.id === action.candidate.id)
      return {
        ...state,
        saved: exists ? state.saved.filter((cand) => cand.id !== action.candidate.id) : [action.candidate, ...state.saved],
      }
    }
    case 'TOGGLE_COMPARE': {
      if (state.compareIds.includes(action.candidateId)) {
        return { ...state, compareIds: state.compareIds.filter((id) => id !== action.candidateId) }
      }
      if (state.compareIds.length >= MAX_COMPARE) return state
      return { ...state, compareIds: [...state.compareIds, action.candidateId] }
    }
    case 'CLEAR_COMPARE':
      return { ...state, compareIds: [] }

    case 'SELECT_CANDIDATE': {
      const same = state.selection?.candidateId === action.candidateId
      return {
        ...state,
        selection: { candidateId: action.candidateId, jobId: action.jobId, reviewConfirmed: true },
        outreach: same ? state.outreach : outreachDefaults(state.confirmedProfile),
        draft: same ? state.draft : emptyDraft,
      }
    }

    case 'SET_OUTREACH':
      return { ...state, outreach: { ...state.outreach, ...action.patch }, draft: markStale(state, action.patch) }
    case 'SET_MOTIVATION': {
      const motivation = { ...state.outreach.motivation, ...action.patch }
      return { ...state, outreach: { ...state.outreach, motivation }, draft: markStale(state, { motivation }) }
    }
    case 'TOGGLE_OUTREACH_ID': {
      const current = state.outreach[action.list]
      const next = action.on ? Array.from(new Set([...current, action.id])) : current.filter((id) => id !== action.id)
      const patch: Partial<OutreachInputs> = { [action.list]: next }
      // Saying you've read a paper implies you want to be able to mention it.
      if (action.list === 'readIds' && action.on) patch.discussIds = Array.from(new Set([...state.outreach.discussIds, action.id]))
      if (action.list === 'discussIds' && !action.on) patch.readIds = state.outreach.readIds.filter((id) => id !== action.id)
      return { ...state, outreach: { ...state.outreach, ...patch }, draft: markStale(state, patch) }
    }
    case 'SET_REVIEW_ITEM':
      return { ...state, outreach: { ...state.outreach, review: { ...state.outreach.review, [action.item]: action.checked } } }

    case 'DRAFT_START':
      return { ...state, draft: { ...state.draft, status: 'loading', error: null, requestKey: action.key } }
    case 'DRAFT_SUCCESS': {
      if (state.draft.requestKey !== action.key) return state
      if (action.draft.profileVersion !== state.confirmedProfile?.version) return state
      if (action.draft.candidateId !== state.selection?.candidateId) return state
      return {
        ...state,
        outreach: { ...state.outreach, review: {} },
        draft: {
          email: action.draft,
          subject: action.draft.subject,
          body: action.draft.body,
          edited: false,
          stale: false,
          status: 'idle',
          error: null,
          requestKey: null,
        },
      }
    }
    case 'DRAFT_FAILURE':
      if (state.draft.requestKey !== action.key) return state
      return { ...state, draft: { ...state.draft, status: 'error', error: action.error, requestKey: null } }
    case 'EDIT_DRAFT':
      return {
        ...state,
        draft: {
          ...state.draft,
          subject: action.subject ?? state.draft.subject,
          body: action.body ?? state.draft.body,
          edited: true,
        },
      }
    case 'DISCARD_DRAFT':
      return { ...state, draft: emptyDraft }

    case 'SET_NOTICE':
      return { ...state, notice: action.notice }

    default:
      return state
  }
}
