import { expect, test } from '@playwright/test'

test.describe('Frontend', () => {
  /* Browser zoom shrinks the CSS viewport, so a zoomed desktop lands between the
     lg and xl breakpoints, where the hamburger shows. The drawer and its scroll
     lock have to follow the hamburger's breakpoint, or a tap locks the page
     behind a drawer that never appears. */
  test('opens the menu wherever the hamburger shows, and never strands the scroll lock', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 900 })
    await page.goto('http://localhost:3000')
    const bodyOverflow = () => page.evaluate(() => getComputedStyle(document.body).overflow)

    await page.getByRole('button', { name: 'Open menu' }).click()
    const drawer = page.getByRole('dialog', { name: 'Menu' })
    await expect(drawer).toBeVisible()

    await drawer.getByRole('button', { name: 'Close menu' }).click()
    await expect(drawer).toHaveCount(0)
    expect(await bodyOverflow()).not.toBe('hidden')

    // Zooming back out while it is open closes it and frees the page.
    await page.getByRole('button', { name: 'Open menu' }).click()
    await expect(drawer).toBeVisible()
    await page.setViewportSize({ width: 1280, height: 900 })
    await expect(drawer).toHaveCount(0)
    expect(await bodyOverflow()).not.toBe('hidden')
  })

  test('keeps the homepage focused on shopping', async ({ page }) => {
    await page.goto('http://localhost:3000')
    await expect(page).toHaveTitle(/UNAVE/)
    const pageHeading = page.getByRole('heading', { level: 1 })
    await expect(pageHeading).toHaveCount(1)
    await expect(pageHeading).toHaveText('Good food, cooked in our own kitchen.')
    await expect(page.locator('.hero-carousel').locator('xpath=following::h1[1]')).toHaveText(
      'Good food, cooked in our own kitchen.',
    )
    await expect(page.locator('.hero-carousel').getByRole('link')).toHaveCount(0)
    await expect(page.locator('.hero-carousel').locator('xpath=following::h2[1]')).toHaveText(
      'Best sellers',
    )

    for (const heading of ['What makes us different', 'What we cook', 'How it works']) {
      await expect(page.getByRole('heading', { name: heading, exact: true })).toHaveCount(0)
    }

    await expect(page.getByRole('heading', { name: 'Best sellers' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'What customers say' })).toHaveCount(0)
    await expect(page.getByText('[Customer quote goes here]')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'FAQ' })).toBeVisible()

    await page.setViewportSize({ width: 1024, height: 900 })
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden()
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()
    const tabletWidths = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }))
    expect(tabletWidths.scrollWidth).toBeLessThanOrEqual(tabletWidths.clientWidth)

    await page.setViewportSize({ width: 1280, height: 900 })
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeHidden()

    await page.setViewportSize({ width: 375, height: 812 })
    const bannerBox = await page.locator('[data-hero-image-frame]').boundingBox()
    if (!bannerBox) {
      throw new Error('The hero banner has no layout box')
    }
    expect(bannerBox.width / bannerBox.height).toBeCloseTo(3, 1)

    const cards = page.locator('#best-sellers article')
    if (await cards.count()) {
      const card = cards.first()
      const grid = page.locator('#best-sellers ul')

      for (const width of [375, 1280]) {
        await page.setViewportSize({ width, height: 900 })
        await expect(card).toBeVisible()

        const cardBox = await card.boundingBox()
        const imageBox = await card.locator('a').first().boundingBox()
        if (!cardBox || !imageBox) {
          throw new Error('The featured product card or image has no layout box')
        }

        expect(imageBox.width / imageBox.height).toBeCloseTo(1, 1)

        const columns = await grid.evaluate(
          (element) => getComputedStyle(element).gridTemplateColumns.split(' ').length,
        )
        expect(columns).toBe(width === 375 ? 2 : 5)
      }
    } else {
      await expect(
        page.locator('#best-sellers').getByRole('link', { name: 'See every product' }),
      ).toBeVisible()
    }
  })

  test('the header search finds products on the shelf', async ({ page }) => {
    await page.goto('http://localhost:3000/')
    const search = page.getByRole('search').getByRole('searchbox', { name: 'Search products' })
    await search.fill('podi')
    await search.press('Enter')
    await expect(page).toHaveURL(/\/products\?q=podi/)
    await expect(page.getByRole('heading', { name: 'Sambar Podi' })).toBeVisible()
  })

  test('the old search address lands on the shelf with its query', async ({ page }) => {
    await page.goto('http://localhost:3000/search?q=podi')
    await expect(page).toHaveURL(/\/products\?q=podi/)
  })
})
