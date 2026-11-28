import { expect, test } from '@playwright/test'
import { openProfile, prepareOutreach, setHooks, startDemoSearch, writeMotivation } from './helpers'

test.use({ colorScheme: 'dark', viewport: { width: 1440, height: 1000 } })

test('light academic theme holds in dark OS settings, captures key screens, and reflows to 320px', async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  await setHooks(page, { stepMs: 100 })
  await page.goto('/profile')
  await page.screenshot({ path: testInfo.outputPath('01-onboarding-desktop.png'), fullPage: true })
  await startDemoSearch(page)

  const appearance = await page.evaluate(() => ({
    scheme: getComputedStyle(document.documentElement).colorScheme,
    background: getComputedStyle(document.body).backgroundColor,
    heading: getComputedStyle(document.querySelector('h1')!).fontFamily,
  }))
  expect(appearance.scheme).toBe('light')
  expect(appearance.background).toBe('rgb(247, 247, 244)')
  expect(appearance.heading).toContain('Newsreader')
  await page.screenshot({ path: testInfo.outputPath('03-discover-desktop.png'), fullPage: true })

  await page.getByRole('link', { name: 'My Research Profile' }).click()
  await page.screenshot({ path: testInfo.outputPath('02-profile-desktop.png'), fullPage: true })
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Discover' }).click()

  await page.getByRole('button', { name: 'Save Prof. Mira Okafor-Lind' }).click()
  await page.getByRole('button', { name: 'Save Prof. Leah Abernathy' }).click()
  for (const name of ['Prof. Mira Okafor-Lind', 'Prof. Leah Abernathy', 'Prof. Daniel Hsu-Varga']) {
    await page.locator('.r-card', { has: page.getByRole('heading', { name }) }).getByLabel('Compare').check()
  }
  await page.screenshot({ path: testInfo.outputPath('04-discover-tray-desktop.png') })
  await page.getByRole('link', { name: 'Compare side by side' }).click()
  await page.screenshot({ path: testInfo.outputPath('05-compare-desktop.png'), fullPage: true })

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Discover' }).click()
  await openProfile(page, 'Prof. Mira Okafor-Lind')
  await page.screenshot({ path: testInfo.outputPath('06-researcher-desktop.png'), fullPage: true })

  await prepareOutreach(page)
  const pub = page.locator('.topic', { hasText: 'Calibrating Trust' })
  await pub.getByLabel('Discuss').check()
  await page.screenshot({ path: testInfo.outputPath('07-outreach-prep-desktop.png'), fullPage: true })
  await page.getByRole('button', { name: 'Continue' }).click()
  await writeMotivation(page)
  await page.screenshot({ path: testInfo.outputPath('08-outreach-motivation-desktop.png'), fullPage: true })
  await page.getByRole('button', { name: 'Start writing' }).click()
  await page.getByRole('button', { name: /Start from my notes/ }).click()
  await page.getByRole('button', { name: 'Check research references' }).click()
  await page.screenshot({ path: testInfo.outputPath('09-outreach-write-desktop.png'), fullPage: true })
  await page.getByRole('button', { name: 'Review', exact: true }).click()
  await page.screenshot({ path: testInfo.outputPath('10-outreach-review-desktop.png'), fullPage: true })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('navigation', { name: 'Outreach steps' }).getByRole('button', { name: /Write/ }).click()
  await expect(page.getByRole('heading', { name: 'Write your email' })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('11-outreach-write-mobile.png'), fullPage: true })
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Discover' }).click()
  await page.screenshot({ path: testInfo.outputPath('12-discover-mobile.png'), fullPage: true })
  await openProfile(page, 'Prof. Leah Abernathy')
  await page.screenshot({ path: testInfo.outputPath('13-researcher-mobile.png'), fullPage: true })

  await page.setViewportSize({ width: 320, height: 800 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  await page.getByRole('link', { name: 'Saved' }).click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('reduced motion is respected', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await setHooks(page, { stepMs: 100 })
  await startDemoSearch(page)
  const duration = await page.evaluate(() => getComputedStyle(document.querySelector('.r-card')!).transitionDuration)
  expect(duration.split(',').every((value) => parseFloat(value) <= 0.0001)).toBe(true)
})
