import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { chooseSample, enterDemo, openProfile, prepareOutreach, setHooks, startDemoSearch, writeMotivation } from './helpers'

test.beforeEach(async ({ page }) => {
  await setHooks(page, { stepMs: 250 })
})

test('Alex: profile → discover → explore and compare → prepare outreach, without an API key', async ({ page, context }) => {
  test.setTimeout(120_000)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/profile')
  await expect(page.getByRole('button', { name: 'Demo version' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Alex · Statistics & ML/ })).toHaveCount(0)

  // Research profile: origin labels and AI suggestions that the student must accept.
  await enterDemo(page)
  await expect(page.getByRole('heading', { name: 'Your background' })).toBeVisible()
  await expect(page.getByLabel('Name')).toHaveValue('Alex Morgan')
  await expect(page.getByText('From resume').first()).toBeVisible()
  await expect(page.getByText('AI-suggested from your resume')).toBeVisible()
  await page.getByRole('button', { name: 'Add suggested interest: LLM evaluation' }).click()
  await expect(page.getByRole('list', { name: 'Research interests added' }).getByText('LLM evaluation')).toBeVisible()
  await page.getByRole('button', { name: 'Dismiss suggested interest: Survey methodology' }).click()
  await expect(page.getByRole('button', { name: 'Add suggested interest: Survey methodology' })).toHaveCount(0)

  const discover = page.getByRole('button', { name: 'Discover researchers' })
  await expect(discover).toBeDisabled()
  await page.getByLabel('I have reviewed my background and preferences.').check()
  await discover.click()

  // Discover: honest progress, then curated cards without scores.
  await expect(page.getByRole('heading', { level: 1, name: 'Finding relevant research…' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: 'Researchers to consider' })).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText('5 researchers', { exact: true })).toBeVisible()
  await expect(page.getByText(/Sample data: these researchers, labs, publications and sources are fictional/)).toBeVisible()
  await expect(page.getByText(/\d+\s?%/)).toHaveCount(0)
  await expect(page.locator('.r-card').first().getByText('Why you might consider them')).toBeVisible()

  // Filters and their empty state.
  await page.getByLabel('Recruitment status').selectOption('closed_stated')
  await expect(page.locator('.r-card')).toHaveCount(1)
  await page.getByLabel('University').selectOption('uw')
  await expect(page.getByRole('heading', { name: 'No researchers match these filters.' })).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.locator('.r-card')).toHaveCount(5)

  // Not relevant can be undone; expanding shows the reasoning with source chips.
  await page.getByRole('button', { name: 'Not relevant' }).nth(1).click()
  await expect(page.getByText(/hidden as not relevant/)).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  const first = page.locator('.r-card').first()
  await first.getByRole('button', { name: 'Reasons and evidence' }).click()
  await expect(first.getByText('How this connects to you')).toBeVisible()
  await expect(first.getByText('AI interpretation').first()).toBeVisible()

  // Refine: priorities only reorder, and say so.
  await page.getByRole('button', { name: 'Refine' }).click()
  await expect(page.getByText('This only changes the order of results. We don’t calculate a match percentage.')).toBeVisible()
  const students = page.getByRole('group', { name: 'Documented work with students' })
  await students.getByRole('button', { name: 'More' }).click()
  await expect(students.getByRole('button', { name: 'More' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Refine' }).click()

  // Save and compare two researchers.
  await page.getByRole('button', { name: 'Save Prof. Mira Okafor-Lind' }).click()
  await page.getByRole('button', { name: 'Save Prof. Amara Lindqvist' }).click()
  await expect(page.getByRole('link', { name: /Saved Researchers/ })).toContainText('2')
  for (const name of ['Prof. Mira Okafor-Lind', 'Prof. Amara Lindqvist']) {
    await page.locator('.r-card', { has: page.getByRole('heading', { name }) }).getByLabel('Compare').check()
  }
  const tray = page.getByRole('complementary', { name: 'Comparison tray' })
  await expect(tray).toBeVisible()
  await tray.getByRole('link', { name: 'Compare side by side' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Compare researchers' })).toBeVisible()
  const table = page.getByRole('table')
  await expect(table.getByText('No verified student involvement information available.')).toBeVisible()
  await expect(page.getByText(/best match|top pick|recommended choice/i)).toHaveCount(0)
  await table.getByRole('button', { name: 'Pin Student involvement' }).click()
  await expect(table.locator('tbody tr').first()).toContainText('Student involvement')

  // A profile without evidence says so explicitly.
  await table.getByRole('link', { name: 'Prof. Amara Lindqvist' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Prof. Amara Lindqvist' })).toBeVisible()
  await expect(page.locator('#students').getByText('No verified student involvement information available.')).toBeVisible()
  await expect(page.locator('#research').getByText(/No publications or projects were found in the sources/)).toBeVisible()

  // Full profile with sections A–G; citations locate their source.
  await page.getByRole('link', { name: 'All researchers' }).click()
  await openProfile(page, 'Prof. Mira Okafor-Lind')
  for (const title of [
    'Academic overview',
    'Why this researcher matches you',
    'Research & publications',
    'Student research & collaboration',
    'How your skills might contribute',
    'Research opportunity status',
    'Sources & evidence',
  ]) {
    await expect(page.getByRole('heading', { level: 2, name: title })).toBeVisible()
  }
  await expect(page.locator('#contributions').getByText('AI-suggested', { exact: true })).toBeVisible()
  await expect(page.locator('#opportunity').getByText('Student inquiries encouraged').first()).toBeVisible()
  await page.locator('#research .source-chip').first().click()
  await expect(page.locator('.source-item.is-active')).toBeFocused()

  // Human review gate, then the four-step workspace.
  await prepareOutreach(page)
  await expect(page.getByLabel('Email', { exact: true })).toHaveCount(0)

  // Step 1: choose topics; reading claims are explicit.
  const pub = page.locator('.topic', { hasText: 'Calibrating Trust' })
  await pub.getByLabel('Discuss').check()
  const otherPub = page.locator('.topic', { hasText: 'A Rubric Toolkit' })
  await otherPub.getByLabel('I’ve read it').check()
  await expect(otherPub.getByLabel('Discuss')).toBeChecked()
  await page.getByLabel('Course project: evaluating LLM summaries').check()
  await page.getByRole('button', { name: 'Continue' }).click()

  // Step 2: the student's own words.
  await expect(page.getByRole('heading', { name: 'In your own words' })).toBeFocused()
  await writeMotivation(page)
  await page.getByRole('button', { name: 'Start writing' }).click()

  // Step 3: an outline from the notes, then targeted feedback on the student's text.
  await page.getByRole('button', { name: /Start from my notes/ }).click()
  const body = page.getByLabel('Email', { exact: true })
  await expect(body).toHaveValue(/Dear Professor Okafor-Lind/)
  await expect(body).toHaveValue(/What draws me to this research:/)
  await expect(body).toHaveValue(/How readers decide whether to trust an LLM-written summary\./)
  await expect(body).not.toHaveValue(/I (have )?read/)

  await body.fill(
    'Dear Professor Okafor-Lind,\n\nI hope this email finds you well. I am Alex Morgan. I read “Calibrating Trust: How Readers Judge LLM-Written Summaries” in order to prepare.\n\nWould undergraduates be able to help next summer?\n\nThank you for your time.\n\nBest regards,\nAlex Morgan',
  )
  await page.getByRole('button', { name: 'Find generic language' }).click()
  await expect(page.locator('.finding__quote', { hasText: 'I hope this email finds you well' })).toBeVisible()
  await page.getByRole('button', { name: 'Check research references' }).click()
  await expect(page.getByText(/Your email suggests you read this, but you haven’t marked it as read/)).toBeVisible()
  await page.getByRole('button', { name: 'Make more concise' }).click()
  await page.locator('.finding', { hasText: 'in order to' }).getByRole('button', { name: 'Apply change' }).click()
  await expect(body).toHaveValue(/ to prepare\./)
  await expect(body).not.toHaveValue(/in order to/)

  // The full draft is secondary, explicit, and asks before replacing the student's text.
  await page.getByRole('button', { name: 'Need a first draft?' }).click()
  await page.getByRole('button', { name: 'Draft from my notes' }).click()
  await expect(page.getByRole('heading', { name: 'Replace your text with a draft?' })).toBeVisible()
  await page.getByRole('button', { name: 'Keep my text' }).click()
  await expect(body).toHaveValue(/ to prepare\./)

  // Step 4: authenticity checklist gates copying; there's no score.
  await page.getByRole('button', { name: 'Review', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Authenticity review' })).toBeVisible()
  await expect(page.getByText(/%/)).toHaveCount(0)
  const copy = page.getByRole('button', { name: 'Copy email' })
  await expect(copy).toBeDisabled()
  for (const label of [
    'The email explains my interest in my own words.',
    'Every paper or project I mention is accurate, and I only say I read what I actually read.',
    'My experience is described accurately, without exaggeration.',
    'My request is clear and respectful, and doesn’t assume there’s an opening.',
    'I removed generic phrases I wouldn’t actually say.',
  ]) {
    await page.getByLabel(label).check()
  }
  await copy.click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^Subject: .*\n\nDear Professor Okafor-Lind,/)

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download .txt' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^outreach-.*alex-cmu-1\.txt$/)
  expect(await readFile(await download.path(), 'utf-8')).toContain(' to prepare.')
  await expect(page.getByText('ResearchMatch never sends email.', { exact: false })).toBeVisible()

  // Everything survives a refresh: step, notes, text and saved researchers.
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Authenticity review' })).toBeVisible()
  await expect(page.getByText(/ to prepare\./)).toBeVisible()
  await page.getByRole('button', { name: /Your motivation/ }).click()
  await expect(page.getByLabel('What would you like to learn or contribute?')).toHaveValue('learn how to design human evaluation studies')
  await expect(page.getByRole('link', { name: /Saved Researchers/ })).toContainText('2')
})

test('drafting from notes needs the student’s own motivation first', async ({ page }) => {
  await startDemoSearch(page)
  await openProfile(page, 'Prof. Leah Abernathy')
  await prepareOutreach(page)
  await page.getByRole('button', { name: /Write/ }).click()
  await page.getByRole('button', { name: 'Need a first draft?' }).click()
  await expect(page.getByText('First, write what interests you about this research.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Draft from my notes' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Go to your notes' }).click()
  await writeMotivation(page)
  await page.getByRole('button', { name: 'Start writing' }).click()
  await page.getByRole('button', { name: 'Need a first draft?' }).click()
  await page.getByRole('button', { name: 'Draft from my notes' }).click()
  const body = page.getByLabel('Email', { exact: true })
  await expect(body).toHaveValue(/Dear Professor Abernathy/)
  await expect(body).toHaveValue(/how readers decide whether to trust an LLM-written summary/)
  await expect(body).not.toHaveValue(/I recently read/)
})

test('draft failure keeps the student’s notes and text', async ({ page }) => {
  await setHooks(page, { stepMs: 250, failDraft: true })
  await startDemoSearch(page)
  await openProfile(page, 'Prof. Mira Okafor-Lind')
  await prepareOutreach(page)
  await page.getByRole('button', { name: /Your motivation/ }).click()
  await writeMotivation(page)
  await page.getByRole('button', { name: 'Start writing' }).click()
  await page.getByRole('button', { name: 'Need a first draft?' }).click()
  await page.getByRole('button', { name: 'Draft from my notes' }).click()
  await expect(page.getByText('The draft couldn’t be written.')).toBeVisible()
  await page.getByRole('button', { name: /Your motivation/ }).click()
  await expect(page.getByLabel('What would you like to learn or contribute?')).toHaveValue('learn how to design human evaluation studies')
})

test('clipboard failure is reported honestly', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('denied')) },
      configurable: true,
    })
  })
  await startDemoSearch(page)
  await openProfile(page, 'Prof. Mira Okafor-Lind')
  await prepareOutreach(page)
  await page.getByRole('button', { name: /Write/ }).click()
  await page.getByLabel('Email', { exact: true }).fill('Dear Professor Okafor-Lind,\n\nMy own words.\n\nAlex Morgan')
  await page.getByRole('button', { name: /Review/ }).first().click()
  await expect(page.getByRole('heading', { name: 'Authenticity review' })).toBeVisible()
  for (const box of await page.locator('.review-checks input[type="checkbox"]').all()) await box.check()
  await page.getByRole('button', { name: 'Copy email' }).click()
  await expect(page.getByText(/Couldn’t copy automatically/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Copied' })).toHaveCount(0)
})

test('partial search failure shows a banner and retries only the failed school', async ({ page }) => {
  await setHooks(page, { stepMs: 250, failSchools: ['stanford'] })
  await startDemoSearch(page)
  await expect(page.getByText(/Results from 2 of 3 universities\. Stanford could not be searched/)).toBeVisible()
  await expect(page.locator('.r-card', { hasText: 'Stanford' })).toHaveCount(0)

  await page.evaluate(() => {
    window.__researchmatchTestHooks = { stepMs: 250, failSchools: [] }
  })
  await page.getByRole('button', { name: 'Retry failed school' }).click()
  await expect(page.getByText(/could not be searched/)).toBeHidden({ timeout: 10_000 })
  await expect(page.locator('.r-card', { hasText: 'Stanford' }).first()).toBeVisible()
})

test('cancelling a search stops it and offers next steps', async ({ page }) => {
  await setHooks(page, { stepMs: 1500 })
  await enterDemo(page)
  await chooseSample(page, /Robotics sample/)
  await page.getByLabel('I have reviewed my background and preferences.').check()
  await page.getByRole('button', { name: 'Discover researchers' }).click()
  await page.getByRole('button', { name: 'Cancel search' }).click()
  await expect(page.getByRole('heading', { name: 'Search cancelled.' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Search again' })).toBeVisible()
})

test('profile edits after a search ask before clearing results, and saved researchers stay', async ({ page }) => {
  await startDemoSearch(page)
  await page.getByRole('button', { name: 'Save Prof. Leah Abernathy' }).click()
  await page.getByRole('link', { name: 'My Research Profile' }).click()
  await page.getByLabel('Major').fill('Statistics')
  await expect(page.getByLabel('I have reviewed my background and preferences.')).not.toBeChecked()
  await expect(page.getByText(/You have unsaved changes/)).toBeVisible()
  await expect(page.getByText('Added by you').first()).toBeVisible()
  await page.getByRole('button', { name: 'Discard changes' }).click()
  await expect(page.getByLabel('Major')).toHaveValue('Statistics and Machine Learning')

  await page.getByLabel('Major').fill('Statistics')
  await page.getByLabel('I have reviewed my background and preferences.').check()
  await page.getByRole('button', { name: 'Discover researchers' }).click()
  await expect(page.getByRole('heading', { name: 'Replace your current results?' })).toBeVisible()
  await page.getByRole('button', { name: 'Search again' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Researchers to consider' })).toBeVisible({ timeout: 10_000 })
  await page.getByRole('link', { name: /Saved Researchers/ }).click()
  await expect(page.getByRole('heading', { name: 'Prof. Leah Abernathy' })).toBeVisible()
})

test('validation focuses the first invalid field and keeps input', async ({ page }) => {
  await enterDemo(page)
  await chooseSample(page, /Machine learning sample/)
  await page.getByRole('button', { name: 'Remove Machine learning' }).click()
  await page.getByRole('button', { name: 'Remove Model evaluation' }).click()
  await page.getByLabel('I have reviewed my background and preferences.').check()
  await page.getByRole('button', { name: 'Discover researchers' }).click()
  await expect(page.getByText('Add at least one research interest.')).toBeVisible()
  await expect(page.getByLabel('Research interests')).toBeFocused()
  await expect(page.getByLabel('Major')).toHaveValue('Computer Science')
})

test('locked pages explain what to do, and refresh restores local work', async ({ page }) => {
  await page.goto('/discover')
  await expect(page).toHaveURL(/\/profile$/)
  await expect(page.getByText('Review your research profile and choose Discover researchers to see results.')).toBeVisible()

  await page.goto('/outreach')
  await expect(page.getByRole('heading', { name: 'Start with your research profile.' })).toBeVisible()
  await page.goto('/compare')
  await expect(page.getByRole('heading', { name: 'Choose at least two researchers to compare.' })).toBeVisible()
  await page.goto('/discover/not-a-real-id')
  await expect(page.getByRole('heading', { name: 'This researcher isn’t in your current results.' })).toBeVisible()

  await enterDemo(page)
  await chooseSample(page, /HCI sample/)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Your background' })).toBeVisible()
  await expect(page.getByText('Demo · Sample data', { exact: true })).toBeVisible()
})
