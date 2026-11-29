import { expect, type Page } from '@playwright/test'
import type { DemoTestHooks } from '../../src/services/demo'

export async function setHooks(page: Page, hooks: DemoTestHooks) {
  await page.addInitScript((value) => {
    window.__researchmatchTestHooks = value
  }, hooks)
}

/** Opens Demo version from the header. Sample students only appear after this. */
export async function enterDemo(page: Page) {
  await page.goto('/profile')
  const demoBtn = page.getByRole('button', { name: 'Demo version' })
  if (await demoBtn.isVisible()) {
    await demoBtn.click()
    const confirm = page.getByRole('button', { name: 'Open Demo version' })
    if (await confirm.isVisible().catch(() => false)) await confirm.click()
  }
  await expect(page.getByText('Demo · Sample data')).toBeVisible()
}

/** Picks a sample student inside Demo version (Alex is the default entry). */
export async function chooseSample(page: Page, preset: RegExp) {
  if (/Alex/.test(preset.source)) {
    await expect(page.getByLabel('Name')).toHaveValue(/Alex/)
    return
  }
  const switcher = page.getByText('Switch sample student')
  if (await switcher.isVisible()) await switcher.click()
  await page.getByRole('button', { name: preset }).click()
  const confirm = page.getByRole('button', { name: 'Use sample' })
  if (await confirm.isVisible().catch(() => false)) await confirm.click()
}

/** Loads a sample student and runs the sample search through to results. */
export async function startDemoSearch(page: Page, preset: RegExp = /Alex · Statistics & ML/) {
  await enterDemo(page)
  await chooseSample(page, preset)
  await expect(page.getByText('Demo · Sample data')).toBeVisible()
  await page.getByLabel('I have reviewed my background and preferences.').check()
  await page.getByRole('button', { name: 'Discover researchers' }).click()
  await expect(page).toHaveURL(/\/discover$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Researchers to consider' })).toBeVisible({ timeout: 10_000 })
}

/** Opens a researcher's full profile from the Discover list. */
export async function openProfile(page: Page, name: string) {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Researchers to consider')
  const card = page.locator('.r-card', { has: page.getByRole('heading', { name }) })
  await expect(async () => {
    await card.getByRole('link', { name: 'View full profile' }).click({ timeout: 2_000 })
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible({ timeout: 2_000 })
  }).toPass({ timeout: 10_000 })
}

/** Passes the human review gate on a researcher profile and opens the workspace. */
export async function prepareOutreach(page: Page) {
  await page.locator('.profile-hero').getByRole('button', { name: 'Prepare outreach' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('button', { name: 'Open outreach workspace' })).toBeDisabled()
  await dialog.getByLabel('I reviewed this researcher’s evidence and understand that availability may be unconfirmed.').check()
  await dialog.getByRole('button', { name: 'Open outreach workspace' }).click()
  await expect(page).toHaveURL(/\/outreach$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Outreach workspace' })).toBeVisible()
}

/** Fills the four motivation prompts in the student's own words. */
export async function writeMotivation(page: Page) {
  await page.getByLabel(/What specifically interests you about this research/).fill('how readers decide whether to trust an LLM-written summary')
  await page.getByLabel('How does it connect to your experience or goals?').fill('in my class project our summaries sounded fluent but missed key facts')
  await page.getByLabel('What would you like to learn or contribute?').fill('learn how to design human evaluation studies')
  await page.getByLabel('What do you want to ask?').fill('whether undergraduates can help with evaluation studies next summer')
}

/** Marks every “Needs your check” claim as verified. */
export async function verifyClaims(page: Page) {
  const button = page.getByRole('button', { name: 'Verified' })
  while ((await button.count()) > 0) {
    await button.first().click()
  }
}

export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
}
