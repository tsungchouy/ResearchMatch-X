import { expect, test } from '@playwright/test'
import { openProfile, prepareOutreach, writeMotivation } from './helpers'

const RESUME =
  'Computer Science junior at Stub University. Research assistant in a campus HCI lab running interview studies. ' +
  'Course project: an accessible note-taking app for screen-reader users. Skills: Python, user research.'

const PASTE_PLACEHOLDER = 'Paste your resume, or a short summary of your coursework, projects and skills.'

test.describe('Live mode without configuration', () => {
  test('shows an honest message and never shows sample data', async ({ page }) => {
    await page.goto('/profile')
    await expect(page.getByText('Live', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Demo version' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Alex · Statistics & ML|HCI sample|Machine learning sample|Robotics sample/ })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Your background' })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Demo sample students' })).toHaveCount(0)

    // When the :8000 backend has no OpenAI key (default e2e stack), Live extract stays disabled.
    const unconfigured = page.getByText('Resume reading needs Live mode, which isn’t configured.')
    if (await unconfigured.isVisible()) {
      await expect(page.getByRole('button', { name: 'Review extracted profile' })).toBeDisabled()
    }
  })
})

/**
 * These run against the real backend and the real OpenAI SDK, but the SDK points at a
 * local stub (see backend/tests/stub_openai_server.py). They verify wiring, not model quality.
 */
test.describe('Live mode against the local OpenAI stub', () => {
  test.use({ baseURL: 'http://localhost:5174' })

  test('paste text → extract → confirm → discover → profile → outreach with live feedback', async ({ page }) => {
    await page.goto('/profile')
    await expect(page.getByText('Resume reading needs Live mode, which isn’t configured.')).toHaveCount(0)
    await page.getByRole('tab', { name: 'Paste text' }).click()
    await page.getByPlaceholder(PASTE_PLACEHOLDER).fill(RESUME)
    await page.getByRole('button', { name: 'Review extracted profile' }).click()

    await expect(page.getByRole('heading', { name: 'Your background' })).toBeFocused()
    await expect(page.getByLabel('School')).toHaveValue('Stub University')
    await expect(page.getByLabel('Name')).toHaveValue('')

    await page.getByLabel('Research interests').fill('Human-computer interaction')
    await page.getByLabel('Research interests').press('Enter')
    await page.getByLabel('I have reviewed my background and preferences.').check()
    await page.getByRole('button', { name: 'Discover researchers' }).click()

    // The resume had no name, so confirming is blocked until one is entered.
    await expect(page.getByText('Add your name.')).toBeVisible()
    await expect(page.getByLabel('Name')).toBeFocused()
    await page.getByLabel('Name').fill('Riley Stub')
    await page.getByLabel('I have reviewed my background and preferences.').check()
    await page.getByRole('button', { name: 'Discover researchers' }).click()

    await expect(page.getByRole('heading', { level: 1, name: 'Researchers to consider' })).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText('1 researcher', { exact: true })).toBeVisible()
    await expect(page.getByText('Sample', { exact: true })).toHaveCount(0)
    await expect(page.locator('.r-card .status-badge').first()).toHaveText('Confirmed opening')

    await openProfile(page, 'Stub Professor Avery Lin')
    const link = page.locator('#sources').getByRole('link', { name: /Stub Professor Avery Lin — faculty page/ }).first()
    await expect(link).toHaveAttribute('href', 'https://www.cs.cmu.edu/~stub-lin')
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    await expect(page.getByText(/example\.com/)).toHaveCount(0)
    await expect(page.locator('#research').getByText('Stub paper on interactive systems')).toBeVisible()
    await expect(page.locator('#students').getByText('No verified student involvement information available.')).toBeVisible()
    await expect(page.locator('#research').getByText('Verified source').first()).toBeVisible()

    await prepareOutreach(page)
    await page.getByRole('button', { name: /Your motivation/ }).click()
    await writeMotivation(page)
    await page.getByRole('button', { name: 'Start writing' }).click()
    await page.getByRole('button', { name: 'Need a first draft?' }).click()
    await page.getByRole('button', { name: 'Draft from my notes' }).click()
    await expect(page.getByLabel('Email', { exact: true })).toHaveValue(/Stub draft for automated tests/)

    await page.getByRole('button', { name: 'Improve clarity' }).click()
    await expect(page.getByText('Stub feedback for automated tests.')).toBeVisible()
    await expect(page.getByText(/AI feedback on passages from your text/)).toBeVisible()
  })

  test('a school that fails is reported as a partial result', async ({ page }) => {
    await page.goto('/profile')
    await page.getByRole('tab', { name: 'Paste text' }).click()
    await page.getByPlaceholder(PASTE_PLACEHOLDER).fill(RESUME)
    await page.getByRole('button', { name: 'Review extracted profile' }).click()
    await page.getByLabel('Name').fill('Riley Stub')
    await page.getByLabel('Research interests').fill('Machine learning')
    await page.getByLabel('Research interests').press('Enter')
    await page.locator('.toggle-pill', { hasText: 'Stanford University' }).click()
    await page.getByLabel('I have reviewed my background and preferences.').check()
    await page.getByRole('button', { name: 'Discover researchers' }).click()

    await expect(page.getByText(/Results from 1 of 2 universities\. Stanford could not be searched/)).toBeVisible({ timeout: 20_000 })
    await expect(page.getByRole('button', { name: 'Retry failed school' })).toBeVisible()
    await expect(page.locator('.r-card')).toHaveCount(1)
  })
})
