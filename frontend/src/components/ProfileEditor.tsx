import { forwardRef } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import type { FieldErrors } from '../lib/validation'
import type { ProfileField, ProfileMeta } from '../state/reducer'
import type { Experience, Profile } from '../types/api'
import { CharCount } from './CharCount'
import { ChipInput } from './ChipInput'
import { OriginDot, OriginTag } from './OriginTag'

interface ProfileEditorProps {
  profile: Profile
  meta: ProfileMeta
  onChange: (profile: Profile) => void
  errors: FieldErrors
}

const MAX_EXPERIENCES = 8

function localId(): string {
  const values = new Uint8Array(6)
  crypto.getRandomValues(values)
  return `exp-local-${Array.from(values, (v) => v.toString(16).padStart(2, '0')).join('')}`
}

const FIELDS: { field: ProfileField; id: string; label: string; max: number; required?: boolean; placeholder?: string }[] = [
  { field: 'name', id: 'profile-name', label: 'Name', max: 120, required: true },
  { field: 'institution', id: 'profile-institution', label: 'School', max: 200 },
  { field: 'degreeYear', id: 'profile-degree', label: 'Degree and year', max: 120, placeholder: 'e.g. BS, third year' },
  { field: 'major', id: 'profile-major', label: 'Major', max: 200 },
]

export const ProfileEditor = forwardRef<HTMLHeadingElement, ProfileEditorProps>(function ProfileEditor(
  { profile, meta, onChange, errors },
  headingRef,
) {
  function update(patch: Partial<Profile>) {
    onChange({ ...profile, ...patch })
  }

  function updateExperience(id: string, patch: Partial<Experience>) {
    update({ experiences: profile.experiences.map((exp) => (exp.id === id ? { ...exp, ...patch } : exp)) })
  }

  return (
    <section className="card card--pad profile-card" aria-labelledby="profile-heading">
      <div className="card__head">
        <h2 id="profile-heading" className="section-title" ref={headingRef} tabIndex={-1}>
          Your background
        </h2>
        <p className="card__sub">Check what we extracted. Correct, remove or add anything before searching.</p>
      </div>

      <div className="form-grid">
        {FIELDS.map(({ field, id, label, max, required, placeholder }) => {
          const error = field === 'name' ? errors.name : undefined
          return (
            <div className="field" key={field}>
              <div className="field__label-row">
                <label className="field__label" htmlFor={id}>
                  {label}
                </label>
                <OriginTag origin={meta.fields[field]} />
              </div>
              <input
                id={id}
                className={`input${error ? ' has-error' : ''}`}
                value={profile[field] ?? ''}
                maxLength={max}
                placeholder={placeholder}
                aria-required={required || undefined}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                onChange={(event) => update({ [field]: event.target.value === '' ? null : event.target.value })}
              />
              {error && (
                <p id={`${id}-error`} className="field-error">
                  {error}
                </p>
              )}
            </div>
          )
        })}
      </div>

      <div className="divider" />

      <ChipInput
        id="profile-skills"
        label="Technical skills"
        values={profile.skills}
        onChange={(skills) => update({ skills })}
        max={15}
        maxLength={60}
        hint="Up to 15. Press Enter to add."
        chipNote={(value) => <OriginDot origin={meta.skills[value.trim().toLowerCase()]} />}
      />

      <div className="divider" />

      <fieldset className="fieldset">
        <legend className="field__label">Projects and research experience</legend>
        {profile.experiences.length === 0 && <p className="muted">No experience added yet. Course projects count.</p>}
        <ol className="experience-list">
          {profile.experiences.map((exp, index) => {
            const titleError = errors[`exp-${exp.id}-title`]
            const titleId = `exp-${exp.id}-title`
            const descId = `exp-${exp.id}-description`
            return (
              <li key={exp.id} className="experience">
                <div className="experience__header">
                  <p className="experience__title">{exp.title || 'New experience'}</p>
                  <OriginTag origin={meta.experiences[exp.id]} />
                  <button
                    type="button"
                    className="icon-btn icon-btn--quiet"
                    aria-label={`Remove experience ${index + 1}${exp.title ? `: ${exp.title}` : ''}`}
                    onClick={() => update({ experiences: profile.experiences.filter((item) => item.id !== exp.id) })}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
                {exp.description && <p className="experience__desc">{exp.description}</p>}
                <details className="disclosure" open={!exp.title || Boolean(titleError)}>
                  <summary>Edit</summary>
                  <div className="field">
                    <label className="field__label" htmlFor={titleId}>
                      Title
                    </label>
                    <input
                      id={titleId}
                      className={`input${titleError ? ' has-error' : ''}`}
                      value={exp.title}
                      maxLength={120}
                      aria-invalid={titleError ? true : undefined}
                      aria-describedby={titleError ? `${titleId}-error` : undefined}
                      onChange={(event) => updateExperience(exp.id, { title: event.target.value })}
                    />
                    {titleError && (
                      <p id={`${titleId}-error`} className="field-error">
                        {titleError}
                      </p>
                    )}
                  </div>
                  <div className="field">
                    <label className="field__label" htmlFor={descId}>
                      Description
                    </label>
                    <textarea
                      id={descId}
                      className="textarea textarea--short"
                      value={exp.description}
                      maxLength={500}
                      onChange={(event) => updateExperience(exp.id, { description: event.target.value })}
                    />
                    <CharCount length={exp.description.length} max={500} />
                  </div>
                </details>
              </li>
            )
          })}
        </ol>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={profile.experiences.length >= MAX_EXPERIENCES}
          onClick={() => update({ experiences: [...profile.experiences, { id: localId(), title: '', description: '' }] })}
        >
          <Plus size={15} aria-hidden="true" />
          Add experience
        </button>
      </fieldset>
    </section>
  )
})
