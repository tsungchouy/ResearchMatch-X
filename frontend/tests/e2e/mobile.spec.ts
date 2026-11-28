import { expect, test } from '@playwright/test'
import { expectNoHorizontalScroll, openProfile, prepareOutreach, setHooks, startDemoSearch } from './helpers'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

test('mobile upload input validates files and offers paste instead', async ({ page }) => {
  // Uploading is only enabled when Live is configured, so use the stub-backed stack.
  await page.goto('http://localhost:5174/profile')
  const input = page.getByTestId('resume-file-input')
  await input.setInputFiles({ name: 'resume.docx', mimeType: 'application/msword', buffer: Buffer.from('not a pdf') })
  await expect(page.getByText('Choose a PDF file. Other file types can’t be read.')).toBeVisible()
  await page.getByRole('button', { name: 'Paste text instead' }).click()
  await expect(page.getByRole('tab', { name: 'Paste text' })).toHaveAttribute('aria-selected', 'true')

  await page.getByRole('tab', { name: 'Upload PDF' }).click()
  const longName = 'a-very-long-resume-file-name-that-should-wrap-instead-of-overflowing-the-screen.pdf'
  await input.setInputFiles({ name: longName, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 sample') })
  await expect(page.getByText(longName)).toBeVisible()
  await expectNoHorizontalScroll(page)
  await page.getByRole('button', { name: `Remove ${longName}` }).click()
  await expect(page.getByRole('button', { name: 'Choose PDF' })).toBeVisible()
})

test('mobile journey uses the tab bar, fits the screen, and keeps the email editable', async ({ page }) => {
  await setHooks(page, { stepMs: 200 })
  await startDemoSearch(page)
  await expectNoHorizontalScroll(page)

  const tabbar = page.getByRole('navigation', { name: 'Main (mobile)' })
  await expect(tabbar).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main', exact: true })).toBeHidden()
  const box = await tabbar.getByRole('link', { name: 'Saved' }).boundingBox()
  expect(box!.height).toBeGreaterThanOrEqual(44)

  await openProfile(page, 'Prof. Mira Okafor-Lind')
  await expectNoHorizontalScroll(page)
  await prepareOutreach(page)
  await page.getByRole('navigation', { name: 'Outreach steps' }).getByRole('button', { name: /Write/ }).click()
  const body = page.getByLabel('Email', { exact: true })
  await body.fill('Dear Professor Okafor-Lind,\n\nTyped on my phone.\n\nAlex Morgan')
  await expect(body).toHaveValue(/Typed on my phone/)
  await expectNoHorizontalScroll(page)

  await body.evaluate((node) => (node as HTMLTextAreaElement).blur())
  await tabbar.getByRole('link', { name: 'Saved' }).click({ force: true })
  await expect(page.getByRole('heading', { level: 1, name: 'Saved researchers' })).toBeVisible()
  await tabbar.getByRole('link', { name: 'Outreach' }).click({ force: true })
  await expect(page.getByLabel('Email', { exact: true })).toHaveValue(/Typed on my phone/)
})
