import { useMemo } from 'react'
import { Check, Plus, Sparkles, X } from 'lucide-react'
import type { FieldErrors } from '../lib/validation'
import { formatMonth, type ProfileMeta } from '../state/reducer'
import { SCHOOLS, type Arrangement, type Preferences, type SchoolId } from '../types/api'
import { CharCount } from './CharCount'
import { ChipInput } from './ChipInput'
import { OriginDot } from './OriginTag'

function upcomingMonths(count = 24): string[] {
  const now = new Date()
  const months: string[] = []
  for (let i = 0; i < count; i += 1) {
    const date = new Date(now.getFullYear(), now.getMonth() + i, 1)
    months.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`)
  }
  return months
}

interface PreferencesFormProps {
  preferences: Preferences
  meta: ProfileMeta
  suggestions: string[]
  onChange: (preferences: Preferences) => void
  onAcceptSuggestion: (term: string) => void
  onDismissSuggestion: (term: string) => void
  errors: FieldErrors
}

export function PreferencesForm({ preferences, meta, suggestions, onChange, onAcceptSuggestion, onDismissSuggestion, errors }: PreferencesFormProps) {
  const months = useMemo(() => {
    const list = upcomingMonths()
    for (const value of [preferences.startMonth, preferences.endMonth]) {
      if (value && !list.includes(value)) list.unshift(value)
    }
    return list.sort()
  }, [preferences.startMonth, preferences.endMonth])

  function update(patch: Partial<Preferences>) {
    onChange({ ...preferences, ...patch })
  }

  function toggleSchool(id: SchoolId, checked: boolean) {
    const next = checked ? [...preferences.schools, id] : preferences.schools.filter((school) => school !== id)
    update({ schools: SCHOOLS.map((school) => school.id).filter((schoolId) => next.includes(schoolId)) })
  }

  const taken = new Set(preferences.interests.map((term) => term.toLowerCase()))
  const pending = suggestions.filter((term) => !taken.has(term.toLowerCase()) && !meta.dismissedSuggestions.includes(term.toLowerCase()))
  const full = preferences.interests.length >= 5

  return (
    <section className="card card--pad" aria-labelledby="preferences-heading">
      <div className="card__head">
        <h2 id="preferences-heading" className="section-title">
          What you’re looking for
        </h2>
        <p className="card__sub">Your interests drive the search. Only terms listed here are searched.</p>
      </div>

      <ChipInput
        id="pref-interests"
        label="Research interests"
        values={preferences.interests}
        onChange={(interests) => update({ interests })}
        max={5}
        minLength={2}
        maxLength={80}
        hint="1–5 topics, in your own words. Press Enter to add."
        error={errors.interests}
        chipNote={(value) => <OriginDot origin={meta.interests[value.trim().toLowerCase()]} />}
      />

      {pending.length > 0 && (
        <div className="suggestions" aria-labelledby="suggested-heading">
          <p id="suggested-heading" className="suggestions__title">
            <Sparkles size={14} aria-hidden="true" />
            AI-suggested from your resume
          </p>
          <p className="suggestions__note">These are guesses, not facts about you. Add only the ones that are true.</p>
          <ul className="suggestions__list">
            {pending.map((term) => (
              <li key={term} className="suggestion">
                <span className="suggestion__term">{term}</span>
                <button
                  type="button"
                  className="icon-btn icon-btn--sm"
                  aria-label={`Add suggested interest: ${term}`}
                  disabled={full}
                  onClick={() => onAcceptSuggestion(term)}
                >
                  <Plus size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-btn icon-btn--sm icon-btn--quiet"
                  aria-label={`Dismiss suggested interest: ${term}`}
                  onClick={() => onDismissSuggestion(term)}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="divider" />

      <fieldset className="fieldset" aria-describedby={errors.schools ? 'pref-schools-error' : undefined}>
        <legend className="field__label">Universities</legend>
        <div className="toggle-pills">
          {SCHOOLS.map((school, index) => {
            const checked = preferences.schools.includes(school.id)
            return (
              <label key={school.id} className={`toggle-pill${checked ? ' is-on' : ''}`}>
                <input
                  type="checkbox"
                  className="visually-hidden"
                  id={index === 0 ? 'pref-schools' : undefined}
                  checked={checked}
                  onChange={(event) => toggleSchool(school.id, event.target.checked)}
                />
                {checked && <Check size={14} aria-hidden="true" />}
                {school.name}
              </label>
            )
          })}
        </div>
        {errors.schools && (
          <p id="pref-schools-error" className="field-error">
            {errors.schools}
          </p>
        )}
      </fieldset>

      <div className="field">
        <label className="field__label" htmlFor="pref-additional">
          Research goals and constraints <span className="field__optional">(optional)</span>
        </label>
        <p className="field__hint" id="pref-additional-hint">
          For example: “I want to try research before applying to grad school. I can commit about 10 hours a week.”
        </p>
        <textarea
          id="pref-additional"
          className={`textarea textarea--short${errors.additional ? ' has-error' : ''}`}
          value={preferences.additional}
          maxLength={500}
          aria-describedby="pref-additional-hint"
          onChange={(event) => update({ additional: event.target.value })}
        />
        <CharCount length={preferences.additional.length} max={500} />
      </div>

      <details
        className="disclosure"
        open={Boolean(preferences.startMonth || preferences.endMonth || errors.endMonth) || preferences.arrangement !== 'any'}
      >
        <summary>Availability and work arrangement</summary>
        <div className="form-grid form-grid--3">
          <div className="field">
            <label className="field__label" htmlFor="pref-start">
              Start month
            </label>
            <select id="pref-start" className="select" value={preferences.startMonth ?? ''} onChange={(event) => update({ startMonth: event.target.value || null })}>
              <option value="">Not sure yet</option>
              {months.map((month) => (
                <option key={month} value={month}>
                  {formatMonth(month)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="pref-end">
              End month
            </label>
            <select
              id="pref-end"
              className={`select${errors.endMonth ? ' has-error' : ''}`}
              value={preferences.endMonth ?? ''}
              aria-invalid={errors.endMonth ? true : undefined}
              aria-describedby={errors.endMonth ? 'pref-end-error' : undefined}
              onChange={(event) => update({ endMonth: event.target.value || null })}
            >
              <option value="">Not sure yet</option>
              {months.map((month) => (
                <option key={month} value={month}>
                  {formatMonth(month)}
                </option>
              ))}
            </select>
            {errors.endMonth && (
              <p id="pref-end-error" className="field-error">
                {errors.endMonth}
              </p>
            )}
          </div>
          <div className="field">
            <label className="field__label" htmlFor="pref-arrangement">
              Arrangement
            </label>
            <select id="pref-arrangement" className="select" value={preferences.arrangement} onChange={(event) => update({ arrangement: event.target.value as Arrangement })}>
              <option value="any">No preference</option>
              <option value="onsite">On-site</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
        </div>
      </details>
    </section>
  )
}
