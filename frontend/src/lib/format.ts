import type { Candidate, FitLevel, Recruitment, StudentEvidenceKind } from '../types/api'

export const RECRUITMENT_LABEL: Record<Recruitment, string> = {
  recruiting_stated: 'Confirmed opening',
  inquiries_welcome: 'Student inquiries encouraged',
  unknown: 'Recruitment status unknown',
  closed_stated: 'Not currently recruiting',
}

export const RECRUITMENT_ORDER: Recruitment[] = ['recruiting_stated', 'inquiries_welcome', 'unknown', 'closed_stated']

export const RECRUITMENT_HELP: Record<Recruitment, string> = {
  recruiting_stated: 'A source explicitly describes an undergraduate opening for a stated term.',
  inquiries_welcome: 'A source invites undergraduates to get in touch, but does not name a specific opening.',
  unknown: 'No source we found says whether undergraduates are being recruited. Research fit alone does not mean there is an opening.',
  closed_stated: 'A source explicitly says undergraduate positions are currently closed.',
}

export const FIT_LABEL: Record<FitLevel, string> = {
  strong: 'Strong research overlap',
  partial: 'Some research overlap',
  insufficient_evidence: 'Not enough evidence',
}

export const FIT_HELP =
  'Overlap describes how closely the documented research relates to your interests and experiences. It is a qualitative label, not a score, and it says nothing about openings.'

export const STUDENT_KIND_LABEL: Record<StudentEvidenceKind, string> = {
  undergraduate_project: 'Undergraduate project',
  student_led: 'Student-led work',
  student_coauthored: 'Student co-authored',
  lab_participation: 'Lab participation',
  mentorship: 'Mentorship',
}

export const NO_STUDENT_EVIDENCE = 'No verified student involvement information available.'

export type EvidenceKind = 'verified' | 'sample' | 'ai' | 'unavailable' | 'resume' | 'student' | 'ai-suggested' | 'ai-accepted'

/** Sample data is labeled as such instead of being called verified. */
export function sourceKind(mode: string): EvidenceKind {
  return mode === 'demo' ? 'sample' : 'verified'
}

export function shortSchool(id: string): string {
  return id === 'cmu' ? 'Carnegie Mellon' : id === 'stanford' ? 'Stanford' : id === 'uw' ? 'Univ. of Washington' : id
}

export function displayName(candidate: Candidate): string {
  return candidate.name.replace(/\s*\(sample\)$/i, '')
}

export function lastName(name: string): string {
  const parts = name.replace(/^(Prof\.|Professor|Dr\.)\s*/i, '').replace(/\s*\(sample\)$/i, '').trim().split(/\s+/)
  return parts[parts.length - 1] ?? name
}

export function greetingFor(candidate: Candidate): string {
  return candidate.entityType === 'lab' ? `Dear ${displayName(candidate)} team,` : `Dear Professor ${lastName(candidate.name)},`
}

export function formatPageDate(value: string | null): string | null {
  if (!value) return null
  const [year, month, day] = value.split('-').map(Number)
  if (!year) return null
  if (!month) return String(year)
  const date = new Date(year, month - 1, day || 1)
  return date.toLocaleDateString(undefined, day ? { dateStyle: 'medium' } : { month: 'short', year: 'numeric' })
}

export function citationNumbers(candidate: Candidate): Map<string, number> {
  return new Map(candidate.sources.map((source, index) => [source.id, index + 1]))
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return 'Unknown'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Unknown'
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

export function joinList(items: string[]): string {
  if (items.length <= 1) return items.join('')
  if (items.length === 2) return `${items[0]} and ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`
}

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

export function safeFileName(candidateId: string): string {
  return `outreach-${candidateId.replace(/[^A-Za-z0-9_-]+/g, '-').slice(0, 80)}.txt`
}

export function emailText(subject: string, body: string): string {
  return `Subject: ${subject}\n\n${body}`
}

export const MAX_PDF_BYTES = 5 * 1024 * 1024

export function validatePdf(file: File): string | null {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  if (!isPdf) return 'Choose a PDF file. Other file types can’t be read.'
  if (file.size > MAX_PDF_BYTES) return 'This PDF is larger than 5 MB. Choose a smaller file or paste text instead.'
  if (file.size === 0) return 'This file is empty.'
  return null
}
