import { test, expect } from '@playwright/test'

test.describe('Global Features', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
    })
    await page.goto('/')
    // Wait for React effects to register keyboard listeners
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
  })

  test('can open shortcuts modal with ? key', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    const modal = page.locator('.kbd-modal')
    await expect(modal).toBeVisible()
  })

  test('shortcuts modal supports keyboard scrolling (PageDown, arrows)', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Navigate to table page (has many shortcuts, ensuring modal is scrollable)
    await page.keyboard.press('g')
    await page.waitForTimeout(100)
    await page.keyboard.press('t')
    await page.waitForTimeout(500)
    await expect(page).toHaveURL('/table')

    // Open shortcuts modal
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    const modal = page.locator('.kbd-modal')
    await expect(modal).toBeVisible()

    // Modal should be focused (scrollTop starts at 0)
    const scrollBefore = await modal.evaluate(el => el.scrollTop)
    expect(scrollBefore).toBe(0)

    // Press PageDown — should scroll the modal
    await page.keyboard.press('PageDown')
    await page.waitForTimeout(100)

    const scrollAfterPageDown = await modal.evaluate(el => el.scrollTop)
    expect(scrollAfterPageDown).toBeGreaterThan(0)

    // Press ArrowDown — should scroll further
    await page.keyboard.press('ArrowDown')
    await page.waitForTimeout(100)

    const scrollAfterArrow = await modal.evaluate(el => el.scrollTop)
    expect(scrollAfterArrow).toBeGreaterThan(scrollAfterPageDown)

    // Press PageUp — should scroll back toward top
    await page.keyboard.press('PageUp')
    await page.waitForTimeout(100)

    const scrollAfterPageUp = await modal.evaluate(el => el.scrollTop)
    expect(scrollAfterPageUp).toBeLessThan(scrollAfterArrow)

    // Clean up
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)
    await expect(modal).not.toBeVisible()
  })

  test('shortcuts work while modal is open, modal closes on sequence', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Open modal
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })
    await expect(page.locator('.kbd-modal')).toBeVisible()

    // Navigate to table with g t sequence while modal is open
    await page.keyboard.press('g')
    await page.waitForTimeout(100)

    // Modal should close when sequence starts (so SequenceModal can show)
    await expect(page.locator('.kbd-modal')).not.toBeVisible()

    await page.keyboard.press('t')
    await page.waitForTimeout(500)

    // Should navigate to table
    await expect(page).toHaveURL('/table')
  })

  test('can open and close omnibar with Cmd+K', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Open omnibar
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })
    await expect(page.locator('.kbd-omnibar')).toBeVisible()

    // Close with Escape
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)
    await expect(page.locator('.kbd-omnibar')).not.toBeVisible()
  })

  test('can open and use LookupModal with Cmd+Shift+K', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Open lookup modal
    await page.keyboard.press('Meta+Shift+k')
    await page.waitForSelector('.kbd-lookup', { timeout: 5000 })
    await expect(page.locator('.kbd-lookup')).toBeVisible()

    // Should show all shortcuts initially
    const results = page.locator('.kbd-lookup-result')
    await expect(results.first()).toBeVisible()

    // Type 'g' to filter to sequence shortcuts
    await page.keyboard.press('g')
    await page.waitForTimeout(100)

    // Should show filtered results (g h, g t, g c, g a sequences)
    await expect(page.locator('.kbd-lookup-search kbd')).toHaveText('G')

    // Arrow down to navigate
    await page.keyboard.press('ArrowDown')
    await page.waitForTimeout(100)

    // Second result should be selected
    await expect(results.nth(1)).toHaveClass(/selected/)

    // Close with Escape
    await page.keyboard.press('Escape')
    await page.waitForTimeout(100)

    // First Escape clears filter, second closes
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)
    await expect(page.locator('.kbd-lookup')).not.toBeVisible()
  })

  test('LookupModal can execute action with Enter', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Open lookup modal
    await page.keyboard.press('Meta+Shift+k')
    await page.waitForSelector('.kbd-lookup', { timeout: 5000 })

    // Type 'g t' to filter to table navigation
    await page.keyboard.press('g')
    await page.waitForTimeout(100)
    await page.keyboard.press('t')
    await page.waitForTimeout(100)

    // Press Enter to execute
    await page.keyboard.press('Enter')
    await page.waitForTimeout(500)

    // Should navigate to table
    await expect(page).toHaveURL('/table')
    await expect(page.locator('.kbd-lookup')).not.toBeVisible()
  })

  test('can navigate to Table via g t sequence', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('g')
    await page.waitForTimeout(100)
    await page.keyboard.press('t')
    await page.waitForTimeout(1200)

    await expect(page).toHaveURL('/table')
    await expect(page.locator('.data-table-app')).toBeVisible()
  })

  test('SequenceModal hides current page navigation', async ({ page }) => {
    // Navigate to table page
    await page.goto('/table')
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Press 'g' to open SequenceModal
    await page.keyboard.press('g')
    await page.waitForSelector('.kbd-sequence', { timeout: 5000 })

    // Should show other navigation options but NOT "Data Table"
    const completions = page.locator('.kbd-sequence-completion')
    await expect(completions).toHaveCount(5) // Home, Canvas, 3D Viewer, Calendar, + go to page N

    // Verify "Data Table" is not in the list (since we're on /table)
    await expect(page.locator('.kbd-sequence-completion', { hasText: 'Data Table' })).not.toBeVisible()

    // But other nav options should be visible
    await expect(page.locator('.kbd-sequence-completion', { hasText: 'Home' })).toBeVisible()
    await expect(page.locator('.kbd-sequence-completion', { hasText: 'Canvas' })).toBeVisible()
    await expect(page.locator('.kbd-sequence-completion', { hasText: 'Calendar' })).toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('can navigate via omnibar search', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })

    // Search for "canvas"
    await page.keyboard.type('canvas')
    await page.waitForTimeout(200)

    // Should show Canvas result
    await expect(page.locator('.kbd-omnibar-result-label', { hasText: 'Canvas' })).toBeVisible()

    // Press Enter to execute
    await page.keyboard.press('Enter')
    await page.waitForTimeout(300)

    await expect(page).toHaveURL('/canvas')
  })

  test('LookupModal shows digit placeholder shortcuts when typing digit', async ({ page }) => {
    // Navigate to table page which has digit placeholder shortcuts
    await page.goto('/table')
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Open lookup modal
    await page.keyboard.press('Meta+Shift+k')
    await page.waitForSelector('.kbd-lookup', { timeout: 5000 })

    // Type a digit - should show shortcuts with ## placeholder
    await page.keyboard.press('3')
    await page.waitForTimeout(100)

    // Should show results (digit placeholder patterns like ## j)
    const results = page.locator('.kbd-lookup-result')
    await expect(results.first()).toBeVisible()
    await expect(page.locator('.kbd-lookup-empty')).not.toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('SequenceModal shows digit placeholder completions', async ({ page }) => {
    // Navigate to table page which has digit placeholder shortcuts
    await page.goto('/table')
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Type a digit to start a sequence
    await page.keyboard.press('5')
    await page.waitForSelector('.kbd-sequence', { timeout: 5000 })

    // Should show completions like "j → Down N rows"
    const completions = page.locator('.kbd-sequence-completion')
    await expect(completions.first()).toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('SequenceModal arrow keys navigate completions without firing page actions', async ({ page }) => {
    // Navigate to table page and select a row
    await page.goto('/table')
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()
    await expect(rows.first()).toHaveClass(/selected/)

    // Type a digit to open sequence modal
    await page.keyboard.press('5')
    await page.waitForSelector('.kbd-sequence', { timeout: 5000 })

    // Arrow down should navigate completions, NOT move table selection
    await page.keyboard.press('ArrowDown')
    await page.waitForTimeout(100)

    // First row should still be selected (arrow didn't fire page action)
    await expect(rows.first()).toHaveClass(/selected/)

    // Second completion should now be selected in the modal
    const completions = page.locator('.kbd-sequence-completion')
    await expect(completions.nth(1)).toHaveClass(/selected/)

    await page.keyboard.press('Escape')
  })
})

test.describe('Data Table Demo', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
    })
    await page.goto('/table')
    // Wait for React effects to register keyboard listeners
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
  })

  test('keyboard navigation works with j/k', async ({ page }) => {
    // Click first row to select it and focus the table
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()
    await expect(rows.first()).toHaveClass(/selected/)

    // Press j to move down
    await page.keyboard.press('j')
    await page.waitForTimeout(100)
    await expect(rows.nth(1)).toHaveClass(/selected/)

    // Press k to move up
    await page.keyboard.press('k')
    await page.waitForTimeout(100)
    await expect(rows.first()).toHaveClass(/selected/)
  })

  test('numeric navigation moves by N rows', async ({ page }) => {
    // Click first row to select it and focus the table
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()
    await expect(rows.first()).toHaveClass(/selected/)

    // Type "5j" to move down 5 rows
    await page.keyboard.press('5')
    await page.waitForTimeout(50)
    await page.keyboard.press('j')
    await page.waitForTimeout(100)
    await expect(rows.nth(5)).toHaveClass(/selected/)

    // Type "3k" to move up 3 rows (should be at row 2)
    await page.keyboard.press('3')
    await page.waitForTimeout(50)
    await page.keyboard.press('k')
    await page.waitForTimeout(100)
    await expect(rows.nth(2)).toHaveClass(/selected/)
  })

  test('numeric extend selection selects N rows', async ({ page }) => {
    // Click first row to select it
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()
    await expect(rows.first()).toHaveClass(/selected/)

    // Type "3" then Shift+J to extend selection down 3 rows
    await page.keyboard.press('3')
    await page.waitForTimeout(50)
    await page.keyboard.press('Shift+j')
    await page.waitForTimeout(100)

    // Rows 0, 1, 2, 3 should be selected (anchor at 0, cursor at 3)
    await expect(rows.nth(0)).toHaveClass(/selected/)
    await expect(rows.nth(1)).toHaveClass(/selected/)
    await expect(rows.nth(2)).toHaveClass(/selected/)
    await expect(rows.nth(3)).toHaveClass(/selected/)
    // Row 4 should NOT be selected
    await expect(rows.nth(4)).not.toHaveClass(/selected/)
  })

  test('mouse: shift-click extends a range from the anchor', async ({ page }) => {
    const rows = page.locator('.data-table tbody tr')
    await rows.nth(1).click()
    await expect(rows.nth(1)).toHaveClass(/selected/)

    // Shift-click row 4 → rows 1..4 selected, 0 and 5 excluded
    await rows.nth(4).click({ modifiers: ['Shift'] })
    await expect(rows.nth(0)).not.toHaveClass(/selected/)
    await expect(rows.nth(1)).toHaveClass(/selected/)
    await expect(rows.nth(2)).toHaveClass(/selected/)
    await expect(rows.nth(3)).toHaveClass(/selected/)
    await expect(rows.nth(4)).toHaveClass(/selected/)
    await expect(rows.nth(5)).not.toHaveClass(/selected/)

    // The shift-click must not leave a native browser text selection behind
    const textSelection = await page.evaluate(() => window.getSelection()?.toString() ?? '')
    expect(textSelection).toBe('')
  })

  test('mouse: ctrl/meta-click toggles disjoint rows', async ({ page }) => {
    const rows = page.locator('.data-table tbody tr')
    await rows.nth(0).click()
    await expect(rows.nth(0)).toHaveClass(/selected/)

    // Modifier-click a non-adjacent row: pins the prior selection, adds this one
    await rows.nth(3).click({ modifiers: ['ControlOrMeta'] })
    await expect(rows.nth(0)).toHaveClass(/selected/)
    await expect(rows.nth(3)).toHaveClass(/selected/)
    await expect(rows.nth(1)).not.toHaveClass(/selected/)
    await expect(rows.nth(2)).not.toHaveClass(/selected/)

    // Modifier-click it again toggles it back off, prior selection intact
    await rows.nth(3).click({ modifiers: ['ControlOrMeta'] })
    await expect(rows.nth(3)).not.toHaveClass(/selected/)
    await expect(rows.nth(0)).toHaveClass(/selected/)
  })

  test('ctrl+a selects the whole page, escape clears', async ({ page }) => {
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()

    await page.keyboard.press('Control+a')
    await page.waitForTimeout(100)
    const count = await rows.count()
    for (let i = 0; i < count; i++) {
      await expect(rows.nth(i)).toHaveClass(/selected/)
    }

    await page.keyboard.press('Escape')
    await page.waitForTimeout(100)
    for (let i = 0; i < count; i++) {
      await expect(rows.nth(i)).not.toHaveClass(/selected/)
    }
  })

  test('selection survives a page turn (commitOnRowsChange)', async ({ page }) => {
    const rows = page.locator('.data-table tbody tr')
    // Range-select rows 1–3 on page 1
    await rows.nth(1).click()
    await rows.nth(3).click({ modifiers: ['Shift'] })
    await expect(rows.nth(1)).toHaveClass(/selected/)
    await expect(rows.nth(2)).toHaveClass(/selected/)
    await expect(rows.nth(3)).toHaveClass(/selected/)

    // Next page (→): the range is frozen into the selection by identity
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(100)
    // Nothing on page 2 is selected (the pinned ids aren't on this page)…
    const count = await rows.count()
    for (let i = 0; i < count; i++) {
      await expect(rows.nth(i)).not.toHaveClass(/selected/)
    }
    // …but the selection is still there — the hint shows all three
    await expect(page.locator('.data-table-app .hint strong')).toHaveText('(3 selected)')

    // Back to page 1 (←): the same three rows are still selected
    await page.keyboard.press('ArrowLeft')
    await page.waitForTimeout(100)
    await expect(rows.nth(1)).toHaveClass(/selected/)
    await expect(rows.nth(2)).toHaveClass(/selected/)
    await expect(rows.nth(3)).toHaveClass(/selected/)
    await expect(rows.nth(0)).not.toHaveClass(/selected/)
    await expect(rows.nth(4)).not.toHaveClass(/selected/)
  })

  test('can sort columns with single keys', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    const firstCell = page.locator('.data-table tbody tr:first-child td:first-child')
    await expect(firstCell).toHaveText('Alpha-1')

    // Press 'n' to sort by name ascending
    await page.keyboard.press('n')
    await page.waitForTimeout(100)
    await expect(firstCell).toHaveText('Alpha-1')

    // Press Shift+N to sort by name descending
    await page.keyboard.press('Shift+n')
    await page.waitForTimeout(100)
    const text = await firstCell.textContent()
    expect(text).toMatch(/^Zeta-/)
  })

  test('shortcuts modal has two-column layout for certain groups', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Verify two-column tables exist for Sort, Row Navigation, and Page Navigation
    const tables = page.locator('.kbd-table')
    await expect(tables).toHaveCount(3)

    await page.keyboard.press('Escape')
  })

  test('conflicting binding shows a details tooltip on hover', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // The "Table: Duplicate" group carries an intentional prefix conflict:
    // `d` (Duplicate row) is a prefix of `d \d+` (Duplicate N times), so both
    // sides are flagged. Hover each and assert the exact relation it reports.
    // Match on the exact label span (the rendered tooltip text also mentions the
    // other action, so a loose `hasText` would leak across both rows).
    const dupRowChip = page.locator('.kbd-action')
      .filter({ has: page.getByText('Duplicate row', { exact: true }) })
      .locator('.kbd-kbd.conflict').first()
    const dupNChip = page.locator('.kbd-action')
      .filter({ has: page.getByText('Duplicate N times', { exact: true }) })
      .locator('.kbd-kbd.conflict').first()
    await expect(dupRowChip).toBeVisible()

    // No tooltip until hover
    await expect(page.locator('[role="tooltip"]')).toHaveCount(0)

    // Shorter binding reports the forward relation, naming the colliding action.
    // (Other tooltips can coexist — the `\d+` chip has its own pattern tooltip —
    // so scope each assertion to the tooltip carrying its distinctive phrase.)
    await dupRowChip.hover()
    await expect(page.getByRole('tooltip').filter({ hasText: 'is a prefix of' })).toHaveText(
      'Binding conflict: • is a prefix of D (Duplicate N times)',
      { timeout: 3000 },
    )

    // Longer binding reports the reverse relation (mgu-style "shares a prefix with…").
    await page.mouse.move(0, 0)
    await dupNChip.hover()
    await expect(page.getByRole('tooltip').filter({ hasText: 'shares a prefix with' })).toHaveText(
      'Binding conflict: • shares a prefix with D (Duplicate row)',
      { timeout: 3000 },
    )

    await page.keyboard.press('Escape')
  })

  test('a disabled binding does not consume its key (falls through)', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Record whether use-kbd's window keydown handler preventDefaulted the event.
    // This listener is added after use-kbd's (mount) so it observes the final state.
    await page.evaluate(() => {
      const w = window as unknown as { __pd: boolean | null }
      w.__pd = null
      window.addEventListener('keydown', (e) => { w.__pd = e.defaultPrevented }, { passive: true })
    })
    const lastPrevented = () => page.evaluate(() => (window as unknown as { __pd: boolean | null }).__pd)

    // 'q' is bound only to a disabled action → must fall through, not be consumed.
    await page.keyboard.press('q')
    expect(await lastPrevented()).toBe(false)

    // Control: 'n' (Sort by name ↑) is enabled → it IS consumed.
    await page.keyboard.press('n')
    expect(await lastPrevented()).toBe(true)
  })

  test('Escape falls through when nothing is selected (clear gated on selection)', async ({ page }) => {
    // Select a row so the built-in clear (Escape) is enabled.
    await page.locator('.data-table tbody tr').first().click()
    await expect(page.locator('.data-table tbody tr.selected')).toHaveCount(1)

    await page.evaluate(() => {
      const w = window as unknown as { __pd: boolean | null }
      w.__pd = null
      window.addEventListener('keydown', (e) => { w.__pd = e.defaultPrevented }, { passive: true })
    })
    const lastPrevented = () => page.evaluate(() => (window as unknown as { __pd: boolean | null }).__pd)

    // With a selection, Escape clears it and IS consumed.
    await page.keyboard.press('Escape')
    expect(await lastPrevented()).toBe(true)
    await expect(page.locator('.data-table tbody tr.selected')).toHaveCount(0)

    // Now nothing is selected → clear is disabled → Escape falls through.
    await page.keyboard.press('Escape')
    expect(await lastPrevented()).toBe(false)
  })

  test('can edit shortcut in modal', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Find editable kbd element with 'N' (sort by name)
    const kbdElement = page.locator('.kbd-kbd.editable', { hasText: 'N' }).first()
    await expect(kbdElement).toBeVisible()

    await kbdElement.click()
    await page.waitForTimeout(100)

    const editingElement = page.locator('.kbd-kbd.editing')
    await expect(editingElement).toBeVisible({ timeout: 2000 })

    // Press new key
    await page.keyboard.press('x')
    await page.waitForTimeout(1200)

    // Should show new key (use .first() to avoid matching the '\f x' binding which also contains 'X')
    await expect(page.locator('.kbd-kbd', { hasText: 'X' }).first()).toBeVisible()
  })

  test('shortcuts disabled while editing binding', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Click on a shortcut to start editing
    const kbdElement = page.locator('.kbd-kbd.editable', { hasText: 'N' }).first()
    await kbdElement.click()
    await page.waitForTimeout(100)

    // Should be editing
    await expect(page.locator('.kbd-kbd.editing')).toBeVisible()

    // Try to navigate with 'g t' sequence - should NOT navigate
    await page.keyboard.press('g')
    await page.waitForTimeout(100)

    // The 'g' should be captured by the editing input, not trigger navigation
    // URL should still be /table
    await expect(page).toHaveURL('/table')

    // Cancel editing with Escape
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)

    // Now try navigation - should work
    await page.keyboard.press('g')
    await page.waitForTimeout(100)
    await page.keyboard.press('c')
    await page.waitForTimeout(500)

    await expect(page).toHaveURL('/canvas')
  })

  test('backspace during digit sequence edits instead of executing', async ({ page }) => {
    // Click first row to select and establish cursor position
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()
    await expect(rows.first()).toHaveClass(/selected/)

    // Get initial cursor position
    const initialId = await rows.first().getAttribute('data-row-id')

    // Type '1 2' to start a digit sequence (for \d+ j pattern)
    await page.keyboard.press('1')
    await page.waitForTimeout(50)
    await page.keyboard.press('2')
    await page.waitForTimeout(50)

    // SequenceModal should be showing with "1 2"
    const seqModal = page.locator('.kbd-sequence')
    await expect(seqModal).toBeVisible()
    const seqKeys = page.locator('.kbd-sequence-keys')
    await expect(seqKeys).toContainText('1')
    await expect(seqKeys).toContainText('2')

    // Press backspace - should edit sequence to just "1", NOT execute
    await page.keyboard.press('Backspace')
    await page.waitForTimeout(100)

    // Modal should still be open with just "1"
    await expect(seqModal).toBeVisible()
    // The sequence should now be just "1" (the "2" was removed)
    const keysText = await seqKeys.textContent()
    expect(keysText).not.toContain('2')

    // Cursor should still be on the same row (action was NOT executed)
    // If backspace incorrectly executed, we'd have moved down 12 rows
    const currentlySelected = page.locator('tr.selected')
    const currentId = await currentlySelected.first().getAttribute('data-row-id')
    expect(currentId).toBe(initialId)

    // Now press Escape to cancel
    await page.keyboard.press('Escape')
    await expect(seqModal).not.toBeVisible()
  })

  test('g N Enter goes to page N', async ({ page }) => {
    // Verify we start on page 1
    const pageInfo = page.locator('.pagination-controls')
    await expect(pageInfo).toContainText('1–20 of 1000')

    // Type "g 1 0" then Enter to go to page 10
    await page.keyboard.press('g')
    await page.waitForTimeout(50)
    await page.keyboard.press('1')
    await page.waitForTimeout(50)
    await page.keyboard.press('0')
    await page.waitForTimeout(50)

    // SequenceModal should show "Go to page 10"
    const seqModal = page.locator('.kbd-sequence')
    await expect(seqModal).toBeVisible()

    // Press Enter to execute
    await page.keyboard.press('Enter')
    await page.waitForTimeout(100)

    // Modal should close
    await expect(seqModal).not.toBeVisible()

    // Should now be on page 10 (showing rows 181-200)
    await expect(pageInfo).toContainText('181–200 of 1000')
  })

  test('SequenceModal shows modifier icons for key combos', async ({ page }) => {
    // Start a sequence with 'g' (which has partial matches like 'g t', 'g \d+')
    await page.keyboard.press('g')
    await page.waitForTimeout(50)

    // SequenceModal should be visible
    const seqModal = page.locator('.kbd-sequence')
    await expect(seqModal).toBeVisible()

    // Now press Ctrl+X - an invalid key combo that doesn't match any pattern
    // This will show "No matching shortcuts" but should display the modifier icon
    await page.keyboard.press('Control+x')
    await page.waitForTimeout(50)

    // The modal should still be visible (showing "No matching shortcuts")
    await expect(seqModal).toBeVisible()

    // The sequence keys section should contain a modifier icon SVG (for ctrl)
    const modifierIcon = seqModal.locator('.kbd-sequence-keys .kbd-modifier-icon')
    await expect(modifierIcon).toBeVisible()

    // Verify it's actually an SVG element (not just text with the class)
    const tagName = await modifierIcon.evaluate(el => el.tagName.toLowerCase())
    expect(tagName).toBe('svg')

    // Should show "No matching shortcuts" message
    await expect(seqModal.locator('.kbd-sequence-empty')).toBeVisible()

    // Press Escape and test modifier icons in completions list
    await page.keyboard.press('Escape')
    await expect(seqModal).not.toBeVisible()

    // Press a digit to show completions with modifier keys (like Shift+K, Shift+J)
    await page.keyboard.press('3')
    await page.waitForTimeout(50)
    await expect(seqModal).toBeVisible()

    // Completions should include Shift+K and Shift+J which should have modifier icons
    const completionModifierIcon = seqModal.locator('.kbd-sequence-completions .kbd-modifier-icon')
    await expect(completionModifierIcon.first()).toBeVisible()

    // Verify it's an SVG
    const completionTagName = await completionModifierIcon.first().evaluate(el => el.tagName.toLowerCase())
    expect(completionTagName).toBe('svg')

    // Press Escape to cancel
    await page.keyboard.press('Escape')
    await expect(seqModal).not.toBeVisible()
  })

  test('omnibar shows endpoint results with empty query (minQueryLength: 0)', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Open omnibar without typing anything
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })

    // Wait for endpoint results to load (minQueryLength: 0 means they appear immediately)
    await page.waitForTimeout(500)

    // Table rows should appear with their group label
    await expect(page.locator('.kbd-omnibar-result-category', { hasText: 'Table Rows' }).first()).toBeVisible()
    await expect(page.locator('.kbd-omnibar-result-label', { hasText: 'Alpha-1' })).toBeVisible()
  })

  test('sync filter endpoint shows instant results', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Open omnibar
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })

    // Type "active" to filter - sync endpoint should respond instantly
    await page.keyboard.type('active')
    await page.waitForTimeout(100) // Minimal wait - sync should be near-instant

    // Quick Filters group should appear (from sync filter endpoint)
    await expect(page.locator('.kbd-omnibar-result-category', { hasText: 'Quick Filters' }).first()).toBeVisible()
    await expect(page.locator('.kbd-omnibar-result-label', { hasText: 'Filter: active' })).toBeVisible()

    // Click the filter to apply it
    await page.locator('.kbd-omnibar-result-label', { hasText: 'Filter: active' }).click()
    await page.waitForTimeout(200)

    // Omnibar should close and table should be filtered
    await expect(page.locator('.kbd-omnibar')).not.toBeVisible()

    // Verify table only shows active rows (status is in 2nd column)
    const statusCell = page.locator('.data-table tbody tr:first-child td:nth-child(2)')
    await expect(statusCell).toContainText('active')
  })

  test('omnibar number-aware search shows placeholder actions', async ({ page }) => {
    // Click first row to select it
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()
    await expect(rows.first()).toHaveClass(/selected/)

    // Open omnibar and type text + number to find placeholder actions
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })

    // Type "up n" - this should match "Up N rows"
    await page.keyboard.type('up n')

    // Wait for "Up N rows" to appear in results (with increased timeout for CI)
    await expect(page.getByText('Up N rows', { exact: true })).toBeVisible({ timeout: 10000 })

    // Verify it has the ## placeholder indicator in the binding
    await expect(page.getByText('##').first()).toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('omnibar number-aware search executes with captured value', async ({ page }) => {
    // Click first row to select it
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()
    await expect(rows.first()).toHaveClass(/selected/)

    // Open omnibar and search for "down 3"
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })

    await page.keyboard.type('down 3')
    await page.waitForTimeout(200)

    // Should show "Down N rows" at the top (boosted because of placeholder match)
    const firstResult = page.locator('.kbd-omnibar-result-label').first()
    await expect(firstResult).toHaveText('Down N rows')

    // Press Enter to execute
    await page.keyboard.press('Enter')
    await page.waitForTimeout(200)

    // Should have moved down 3 rows (row 3 should be selected, 0-indexed)
    await expect(rows.nth(3)).toHaveClass(/selected/)
  })

  test('omnibar shows parameter entry for placeholder action without number', async ({ page }) => {
    // Click first row to select it
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()
    await expect(rows.first()).toHaveClass(/selected/)

    // Open omnibar and search for "down rows" without a number
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })

    await page.keyboard.type('down rows')
    await page.waitForTimeout(200)

    // Should show "Down N rows" at the top
    const firstResult = page.locator('.kbd-omnibar-result-label').first()
    await expect(firstResult).toHaveText('Down N rows')

    // Click on "Down N rows" (which has placeholder)
    await firstResult.click()
    await page.waitForTimeout(100)

    // Should show parameter entry UI
    await expect(page.locator('.kbd-omnibar-param-entry')).toBeVisible()
    await expect(page.locator('.kbd-omnibar-param-label', { hasText: 'Down N rows' })).toBeVisible()

    // Enter a value
    await page.keyboard.type('4')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(200)

    // Should have moved down 4 rows
    await expect(rows.nth(4)).toHaveClass(/selected/)
  })

  test('omnibar click execution: Row down moves selection', async ({ page }) => {
    // Simulate mobile-style usage: clicking through omnibar instead of keyboard
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()
    await expect(rows.first()).toHaveClass(/selected/)

    // Open omnibar via Cmd+K (or could use a click on FAB in real mobile)
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })

    // Type to find "Row down"
    await page.keyboard.type('row down')
    await page.waitForTimeout(200)

    // Click on "Row down" result
    const rowDownResult = page.locator('.kbd-omnibar-result-label', { hasText: 'Row down' })
    await expect(rowDownResult).toBeVisible()
    await rowDownResult.click()
    await page.waitForTimeout(200)

    // Should have moved down 1 row (row 1 selected, 0-indexed)
    await expect(rows.nth(1)).toHaveClass(/selected/)
    await expect(rows.first()).not.toHaveClass(/selected/)
  })

  test('omnibar click execution: can execute same action repeatedly', async ({ page }) => {
    // Test that clicking the same action multiple times works
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()
    await expect(rows.first()).toHaveClass(/selected/)

    // Execute "Row down" 3 times via omnibar clicks
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('Meta+k')
      await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })

      // Type to find "Row down"
      await page.keyboard.type('row down')
      await page.waitForTimeout(200)

      const rowDownResult = page.locator('.kbd-omnibar-result-label', { hasText: 'Row down' })
      await rowDownResult.click()
      await page.waitForTimeout(200)
    }

    // Should be on row 3 (started at 0, moved down 3 times)
    await expect(rows.nth(3)).toHaveClass(/selected/)
  })

  test('omnibar click execution: recent actions appear first', async ({ page }) => {
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()

    // Execute "Row down" via omnibar
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })
    await page.keyboard.type('row down')
    await page.waitForTimeout(200)
    const rowDownResult = page.locator('.kbd-omnibar-result-label', { hasText: 'Row down' })
    await rowDownResult.click()
    await page.waitForTimeout(200)

    // Open omnibar again with empty query
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })

    // "Row down" should be first (as a recent action)
    const firstResult = page.locator('.kbd-omnibar-result-label').first()
    await expect(firstResult).toHaveText('Row down')

    // Click to execute again
    await firstResult.click()
    await page.waitForTimeout(200)

    // Should now be on row 2
    await expect(rows.nth(2)).toHaveClass(/selected/)
  })

  test('omnibar parameter entry: Down 4 rows moves to row 4 (not row 3)', async ({ page }) => {
    // This test reproduces a bug where "Down N rows" was moving N-1 rows
    // User workflow: page loads with row 0 selected by default (no click)
    const rows = page.locator('.data-table tbody tr')

    // Verify row 0 is selected by default (hoveredIndex initializes to 0)
    await expect(rows.first()).toHaveClass(/selected/)

    // Open omnibar WITHOUT clicking on the table first
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })

    // Search for "Down N rows"
    await page.keyboard.type('down n')
    await page.waitForTimeout(200)

    // Click on it to trigger parameter entry
    const downNResult = page.getByText('Down N rows', { exact: true })
    await downNResult.click()
    await page.waitForTimeout(100)

    // Enter "4" and confirm
    await expect(page.locator('.kbd-omnibar-param-entry')).toBeVisible()
    await page.keyboard.type('4')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(200)

    // Should be at row 4 (Epsilon-1), NOT row 3 (Delta-1)
    // Row indices: 0=Alpha, 1=Beta, 2=Gamma, 3=Delta, 4=Epsilon
    await expect(rows.nth(4)).toHaveClass(/selected/)
    await expect(rows.nth(3)).not.toHaveClass(/selected/)
  })

  test('clicking SpeedDial to open omnibar does not reset table selection', async ({ page }) => {
    // Bug: clicking the floating search button triggered document click handler
    // which reset hoveredIndex to -1, causing off-by-one errors
    const rows = page.locator('.data-table tbody tr')

    // Select row 2 (Gamma-1) first
    await rows.nth(2).click()
    await expect(rows.nth(2)).toHaveClass(/selected/)

    // Click the SpeedDial primary button (always visible)
    const primaryBtn = page.locator('.kbd-speed-dial-primary')
    await primaryBtn.click()
    await page.waitForTimeout(100)

    // Selection should still be on row 2 (not reset to -1)
    await expect(rows.nth(2)).toHaveClass(/selected/)
  })

  test('SpeedDial collapses on touch devices after chevron tap', async ({ browser }) => {
    // Emulate a touch device (no mouse hover)
    const context = await browser.newContext({
      hasTouch: true,
      viewport: { width: 375, height: 667 },
    })
    const page = await context.newPage()
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
    })
    await page.goto('/table')
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()

    const chevron = page.locator('.kbd-speed-dial-chevron')
    const actions = page.locator('.kbd-speed-dial-action')

    // Tap chevron to expand (sets sticky)
    await chevron.tap()
    await page.waitForTimeout(200)
    await expect(actions.first()).toBeVisible()

    // Tap chevron again to collapse
    await chevron.tap()
    await page.waitForTimeout(200)
    await expect(actions.first()).not.toBeVisible()

    // Verify expand/collapse cycle works repeatedly
    await chevron.tap()
    await page.waitForTimeout(200)
    await expect(actions.first()).toBeVisible()

    await chevron.tap()
    await page.waitForTimeout(200)
    await expect(actions.first()).not.toBeVisible()

    await context.close()
  })

  test('omnibar click execution: placeholder action shows param entry on repeat', async ({ page }) => {
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()

    // First, execute "Down N rows" with parameter entry
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })
    await page.keyboard.type('down n rows')
    await page.waitForTimeout(200)
    const downNResult = page.getByText('Down N rows', { exact: true })
    await downNResult.click()
    await page.waitForTimeout(100)

    // Enter parameter
    await expect(page.locator('.kbd-omnibar-param-entry')).toBeVisible()
    await page.keyboard.type('2')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(200)

    // Should be at row 2
    await expect(rows.nth(2)).toHaveClass(/selected/)

    // Now open omnibar again - "Down N rows" should be in recents
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })

    // Click on it again (should show param entry, not execute immediately)
    const firstResult = page.locator('.kbd-omnibar-result-label').first()
    await expect(firstResult).toHaveText('Down N rows')
    await firstResult.click()
    await page.waitForTimeout(100)

    // Should show parameter entry again
    await expect(page.locator('.kbd-omnibar-param-entry')).toBeVisible()

    // Enter new value
    await page.keyboard.type('3')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(200)

    // Should be at row 5 (2 + 3)
    await expect(rows.nth(5)).toHaveClass(/selected/)
  })
})

test.describe('Float Placeholder', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
    })
    await page.goto('/table')
    // Wait for React effects to register keyboard listeners
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
  })

  test('key+float sequence: o then float then Enter executes scale', async ({ page }) => {
    // Select first row and note its value
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()
    await expect(rows.first()).toHaveClass(/selected/)

    const valueCell = page.locator('.data-table tbody tr:first-child td:nth-child(3)')
    const originalValue = parseInt(await valueCell.textContent() ?? '0', 10)

    // Type "o 2 Enter" to scale by 2 (integer, simpler case)
    await page.keyboard.press('o')
    await page.waitForTimeout(50)
    await page.keyboard.press('2')
    await page.waitForTimeout(50)

    // SequenceModal should be visible with the partial sequence
    const seqModal = page.locator('.kbd-sequence')
    await expect(seqModal).toBeVisible()

    // Press Enter to finalize and execute
    await page.keyboard.press('Enter')
    await page.waitForTimeout(200)

    // Value should be doubled
    const newValue = parseInt(await valueCell.textContent() ?? '0', 10)
    expect(newValue).toBe(Math.round(originalValue * 2))
  })

  test('key+float sequence: o then decimal then Enter executes scale', async ({ page }) => {
    // Select first row and note its value
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()
    await expect(rows.first()).toHaveClass(/selected/)

    const valueCell = page.locator('.data-table tbody tr:first-child td:nth-child(3)')
    const originalValue = parseInt(await valueCell.textContent() ?? '0', 10)

    // Type "o 0 . 5 Enter" to scale by 0.5
    await page.keyboard.press('o')
    await page.waitForTimeout(50)
    await page.keyboard.press('0')
    await page.waitForTimeout(50)
    await page.keyboard.press('.')
    await page.waitForTimeout(50)
    await page.keyboard.press('5')
    await page.waitForTimeout(50)

    // SequenceModal should show the sequence
    const seqModal = page.locator('.kbd-sequence')
    await expect(seqModal).toBeVisible()

    // Press Enter to finalize and execute
    await page.keyboard.press('Enter')
    await page.waitForTimeout(200)

    // Value should be halved
    const newValue = parseInt(await valueCell.textContent() ?? '0', 10)
    expect(newValue).toBe(Math.round(originalValue * 0.5))
  })

  test('float-first sequence: decimal then x sets value', async ({ page }) => {
    // Select first row
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()
    await expect(rows.first()).toHaveClass(/selected/)

    // Type "99.5 x" to set value to 100 (rounded)
    await page.keyboard.press('9')
    await page.waitForTimeout(50)
    await page.keyboard.press('9')
    await page.waitForTimeout(50)
    await page.keyboard.press('.')
    await page.waitForTimeout(50)
    await page.keyboard.press('5')
    await page.waitForTimeout(50)

    // SequenceModal should be visible
    const seqModal = page.locator('.kbd-sequence')
    await expect(seqModal).toBeVisible()

    // Press x to finalize float and complete the sequence
    await page.keyboard.press('x')
    await page.waitForTimeout(200)

    // Sequence modal should close (sequence completed)
    await expect(seqModal).not.toBeVisible()

    // Value should now be 100 (Math.round(99.5))
    const valueCell = page.locator('.data-table tbody tr:first-child td:nth-child(3)')
    expect(await valueCell.textContent()).toBe('100')
  })

  test('float-first sequence: integer then x also works', async ({ page }) => {
    // Select first row
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()
    await expect(rows.first()).toHaveClass(/selected/)

    // Type "42 x" (integer, no dot)
    await page.keyboard.press('4')
    await page.waitForTimeout(50)
    await page.keyboard.press('2')
    await page.waitForTimeout(50)
    await page.keyboard.press('x')
    await page.waitForTimeout(200)

    const valueCell = page.locator('.data-table tbody tr:first-child td:nth-child(3)')
    expect(await valueCell.textContent()).toBe('42')
  })

  test('SequenceModal shows float placeholder completions', async ({ page }) => {
    // Type 'o' to start the "o \f" sequence
    await page.keyboard.press('o')
    await page.waitForTimeout(50)

    const seqModal = page.locator('.kbd-sequence')
    await expect(seqModal).toBeVisible()

    // Should show completions including "Scale values by N"
    await expect(seqModal.locator('.kbd-sequence-actions', { hasText: 'Scale values by N' })).toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('LookupModal shows float placeholder bindings', async ({ page }) => {
    // Open lookup modal
    await page.keyboard.press('Meta+Shift+k')
    await page.waitForSelector('.kbd-lookup', { timeout: 5000 })

    // Should show bindings that include float placeholders
    // Look for the ⟨#.#⟩ display in the results
    await expect(page.locator('.kbd-lookup-result .kbd-kbd', { hasText: '⟨#.#⟩' }).first()).toBeVisible()

    // Type 'o' to filter to the o \f binding
    await page.keyboard.press('o')
    await page.waitForTimeout(100)

    // Should show "Scale values by N" in filtered results
    await expect(page.locator('.kbd-lookup-labels', { hasText: 'Scale values by N' })).toBeVisible()

    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
  })

  test('LookupModal filters float bindings when typing dot', async ({ page }) => {
    // Open lookup modal
    await page.keyboard.press('Meta+Shift+k')
    await page.waitForSelector('.kbd-lookup', { timeout: 5000 })

    // Type a digit then dot to filter to float-only patterns
    await page.keyboard.press('1')
    await page.waitForTimeout(50)
    await page.keyboard.press('.')
    await page.waitForTimeout(100)

    // \d+ patterns should be filtered out (dot is not a digit)
    // Only \f patterns should remain
    const results = page.locator('.kbd-lookup-result')
    const count = await results.count()
    expect(count).toBeGreaterThan(0)

    // All remaining results should have float placeholders
    for (let i = 0; i < count; i++) {
      const binding = results.nth(i).locator('.kbd-lookup-binding')
      await expect(binding.locator('.kbd-kbd', { hasText: '⟨#.#⟩' })).toBeVisible()
    }

    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
  })

  test('omnibar param entry accepts decimal values for float actions', async ({ page }) => {
    // Select first row
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()
    await expect(rows.first()).toHaveClass(/selected/)

    const valueCell = page.locator('.data-table tbody tr:first-child td:nth-child(3)')
    const originalValue = parseInt(await valueCell.textContent() ?? '0', 10)

    // Open omnibar and search for "scale"
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })

    await page.keyboard.type('scale')
    await page.waitForTimeout(200)

    // Click on "Scale values by N" to trigger param entry
    const scaleResult = page.locator('.kbd-omnibar-result-label', { hasText: 'Scale values by N' })
    await expect(scaleResult).toBeVisible()
    await scaleResult.click()
    await page.waitForTimeout(100)

    // Should show parameter entry
    await expect(page.locator('.kbd-omnibar-param-entry')).toBeVisible()

    // Enter a decimal value
    await page.keyboard.type('1.5')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(200)

    // Value should be scaled by 1.5
    const newValue = parseInt(await valueCell.textContent() ?? '0', 10)
    expect(newValue).toBe(Math.round(originalValue * 1.5))
  })

  test('omnibar number-aware search works with float query', async ({ page }) => {
    // Select first row
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()
    await expect(rows.first()).toHaveClass(/selected/)

    const valueCell = page.locator('.data-table tbody tr:first-child td:nth-child(3)')
    const originalValue = parseInt(await valueCell.textContent() ?? '0', 10)

    // Open omnibar and search "scale 2.5"
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })

    await page.keyboard.type('scale 2.5')
    await page.waitForTimeout(200)

    // Should show "Scale values by N" as top result
    const firstResult = page.locator('.kbd-omnibar-result-label').first()
    await expect(firstResult).toHaveText('Scale values by N')

    // Execute it (number 2.5 captured from query)
    await page.keyboard.press('Enter')
    await page.waitForTimeout(200)

    // Value should be scaled by 2.5
    const newValue = parseInt(await valueCell.textContent() ?? '0', 10)
    expect(newValue).toBe(Math.round(originalValue * 2.5))
  })

  test('backspace during float sequence edits instead of executing', async ({ page }) => {
    // Type "o 1 . 5" to start an o \f sequence
    await page.keyboard.press('o')
    await page.waitForTimeout(50)
    await page.keyboard.press('1')
    await page.waitForTimeout(50)
    await page.keyboard.press('.')
    await page.waitForTimeout(50)
    await page.keyboard.press('5')
    await page.waitForTimeout(50)

    const seqModal = page.locator('.kbd-sequence')
    await expect(seqModal).toBeVisible()
    const seqKeys = page.locator('.kbd-sequence-keys')
    await expect(seqKeys).toContainText('5')

    // Backspace should remove the '5', not execute
    await page.keyboard.press('Backspace')
    await page.waitForTimeout(100)

    // Modal should still be open
    await expect(seqModal).toBeVisible()

    // The '5' should be gone from the sequence display
    const keysText = await seqKeys.textContent()
    // Should still have 'O', '1', '.' but not '5'
    expect(keysText).toContain('O')
    expect(keysText).toContain('1')

    await page.keyboard.press('Escape')
  })

  test('SequenceModal shows completions for partial float with trailing dot', async ({ page }) => {
    // Type "4." — a partial float (trailing dot, mid-accumulation)
    await page.keyboard.press('4')
    await page.waitForTimeout(50)
    await page.keyboard.press('.')
    await page.waitForTimeout(50)

    const seqModal = page.locator('.kbd-sequence')
    await expect(seqModal).toBeVisible()

    // Should show completions; "4." parses as 4, so N is substituted with 4
    await expect(seqModal.locator('.kbd-sequence-actions', { hasText: 'Set values to 4' })).toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('SequenceModal shows completions for leading dot (start of float)', async ({ page }) => {
    // Type "." — leading dot, valid start of a float like .5
    await page.keyboard.press('.')
    await page.waitForTimeout(50)

    const seqModal = page.locator('.kbd-sequence')
    await expect(seqModal).toBeVisible()

    // Should show float-first completions
    await expect(seqModal.locator('.kbd-sequence-actions', { hasText: 'Set values to N' })).toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('SequenceModal shows completions for leading dot with digit', async ({ page }) => {
    // Type ".9" — leading dot followed by digit
    await page.keyboard.press('.')
    await page.waitForTimeout(50)
    await page.keyboard.press('9')
    await page.waitForTimeout(50)

    const seqModal = page.locator('.kbd-sequence')
    await expect(seqModal).toBeVisible()

    // ".9" parses as 0.9, so N is substituted
    await expect(seqModal.locator('.kbd-sequence-actions', { hasText: 'Set values to 0.9' })).toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('trailing dot float finalizes when followed by non-float key', async ({ page }) => {
    // Select first row
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()
    await expect(rows.first()).toHaveClass(/selected/)

    const valueCell = page.locator('.data-table tbody tr:first-child td:nth-child(3)')

    // Type "4. x" — trailing dot should finalize as 4
    await page.keyboard.press('4')
    await page.waitForTimeout(50)
    await page.keyboard.press('.')
    await page.waitForTimeout(50)
    await page.keyboard.press('x')
    await page.waitForTimeout(200)

    // Value should now be 4 (parseFloat("4.") === 4)
    expect(await valueCell.textContent()).toBe('4')
  })

  test('shortcuts modal shows float placeholder in bindings', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Find the "Scale values by N" action row
    const scaleAction = page.locator('.kbd-action', { hasText: 'Scale values by N' })
    await expect(scaleAction).toBeVisible()

    // Its binding should contain a #.# placeholder
    const floatPlaceholder = scaleAction.locator('.kbd-placeholder', { hasText: '#.#' })
    await expect(floatPlaceholder).toBeVisible()

    // Also check the float-first binding "Set values to N"
    const setAction = page.locator('.kbd-action', { hasText: 'Set values to N' })
    await expect(setAction).toBeVisible()
    await expect(setAction.locator('.kbd-placeholder', { hasText: '#.#' })).toBeVisible()

    await page.keyboard.press('Escape')
  })
})

test.describe('Canvas Demo', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
      localStorage.removeItem('use-kbd-demo-recents')
    })
    await page.goto('/canvas')
    // Wait for React effects to register keyboard listeners
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
  })

  test('omnibar only shows canvas actions, not table actions', async ({ page }) => {
    // Open omnibar
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })

    // Search for "row" - should NOT find TableDemo's row navigation actions
    await page.keyboard.type('row')
    await page.waitForTimeout(200)

    // Should show "No matching commands" or only canvas-related results
    // Specifically, should NOT show "Row down" or "Row up" from TableDemo
    const rowDownResult = page.locator('.kbd-omnibar-result-label', { hasText: 'Row down' })
    await expect(rowDownResult).not.toBeVisible()

    const rowUpResult = page.locator('.kbd-omnibar-result-label', { hasText: 'Row up' })
    await expect(rowUpResult).not.toBeVisible()

    await page.keyboard.press('Escape')

    // Search for "sort" - should NOT find TableDemo's sort actions
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })
    await page.keyboard.type('sort')
    await page.waitForTimeout(200)

    const sortResult = page.locator('.kbd-omnibar-result-label', { hasText: 'Sort' })
    await expect(sortResult).not.toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('recent actions from other pages do not appear in canvas omnibar', async ({ page }) => {
    // First, go to table and execute an action
    await page.goto('/table')
    const rows = page.locator('.data-table tbody tr')
    await rows.first().click()

    // Execute "Row down" via keyboard
    await page.keyboard.press('j')
    await page.waitForTimeout(100)

    // Now navigate to canvas
    await page.goto('/canvas')
    await page.waitForTimeout(100)

    // Open omnibar - recents should NOT show table actions
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })

    // The recents should not show "Row down" since that action doesn't exist here
    const rowDownResult = page.locator('.kbd-omnibar-result-label', { hasText: 'Row down' })
    await expect(rowDownResult).not.toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('can switch tools with hotkeys', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Default tool should be pen (✏ is active)
    await expect(page.locator('.tool-btn.active')).toHaveText('✏')

    // Press 'e' to switch to eraser
    await page.keyboard.press('e')
    await page.waitForTimeout(100)
    await expect(page.locator('.tool-btn.active')).toHaveText('⌫')

    // Press 'l' to switch to line
    await page.keyboard.press('l')
    await page.waitForTimeout(100)
    await expect(page.locator('.tool-btn.active')).toHaveText('╱')
  })

  test('can change colors with number keys', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Press '2' for red
    await page.keyboard.press('2')
    await page.waitForTimeout(100)

    // Red color button should be active
    const activeColor = page.locator('.color-btn.active')
    await expect(activeColor).toHaveCSS('background-color', 'rgb(239, 68, 68)')
  })

  test('hideFromModal actions are not shown in shortcuts modal', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // The hidden "Log state" action should NOT appear in the modal
    await expect(page.locator('.kbd-modal', { hasText: 'Log state' })).not.toBeVisible()
    await expect(page.locator('.kbd-modal', { hasText: 'Debug' })).not.toBeVisible()

    // But regular actions should still appear
    await expect(page.locator('.kbd-modal', { hasText: 'Pen tool' })).toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('shortcuts modal shows tool and color shortcuts', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Should have Tools group
    await expect(page.locator('.kbd-group', { hasText: 'TOOLS' })).toBeVisible()

    // Should have Colors group
    await expect(page.locator('.kbd-group', { hasText: 'COLORS' })).toBeVisible()
  })

  test('single binding mode: can remove and re-add binding', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Find the Pen tool shortcut (P)
    const penAction = page.locator('.kbd-action', { hasText: 'Pen tool' })
    await expect(penAction).toBeVisible()

    // Hover to reveal remove button
    const penKbd = penAction.locator('.kbd-kbd')
    await penKbd.hover()
    await page.waitForTimeout(100)

    // Click remove button
    const removeBtn = penAction.locator('.kbd-remove-btn')
    await removeBtn.click()
    await page.waitForTimeout(200)

    // Should now show add button (no kbd element)
    const addBtn = penAction.locator('.kbd-add-btn')
    await expect(addBtn).toBeVisible()

    // Click add button to re-add binding
    await addBtn.click()
    await page.waitForTimeout(100)

    // Should be in editing mode
    await expect(penAction.locator('.kbd-kbd.editing')).toBeVisible()

    // Press 'p' to reassign
    await page.keyboard.press('p')
    await page.waitForTimeout(1200)

    // Should show P again
    await expect(penAction.locator('.kbd-kbd', { hasText: 'P' })).toBeVisible()
  })
})

test.describe('Export/Import Bindings', () => {
  test('can export and import binding customizations', async ({ page }) => {
    // Clear any existing customizations
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
    })
    await page.goto('/table')

    // Step 1: Change a binding (N -> X for sort by name)
    await page.locator('body').click({ position: { x: 10, y: 10 } })
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    const kbdElement = page.locator('.kbd-kbd.editable', { hasText: 'N' }).first()
    await expect(kbdElement).toBeVisible()
    await kbdElement.click()
    await page.waitForTimeout(100)

    await expect(page.locator('.kbd-kbd.editing')).toBeVisible()
    await page.keyboard.press('x')
    await page.waitForTimeout(100)

    // Press Enter to confirm the binding
    await page.keyboard.press('Enter')
    await page.waitForTimeout(200)

    // Verify editing is complete
    await expect(page.locator('.kbd-kbd.editing')).not.toBeVisible()

    // Verify binding changed (use .first() to avoid matching the '\f x' binding which also contains 'X')
    await expect(page.locator('.kbd-kbd', { hasText: 'X' }).first()).toBeVisible()

    // Step 2: Export the bindings
    const downloadPromise = page.waitForEvent('download')
    await page.locator('.kbd-footer-btn', { hasText: 'Export' }).click()
    const download = await downloadPromise

    // Save the download to a temp file
    const downloadPath = await download.path()
    expect(downloadPath).toBeTruthy()

    // Read the exported content
    const fs = await import('fs/promises')
    const exportedContent = await fs.readFile(downloadPath!, 'utf-8')
    const exportedData = JSON.parse(exportedContent)

    // Verify export structure
    expect(exportedData.version).toBe('0.8.0')
    expect(exportedData.exportedAt).toBeTruthy()
    expect(exportedData.overrides).toBeTruthy()
    expect(exportedData.removedDefaults).toBeTruthy()

    // The custom binding should be in overrides
    expect(exportedData.overrides['x']).toBe('sort:name:asc')

    // Close modal
    await page.keyboard.press('Escape')

    // Step 3: Clear localStorage to simulate fresh profile
    await page.evaluate(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
    })
    await page.reload()

    // Step 4: Verify default binding (N) works
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Press N - should sort (default binding)
    const firstCell = page.locator('.data-table tbody tr:first-child td:first-child')
    await expect(firstCell).toHaveText('Alpha-1')

    await page.keyboard.press('n')
    await page.waitForTimeout(100)
    await expect(firstCell).toHaveText('Alpha-1') // Already sorted asc

    // Press X - should NOT sort (no binding yet)
    await page.keyboard.press('Shift+n') // First sort desc
    await page.waitForTimeout(100)
    const textAfterShiftN = await firstCell.textContent()
    expect(textAfterShiftN).toMatch(/^Zeta-/)

    await page.keyboard.press('x') // X has no binding yet
    await page.waitForTimeout(100)
    // Should still be Zeta (X didn't do anything)
    await expect(firstCell).toHaveText(textAfterShiftN!)

    // Step 5: Import the exported bindings
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Get the file input and set the file
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles({
      name: 'test-bindings.json',
      mimeType: 'application/json',
      buffer: Buffer.from(exportedContent),
    })
    await page.waitForTimeout(200)

    // Step 6: Verify imported binding works
    await page.keyboard.press('Escape') // Close modal

    // Now X should sort by name ascending
    await page.keyboard.press('x')
    await page.waitForTimeout(100)
    await expect(firstCell).toHaveText('Alpha-1')
  })

  test('import shows error for invalid JSON', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
    })
    await page.goto('/table')

    await page.locator('body').click({ position: { x: 10, y: 10 } })
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Try to import invalid JSON
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles({
      name: 'invalid.json',
      mimeType: 'application/json',
      buffer: Buffer.from('not valid json'),
    })
    await page.waitForTimeout(200)

    // Should show error message
    await expect(page.locator('.kbd-import-error')).toBeVisible()

    // Dismiss error
    await page.locator('.kbd-import-error button').click()
    await expect(page.locator('.kbd-import-error')).not.toBeVisible()
  })

  test('import shows error for missing fields', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
    })
    await page.goto('/table')

    await page.locator('body').click({ position: { x: 10, y: 10 } })
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Try to import JSON missing required fields
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles({
      name: 'incomplete.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ version: '0.8.0' })),
    })
    await page.waitForTimeout(200)

    // Should show error message about missing overrides
    await expect(page.locator('.kbd-import-error')).toBeVisible()
    await expect(page.locator('.kbd-import-error')).toContainText('overrides')
  })
})

test.describe('Calendar Demo', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
    })
    await page.goto('/calendar')
    // Wait for React effects to register keyboard listeners
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
  })

  test('can navigate with vim keys', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Get initially selected date
    const selected = page.locator('.calendar-day.selected')
    await expect(selected).toBeVisible()

    // Press 'l' to move right (next day)
    await page.keyboard.press('l')
    await page.waitForTimeout(100)

    // Selection should have moved
    const newSelected = page.locator('.calendar-day.selected')
    await expect(newSelected).toBeVisible()
  })

  test('arrow key aliases work for navigation', async ({ page }) => {
    // This tests that 'left'/'right'/'up'/'down' aliases work
    // (CalendarDemo uses these aliases in defaultBindings)
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Get the text content of selected date panel (shows full date)
    const getSelectedText = () => page.locator('.selected-date-panel h3').textContent()

    const initial = await getSelectedText()

    // Press ArrowRight - should move to next day (binding defined as 'right')
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(100)
    const afterRight = await getSelectedText()
    expect(afterRight).not.toBe(initial)

    // Press ArrowLeft - should move back (binding defined as 'left')
    await page.keyboard.press('ArrowLeft')
    await page.waitForTimeout(100)
    const afterLeft = await getSelectedText()
    expect(afterLeft).toBe(initial)
  })

  test('can switch view modes', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Default should show month view (calendar grid)
    await expect(page.locator('.calendar-grid')).toBeVisible()

    // Press 'w' for week view
    await page.keyboard.press('w')
    await page.waitForTimeout(100)
    await expect(page.locator('.week-view')).toBeVisible()

    // Press 'd' for day view
    await page.keyboard.press('d')
    await page.waitForTimeout(100)
    await expect(page.locator('.day-view')).toBeVisible()

    // Press 'm' to return to month view
    await page.keyboard.press('m')
    await page.waitForTimeout(100)
    await expect(page.locator('.calendar-grid')).toBeVisible()
  })

  test('can go to today with t key', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Navigate away from today using [ (prev month)
    await page.keyboard.press('[')
    await page.waitForTimeout(100)

    // Press 't' to go back to today
    await page.keyboard.press('t')
    await page.waitForTimeout(100)

    // Today should be both selected and marked as today
    const todayCell = page.locator('.calendar-day.today.selected')
    await expect(todayCell).toBeVisible()
  })
})

test.describe('Modes', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
      localStorage.removeItem('use-kbd-demo-recents')
      // Clear canvas sessionStorage state
      for (const key of Object.keys(sessionStorage)) {
        if (key.startsWith('use-kbd-canvas')) sessionStorage.removeItem(key)
      }
    })
    await page.goto('/canvas')
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
  })

  test('mode-scoped keys are inactive when mode is off', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // 'h' is bound to Pan left in viewport mode, but mode is not active
    // So pressing 'h' should NOT create a viewport status element
    await page.keyboard.press('h')
    await page.waitForTimeout(200)

    await expect(page.locator('[data-testid="viewport-status"]')).not.toBeVisible()
  })

  test('activate via sequence, use keys, escape exits', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Activate Pan & Zoom mode via g v
    await page.keyboard.press('g')
    await page.waitForTimeout(100)
    await page.keyboard.press('v')
    await page.waitForTimeout(200)

    // ModeIndicator should be visible
    const indicator = page.locator('.kbd-mode-indicator')
    await expect(indicator).toBeVisible()
    await expect(indicator.locator('.kbd-mode-indicator-label')).toHaveText('Pan & Zoom')

    // Press 'l' to pan right (x += 50)
    await page.keyboard.press('l')
    await page.waitForTimeout(200)

    // Viewport status should show offset
    await expect(page.locator('[data-testid="viewport-status"]')).toContainText('x=50')

    // Press Escape to exit mode
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)

    // ModeIndicator should be gone
    await expect(indicator).not.toBeVisible()
  })

  test('activation toggles off', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    const indicator = page.locator('.kbd-mode-indicator')

    // Enter mode
    await page.keyboard.press('g')
    await page.waitForTimeout(100)
    await page.keyboard.press('v')
    await page.waitForTimeout(200)
    await expect(indicator).toBeVisible()

    // Toggle off with same sequence
    await page.keyboard.press('g')
    await page.waitForTimeout(100)
    await page.keyboard.press('v')
    await page.waitForTimeout(200)
    await expect(indicator).not.toBeVisible()
  })

  test('global passthrough: tool shortcut works in mode', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Default tool is pen
    await expect(page.locator('.tool-btn.active')).toHaveText('\u270f')

    // Enter viewport mode
    await page.keyboard.press('g')
    await page.waitForTimeout(100)
    await page.keyboard.press('v')
    await page.waitForTimeout(200)
    await expect(page.locator('.kbd-mode-indicator')).toBeVisible()

    // Press 'p' (pen tool) - not bound in viewport mode, so should pass through to global
    await page.keyboard.press('p')
    await page.waitForTimeout(200)

    // Tool should still be pen (it was already pen, so verify it didn't break)
    await expect(page.locator('.tool-btn.active')).toHaveText('\u270f')

    // Switch to line tool via 'r' (rectangle) which isn't bound in viewport mode
    await page.keyboard.press('r')
    await page.waitForTimeout(200)
    await expect(page.locator('.tool-btn.active')).toHaveText('\u25a2')
  })

  test('mode shadows global: e triggers export-view in mode, eraser outside', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Outside mode: 'e' should switch to eraser
    await page.keyboard.press('e')
    await page.waitForTimeout(200)
    await expect(page.locator('.tool-btn.active')).toHaveText('\u232b')

    // Switch back to pen
    await page.keyboard.press('p')
    await page.waitForTimeout(200)
    await expect(page.locator('.tool-btn.active')).toHaveText('\u270f')

    // Enter viewport mode
    await page.keyboard.press('g')
    await page.waitForTimeout(100)
    await page.keyboard.press('v')
    await page.waitForTimeout(200)

    // In mode: 'e' should trigger export-view (not eraser)
    // The eraser tool should NOT become active
    await page.keyboard.press('e')
    await page.waitForTimeout(200)
    await expect(page.locator('.tool-btn.active')).toHaveText('\u270f')

    // Exit mode
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)

    // Outside mode again: 'e' should switch to eraser
    await page.keyboard.press('e')
    await page.waitForTimeout(200)
    await expect(page.locator('.tool-btn.active')).toHaveText('\u232b')
  })

  test('omnibar shows mode badge and auto-activates mode', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Open omnibar
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })

    // Search for "pan left"
    await page.keyboard.type('pan left')
    await page.waitForTimeout(300)

    // Should show Pan left result with mode badge
    await expect(page.locator('.kbd-omnibar-result-label', { hasText: 'Pan left' })).toBeVisible()
    await expect(page.locator('.kbd-mode-badge', { hasText: 'Pan & Zoom' })).toBeVisible()

    // Execute it
    await page.keyboard.press('Enter')
    await page.waitForTimeout(300)

    // Mode should auto-activate and action should fire
    await expect(page.locator('.kbd-mode-indicator')).toBeVisible()
    await expect(page.locator('[data-testid="viewport-status"]')).toContainText('x=-50')
  })

  test('ShortcutsModal shows mode group with colored border', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Open shortcuts modal
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Should have a modes section with Pan & Zoom mode entry
    const modesSection = page.locator('.kbd-modes-section')
    await expect(modesSection).toBeVisible()
    const modeEntry = modesSection.locator('.kbd-modes-entry', { hasText: 'Pan & Zoom' })
    await expect(modeEntry).toBeVisible()

    // Should show activation binding in header
    await expect(modeEntry.locator('.kbd-modes-binding')).toBeVisible()

    // Should contain arrow group row for Pan and individual action for Zoom
    await expect(modeEntry.locator('.kbd-arrow-group-row', { hasText: 'Pan' })).toBeVisible()
    await expect(modeEntry.locator('.kbd-action', { hasText: 'Zoom in' })).toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('ModeIndicator lifecycle: enter, exit, re-enter, dismiss', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    const indicator = page.locator('.kbd-mode-indicator')

    // Initially hidden
    await expect(indicator).not.toBeVisible()

    // Enter mode
    await page.keyboard.press('g')
    await page.waitForTimeout(100)
    await page.keyboard.press('v')
    await page.waitForTimeout(200)

    // Visible with correct label and color
    await expect(indicator).toBeVisible()
    await expect(indicator.locator('.kbd-mode-indicator-label')).toHaveText('Pan & Zoom')

    // Exit via Escape
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)
    await expect(indicator).not.toBeVisible()

    // Re-enter
    await page.keyboard.press('g')
    await page.waitForTimeout(100)
    await page.keyboard.press('v')
    await page.waitForTimeout(200)
    await expect(indicator).toBeVisible()

    // Dismiss via button click
    await indicator.locator('.kbd-mode-indicator-dismiss').click()
    await page.waitForTimeout(200)
    await expect(indicator).not.toBeVisible()
  })
})

test.describe('Arrow Groups', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
      localStorage.removeItem('use-kbd-demo-recents')
      for (const key of Object.keys(sessionStorage)) {
        if (key.startsWith('use-kbd-canvas')) sessionStorage.removeItem(key)
      }
    })
    await page.goto('/canvas')
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
  })

  test('compact display: arrow group shows single row with arrow icons', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Open shortcuts modal
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Should show a compact arrow group row for Pan
    const arrowGroupRow = page.locator('.kbd-arrow-group-row', { hasText: 'Pan' })
    await expect(arrowGroupRow).toBeVisible()

    // Should have 4 arrow key icons inside the binding area
    const arrows = arrowGroupRow.locator('.kbd-arrow-group-arrows .kbd-key-icon')
    await expect(arrows).toHaveCount(4)

    // Non-arrow-group actions should still render as individual rows
    await expect(page.locator('.kbd-action', { hasText: 'Zoom in' })).toBeVisible()
    await expect(page.locator('.kbd-action', { hasText: 'Zoom out' })).toBeVisible()
    await expect(page.locator('.kbd-action', { hasText: 'Reset view' })).toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('arrow keys still work in mode', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Activate Pan & Zoom mode
    await page.keyboard.press('g')
    await page.waitForTimeout(100)
    await page.keyboard.press('v')
    await page.waitForTimeout(200)
    await expect(page.locator('.kbd-mode-indicator')).toBeVisible()

    // Press ArrowRight → x should change by +50
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="viewport-status"]')).toContainText('x=50')

    // Press ArrowUp → y should change by -50
    await page.keyboard.press('ArrowUp')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="viewport-status"]')).toContainText('y=-50')

    await page.keyboard.press('Escape')
  })

  test('vim keys work via extraBindings', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Activate Pan & Zoom mode
    await page.keyboard.press('g')
    await page.waitForTimeout(100)
    await page.keyboard.press('v')
    await page.waitForTimeout(200)

    // Press 'l' (vim right) → x should change by +50
    await page.keyboard.press('l')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="viewport-status"]')).toContainText('x=50')

    // Press 'k' (vim up) → y should change by -50
    await page.keyboard.press('k')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="viewport-status"]')).toContainText('y=-50')

    await page.keyboard.press('Escape')
  })

  test('grouped editing: hold Shift + Enter to update all 4 bindings', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Open shortcuts modal
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Click the arrow group binding to start editing
    const arrowGroupRow = page.locator('.kbd-arrow-group-row', { hasText: 'Pan' })
    await arrowGroupRow.locator('.kbd-arrow-group-binding').click()

    // Should enter editing state
    await expect(arrowGroupRow.locator('.kbd-kbd.editing')).toBeVisible()

    // Hold Shift + press Enter to confirm
    await page.keyboard.down('Shift')
    await page.keyboard.press('Enter')
    await page.keyboard.up('Shift')
    await page.waitForTimeout(300)

    // Should exit editing state
    await expect(arrowGroupRow.locator('.kbd-kbd.editing')).not.toBeVisible()

    // Now the binding should show Shift modifier
    // The modifier icons should be visible in the arrow group binding
    const binding = arrowGroupRow.locator('.kbd-arrow-group-binding')
    await expect(binding.locator('.kbd-modifier-icon')).toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('grouped editing: press arrow key to confirm modifiers', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Open shortcuts modal
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Click the arrow group binding to start editing
    const arrowGroupRow = page.locator('.kbd-arrow-group-row', { hasText: 'Pan' })
    await arrowGroupRow.locator('.kbd-arrow-group-binding').click()

    // Hold Alt + press ArrowLeft to confirm
    await page.keyboard.down('Alt')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.up('Alt')
    await page.waitForTimeout(300)

    // Should exit editing state and show Alt modifier
    await expect(arrowGroupRow.locator('.kbd-kbd.editing')).not.toBeVisible()
    const binding = arrowGroupRow.locator('.kbd-arrow-group-binding')
    await expect(binding.locator('.kbd-modifier-icon')).toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('Enter alone sets bare arrows (no modifiers)', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Open shortcuts modal
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Click the arrow group binding to start editing
    const arrowGroupRow = page.locator('.kbd-arrow-group-row', { hasText: 'Pan' })
    await arrowGroupRow.locator('.kbd-arrow-group-binding').click()
    await expect(arrowGroupRow.locator('.kbd-kbd.editing')).toBeVisible()

    // Press Enter alone (no modifiers) → bare arrows
    await page.keyboard.press('Enter')
    await page.waitForTimeout(300)

    // Should exit editing with no modifier icons visible
    await expect(arrowGroupRow.locator('.kbd-kbd.editing')).not.toBeVisible()
    // No modifier icons in the binding (bare arrows)
    await expect(arrowGroupRow.locator('.kbd-arrow-group-binding .kbd-modifier-icon')).toHaveCount(0)

    await page.keyboard.press('Escape')
  })

  test('bare arrow key confirms without triggering underlying action', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Activate viewport mode so arrow keys are bound
    await page.keyboard.press('g')
    await page.waitForTimeout(100)
    await page.keyboard.press('v')
    await page.waitForTimeout(200)
    await expect(page.locator('.kbd-mode-indicator')).toBeVisible()

    // Open shortcuts modal
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // First, change to Shift+arrows so we can test switching back to bare
    const arrowGroupRow = page.locator('.kbd-arrow-group-row', { hasText: 'Pan' })
    await arrowGroupRow.locator('.kbd-arrow-group-binding').click()
    await expect(arrowGroupRow.locator('.kbd-kbd.editing')).toBeVisible()

    // Hold Shift + press Enter to set Shift+arrows
    await page.keyboard.down('Shift')
    await page.keyboard.press('Enter')
    await page.keyboard.up('Shift')
    await page.waitForTimeout(300)
    await expect(arrowGroupRow.locator('.kbd-kbd.editing')).not.toBeVisible()

    // Now click to edit again
    await arrowGroupRow.locator('.kbd-arrow-group-binding').click()
    await expect(arrowGroupRow.locator('.kbd-kbd.editing')).toBeVisible()

    // Press bare ArrowUp to confirm — should set bare arrows, NOT trigger pan
    await page.keyboard.press('ArrowUp')
    await page.waitForTimeout(300)

    // Should exit editing
    await expect(arrowGroupRow.locator('.kbd-kbd.editing')).not.toBeVisible()
    // Should have no modifier icons (bare arrows)
    await expect(arrowGroupRow.locator('.kbd-arrow-group-binding .kbd-modifier-icon')).toHaveCount(0)

    // Close modal and verify the arrow didn't trigger the pan action
    await page.keyboard.press('Escape') // close modal
    await page.waitForTimeout(200)

    // Viewport status should NOT exist (arrow was consumed by editing, not by pan)
    await expect(page.locator('[data-testid="viewport-status"]')).not.toBeVisible()
  })

  test('grouped editing: Ctrl + arrow key sets ctrl modifier', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Open shortcuts modal
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Click the arrow group binding to start editing
    const arrowGroupRow = page.locator('.kbd-arrow-group-row', { hasText: 'Pan' })
    await arrowGroupRow.locator('.kbd-arrow-group-binding').click()
    await expect(arrowGroupRow.locator('.kbd-kbd.editing')).toBeVisible()

    // Hold Ctrl + press ArrowRight to confirm
    await page.keyboard.down('Control')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.up('Control')
    await page.waitForTimeout(300)

    // Should exit editing state and show Ctrl modifier
    await expect(arrowGroupRow.locator('.kbd-kbd.editing')).not.toBeVisible()
    const binding = arrowGroupRow.locator('.kbd-arrow-group-binding')
    await expect(binding.locator('.kbd-modifier-icon')).toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('omnibar search finds individual directions', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Open omnibar
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })

    // Search for "pan left" — should find the individual action
    await page.keyboard.type('pan left')
    await page.waitForTimeout(300)

    await expect(page.locator('.kbd-omnibar-result-label', { hasText: 'Pan left' })).toBeVisible()

    await page.keyboard.press('Escape')
  })
})

test.describe('3D Viewer Demo', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
      // Clear sessionStorage for 3D viewer state
      Object.keys(sessionStorage).forEach(k => {
        if (k.startsWith('use-kbd-3d')) sessionStorage.removeItem(k)
      })
    })
    await page.goto('/3d')
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
  })

  test('global: bare arrows orbit', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Default azimuth is 45°
    await expect(page.locator('[data-testid="camera-azimuth"]')).toContainText('45')

    // Press ArrowRight → azimuth should increase by 10
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-azimuth"]')).toContainText('55')

    // Press ArrowUp → elevation should increase by 10
    await expect(page.locator('[data-testid="camera-elevation"]')).toContainText('30')
    await page.keyboard.press('ArrowUp')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-elevation"]')).toContainText('40')
  })

  test('global: Shift+arrows pan', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Default target is (0.0, 0.0, 0.0)
    await expect(page.locator('[data-testid="camera-target"]')).toContainText('0.0, 0.0, 0.0')

    // Shift+ArrowRight → camera-relative pan right (at 45° azimuth, moves x+ and z-)
    await page.keyboard.press('Shift+ArrowRight')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-target"]')).toContainText('0.2, 0.0, -0.2')

    // Shift+ArrowUp → target.y should increase
    await page.keyboard.press('Shift+ArrowUp')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-target"]')).toContainText('0.2, 0.3, -0.2')
  })

  test('global: Ctrl+Left/Right roll, Ctrl+Up/Down orbit', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Default roll is 0°
    await expect(page.locator('[data-testid="camera-roll"]')).toContainText('roll=0')

    // Ctrl+ArrowLeft → roll should decrease by 15
    await page.keyboard.press('Control+ArrowLeft')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-roll"]')).toContainText('roll=-15')

    // Ctrl+ArrowRight → roll should increase by 15
    await page.keyboard.press('Control+ArrowRight')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-roll"]')).toContainText('roll=0')

    // Ctrl+ArrowUp → elevation should increase by 10 (same as bare up)
    await expect(page.locator('[data-testid="camera-elevation"]')).toContainText('30')
    await page.keyboard.press('Control+ArrowUp')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-elevation"]')).toContainText('40')

    // Ctrl+ArrowDown → elevation should decrease by 10
    await page.keyboard.press('Control+ArrowDown')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-elevation"]')).toContainText('30')
  })

  test('orbit mode: arrow keys + vim keys rotate camera', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Activate orbit mode via o
    await page.keyboard.press('o')
    await page.waitForTimeout(200)

    // ModeIndicator should show Orbit
    await expect(page.locator('.kbd-mode-indicator')).toBeVisible()
    await expect(page.locator('.kbd-mode-indicator')).toContainText('Orbit')

    // Default azimuth is 45°
    await expect(page.locator('[data-testid="camera-azimuth"]')).toContainText('45')

    // Arrow keys orbit
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-azimuth"]')).toContainText('55')

    // Vim keys also orbit
    await page.keyboard.press('l')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-azimuth"]')).toContainText('65')

    // Vim up
    await expect(page.locator('[data-testid="camera-elevation"]')).toContainText('30')
    await page.keyboard.press('k')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-elevation"]')).toContainText('40')

    await page.keyboard.press('Escape')
  })

  test('orbit mode: Shift+arrows = fast orbit (2× step)', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Activate orbit mode
    await page.keyboard.press('o')
    await page.waitForTimeout(200)

    // Default azimuth is 45°
    await expect(page.locator('[data-testid="camera-azimuth"]')).toContainText('45')

    // Shift+ArrowRight → azimuth should increase by 20 (2× step)
    await page.keyboard.press('Shift+ArrowRight')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-azimuth"]')).toContainText('65')

    await page.keyboard.press('Escape')
  })

  test('pan mode: arrow keys + vim keys pan camera target', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Activate pan mode via p
    await page.keyboard.press('p')
    await page.waitForTimeout(200)

    // ModeIndicator should show Pan
    await expect(page.locator('.kbd-mode-indicator')).toBeVisible()
    await expect(page.locator('.kbd-mode-indicator')).toContainText('Pan')

    // Default target is (0.0, 0.0, 0.0)
    await expect(page.locator('[data-testid="camera-target"]')).toContainText('0.0, 0.0, 0.0')

    // Arrow keys pan (camera-relative: at 45° azimuth, right moves x+/z-)
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-target"]')).toContainText('0.2, 0.0, -0.2')

    // Vim keys also pan
    await page.keyboard.press('l')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-target"]')).toContainText('0.4, 0.0, -0.4')

    await page.keyboard.press('Escape')
  })

  test('pan mode: Shift+arrows = fast pan (2× step)', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Activate pan mode
    await page.keyboard.press('p')
    await page.waitForTimeout(200)

    // Default target is (0.0, 0.0, 0.0)
    await expect(page.locator('[data-testid="camera-target"]')).toContainText('0.0, 0.0, 0.0')

    // Shift+ArrowRight → fast camera-relative pan right (2× step, at 45° azimuth)
    await page.keyboard.press('Shift+ArrowRight')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-target"]')).toContainText('0.4, 0.0, -0.4')

    await page.keyboard.press('Escape')
  })

  test('mode switching: orbit → pan → escape', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Activate orbit mode
    await page.keyboard.press('o')
    await page.waitForTimeout(200)
    await expect(page.locator('.kbd-mode-indicator')).toContainText('Orbit')

    // Switch to pan mode
    await page.keyboard.press('p')
    await page.waitForTimeout(200)
    await expect(page.locator('.kbd-mode-indicator')).toContainText('Pan')

    // Escape exits mode
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)
    await expect(page.locator('.kbd-mode-indicator')).not.toBeVisible()

    // Arrow keys still orbit outside mode (global arrow group)
    await expect(page.locator('[data-testid="camera-azimuth"]')).toContainText('45')
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-azimuth"]')).toContainText('55')
  })

  test('zoom works globally (not mode-scoped)', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Default distance is 5.0
    await expect(page.locator('[data-testid="camera-distance"]')).toContainText('5.0')

    // Press = to zoom in (no mode needed)
    await page.keyboard.press('=')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-distance"]')).toContainText('4.0')

    // Press - to zoom out
    await page.keyboard.press('-')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-distance"]')).toContainText('5.0')

    // Press 0 to reset
    await page.keyboard.press('=')
    await page.waitForTimeout(100)
    await page.keyboard.press('=')
    await page.waitForTimeout(100)
    await page.keyboard.press('0')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="camera-distance"]')).toContainText('5.0')
  })

  test('wireframe toggle', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await expect(page.locator('[data-testid="wireframe"]')).toContainText('off')

    await page.keyboard.press('f')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="wireframe"]')).toContainText('on')

    await page.keyboard.press('f')
    await page.waitForTimeout(200)
    await expect(page.locator('[data-testid="wireframe"]')).toContainText('off')
  })

  test('action pair: zoom shows as single combined row', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Zoom in / out should be a single pair row (not two individual rows)
    const pairRow = page.locator('.kbd-action-pair-row', { hasText: 'Zoom in / out' })
    await expect(pairRow).toBeVisible()

    // Should have a "/" separator between binding groups
    await expect(pairRow.locator('.kbd-action-pair-sep')).toBeVisible()

    // Should NOT have individual "Zoom in" / "Zoom out" rows
    const viewGroup = page.locator('.kbd-group', { hasText: '3D: VIEW' })
    await expect(viewGroup.locator('.kbd-action', { hasText: /^Zoom in$/ })).not.toBeVisible()
    await expect(viewGroup.locator('.kbd-action', { hasText: /^Zoom out$/ })).not.toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('shortcuts modal shows mode groups with arrow groups', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Modes section should have entries for Orbit and Pan
    const modesSection = page.locator('.kbd-modes-section')
    await expect(modesSection).toBeVisible()
    const modeEntries = modesSection.locator('.kbd-modes-entry')
    await expect(modeEntries).toHaveCount(2)

    // Orbit entry should have 2 arrow group rows (orbit + fast orbit)
    const orbitEntry = modesSection.locator('.kbd-modes-entry', { hasText: 'Orbit' })
    await expect(orbitEntry).toBeVisible()
    await expect(orbitEntry.locator('.kbd-modes-binding')).toBeVisible()
    await expect(orbitEntry.locator('.kbd-arrow-group-row')).toHaveCount(2)

    // Pan entry should have 2 arrow group rows (pan + fast pan)
    const panEntry = modesSection.locator('.kbd-modes-entry', { hasText: /^Pan/ })
    await expect(panEntry).toBeVisible()
    await expect(panEntry.locator('.kbd-modes-binding')).toBeVisible()
    await expect(panEntry.locator('.kbd-arrow-group-row')).toHaveCount(2)

    // No false cross-mode conflicts: arrow bindings should not have .conflict class
    const conflictKbds = modesSection.locator('.kbd-arrow-group-binding.conflict')
    await expect(conflictKbds).toHaveCount(0)

    await page.keyboard.press('Escape')
  })

  test('modes section shows in shortcuts modal with bindings', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Modes section should be visible
    const modesSection = page.locator('.kbd-modes-section')
    await expect(modesSection).toBeVisible()

    // Should show "Modes" title
    await expect(modesSection.locator('.kbd-modes-title')).toContainText('Modes')

    // Should show Orbit and Pan mode entries
    await expect(modesSection.locator('.kbd-modes-entry')).toHaveCount(2)
    await expect(modesSection.locator('.kbd-modes-label', { hasText: 'Orbit' })).toBeVisible()
    await expect(modesSection.locator('.kbd-modes-label', { hasText: 'Pan' })).toBeVisible()

    // Mode action rows should contain editable shortcut elements
    const actionRows = modesSection.locator('.kbd-modes-action-row')
    const rowCount = await actionRows.count()
    expect(rowCount).toBeGreaterThan(0)

    // Should have kbd elements (from renderShortcutEntry)
    const kbdCount = await modesSection.locator('.kbd-modes-action-row .kbd-kbd').count()
    expect(kbdCount).toBeGreaterThan(0)

    await page.keyboard.press('Escape')
  })

  test('can remove action from mode via modes section', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    const modesSection = page.locator('.kbd-modes-section')
    const orbitEntry = modesSection.locator('.kbd-modes-entry', { hasText: 'Orbit' })
    await expect(orbitEntry).toBeVisible()

    // Get initial action count in Orbit mode
    const initialCount = await orbitEntry.locator('.kbd-modes-action-row').count()
    expect(initialCount).toBeGreaterThan(0)

    // Hover to reveal remove button, then click it
    const firstAction = orbitEntry.locator('.kbd-modes-action-row').first()
    await firstAction.hover()
    await firstAction.locator('.kbd-modes-remove').click()
    await page.waitForTimeout(300)

    // Action count should have decreased
    const newCount = await orbitEntry.locator('.kbd-modes-action-row').count()
    expect(newCount).toBeLessThan(initialCount)

    await page.keyboard.press('Escape')
  })

  test('can add global action to mode via modes section', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    const modesSection = page.locator('.kbd-modes-section')
    const orbitEntry = modesSection.locator('.kbd-modes-entry', { hasText: 'Orbit' })

    // Get initial action count
    const initialCount = await orbitEntry.locator('.kbd-modes-action-row').count()

    // Click "+ Add action..."
    await orbitEntry.locator('.kbd-modes-add-btn').click()
    await page.waitForTimeout(200)

    // Search panel should appear
    await expect(orbitEntry.locator('.kbd-modes-search')).toBeVisible()

    // Type to search for a global action
    await orbitEntry.locator('.kbd-modes-search').fill('zoom')
    await page.waitForTimeout(200)

    // Should see search results
    const results = orbitEntry.locator('.kbd-modes-search-item')
    const count = await results.count()
    expect(count).toBeGreaterThan(0)

    // Click the first result to add it
    await results.first().click()
    await page.waitForTimeout(300)

    // Action count should have increased
    const newCount = await orbitEntry.locator('.kbd-modes-action-row').count()
    expect(newCount).toBeGreaterThan(initialCount)

    await page.keyboard.press('Escape')
  })

  test('mode customizations persist across page reloads', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Open modal and add an action to Orbit mode
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    const modesSection = page.locator('.kbd-modes-section')
    const orbitEntry = modesSection.locator('.kbd-modes-entry', { hasText: 'Orbit' })
    const initialCount = await orbitEntry.locator('.kbd-modes-action-row').count()

    // Add zoom-in to orbit mode
    await orbitEntry.locator('.kbd-modes-add-btn').click()
    await page.waitForTimeout(200)
    await orbitEntry.locator('.kbd-modes-search').fill('zoom in')
    await page.waitForTimeout(200)
    await orbitEntry.locator('.kbd-modes-search-item').first().click()
    await page.waitForTimeout(300)

    const afterAddCount = await orbitEntry.locator('.kbd-modes-action-row').count()
    expect(afterAddCount).toBeGreaterThan(initialCount)

    // Reload page
    await page.keyboard.press('Escape')
    await page.reload()
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()

    // Re-open modal and verify customization persisted
    await page.locator('body').click({ position: { x: 10, y: 10 } })
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    const reloadedOrbitEntry = page.locator('.kbd-modes-section .kbd-modes-entry', { hasText: 'Orbit' })
    const reloadedCount = await reloadedOrbitEntry.locator('.kbd-modes-action-row').count()
    expect(reloadedCount).toBe(afterAddCount)

    await page.keyboard.press('Escape')
  })

  test('reset clears mode customizations', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // First, make a customization
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    const modesSection = page.locator('.kbd-modes-section')
    const orbitEntry = modesSection.locator('.kbd-modes-entry', { hasText: 'Orbit' })
    const initialCount = await orbitEntry.locator('.kbd-modes-action-row').count()

    // Add an action
    await orbitEntry.locator('.kbd-modes-add-btn').click()
    await page.waitForTimeout(200)
    await orbitEntry.locator('.kbd-modes-search').fill('zoom in')
    await page.waitForTimeout(200)
    await orbitEntry.locator('.kbd-modes-search-item').first().click()
    await page.waitForTimeout(300)

    // Click Reset button in footer
    const resetBtn = page.locator('.kbd-footer-btn', { hasText: 'Reset' })
    await expect(resetBtn).toBeEnabled()
    await resetBtn.click()
    await page.waitForTimeout(300)

    // Mode should be back to original count
    const resetCount = await orbitEntry.locator('.kbd-modes-action-row').count()
    expect(resetCount).toBe(initialCount)

    await page.keyboard.press('Escape')
  })

  test('action triplet: slice shows as single combined row', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // Slice along X / Y / Z should be a single triplet row
    const tripletRow = page.locator('.kbd-action-triplet-row', { hasText: 'Slice along X / Y / Z' })
    await expect(tripletRow).toBeVisible()

    // Should have two "/" separators between binding groups
    const seps = tripletRow.locator('.kbd-action-pair-sep')
    await expect(seps).toHaveCount(2)

    // Should NOT have individual "Slice along X / Y / Z a/b/c" rows
    const viewGroup = page.locator('.kbd-group', { hasText: '3D: VIEW' })
    await expect(viewGroup.locator('.kbd-action', { hasText: /^Slice along X \/ Y \/ Z a$/ })).not.toBeVisible()
    await expect(viewGroup.locator('.kbd-action', { hasText: /^Slice along X \/ Y \/ Z b$/ })).not.toBeVisible()
    await expect(viewGroup.locator('.kbd-action', { hasText: /^Slice along X \/ Y \/ Z c$/ })).not.toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('action triplet: slice keys toggle clipping', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    const sliceStatus = page.locator('[data-testid="slice-axis"]')
    await expect(sliceStatus).toHaveText('Slice: off')

    // Press X to slice along X
    await page.keyboard.press('x')
    await expect(sliceStatus).toHaveText('Slice: x')

    // Press X again to toggle off
    await page.keyboard.press('x')
    await expect(sliceStatus).toHaveText('Slice: off')

    // Press Y to slice along Y
    await page.keyboard.press('y')
    await expect(sliceStatus).toHaveText('Slice: y')

    // Press Z to switch to Z
    await page.keyboard.press('z')
    await expect(sliceStatus).toHaveText('Slice: z')

    // Press Z again to toggle off
    await page.keyboard.press('z')
    await expect(sliceStatus).toHaveText('Slice: off')
  })
})

test.describe('Builtin Group and Sort Order', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
    })
    await page.goto('/')
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
  })

  test('builtin actions appear under "Meta" group (not "Global")', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    // "Meta" group should exist
    const metaGroup = page.locator('.kbd-group', { hasText: 'META' })
    await expect(metaGroup).toBeVisible()

    // Builtin actions should be in the Meta group, not the Global group
    await expect(metaGroup.locator('.kbd-action', { hasText: 'Show shortcuts' })).toBeVisible()
    await expect(metaGroup.locator('.kbd-action', { hasText: 'Command palette' })).toBeVisible()
    await expect(metaGroup.locator('.kbd-action', { hasText: 'Key lookup' })).toBeVisible()

    await page.keyboard.press('Escape')
  })

  test('builtin actions display in order: Show shortcuts, Command palette, Key lookup, URL parameters', async ({ page }) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    const metaGroup = page.locator('.kbd-group', { hasText: 'META' })
    const labels = metaGroup.locator('.kbd-action-label')
    const texts = await labels.allTextContents()

    // "URL parameters": the site loads use-prms, whose reflection handle registers it
    expect(texts).toEqual(['Show shortcuts', 'Command palette', 'Key lookup', 'URL parameters'])

    await page.keyboard.press('Escape')
  })
})

test.describe('Omnibar Infinite Scroll', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
    })
    // 50 dummy actions via the many-actions test route
    await page.goto('/many-actions?n=50')
    await page.waitForSelector('#demo', { timeout: 5000 })
  })

  test('omnibar renders first page and loads more on scroll', async ({ page }) => {
    // Open omnibar
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })
    await page.waitForTimeout(300)

    const results = page.locator('.kbd-omnibar-result')
    const pagination = page.locator('.kbd-omnibar-pagination-info')

    // Should render ~25 results initially (first page), not all 50+
    // (50 dummy + 3 builtins = 53 total)
    const initialCount = await results.count()
    expect(initialCount).toBeGreaterThanOrEqual(20)
    expect(initialCount).toBeLessThanOrEqual(30)

    // Should show pagination indicator
    await expect(pagination).toBeVisible()
    const text = await pagination.textContent()
    expect(text).toMatch(/\d+ of \d+/)

    // Scroll the results container to the bottom to trigger loading more
    await page.locator('.kbd-omnibar-results').evaluate(el => {
      el.scrollTop = el.scrollHeight
    })
    await page.waitForTimeout(500)

    // Should have loaded more results
    const afterScrollCount = await results.count()
    expect(afterScrollCount).toBeGreaterThan(initialCount)
  })

  test('arrow key navigation auto-expands rendered results', async ({ page }) => {
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })
    await page.waitForTimeout(300)

    const results = page.locator('.kbd-omnibar-result')
    const initialCount = await results.count()

    // Arrow down past the initial page boundary
    for (let i = 0; i < initialCount + 5; i++) {
      await page.keyboard.press('ArrowDown')
    }
    await page.waitForTimeout(200)

    // More results should now be rendered
    const afterNavCount = await results.count()
    expect(afterNavCount).toBeGreaterThan(initialCount)
  })

  test('query change resets rendered count', async ({ page }) => {
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar', { timeout: 5000 })
    await page.waitForTimeout(300)

    // Scroll to load more
    await page.locator('.kbd-omnibar-results').evaluate(el => {
      el.scrollTop = el.scrollHeight
    })
    await page.waitForTimeout(500)

    const expandedCount = await page.locator('.kbd-omnibar-result').count()

    // Type a query to filter
    await page.keyboard.type('Action 1')
    await page.waitForTimeout(200)

    // Results should be filtered (fewer than expanded count)
    const filteredCount = await page.locator('.kbd-omnibar-result').count()
    expect(filteredCount).toBeLessThan(expandedCount)
  })
})

test.describe('Omnibar live enabled state', () => {
  // `enabled` flips are tracked out-of-band (`setActionEnabled`, no registry
  // version bump), so the omnibar must read live state, not the registration-
  // time `actionRegistry[id].enabled` snapshot.
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo-recents')
    })
    await page.goto('/many-actions?enabledProbe&n=5')
    await page.waitForSelector('#demo', { timeout: 5000 })
  })

  const openOmnibar = async (page: import('@playwright/test').Page) => {
    await page.locator('body').click({ position: { x: 5, y: 5 } })
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar-input', { timeout: 5000 })
  }
  const probeRow = (page: import('@playwright/test').Page) =>
    page.locator('.kbd-omnibar-result-label').filter({ hasText: /^Flippable probe$/ })
  const labels = (page: import('@playwright/test').Page) => page.locator('.kbd-omnibar-result-label')

  test('omnibar reflects enabled flips made after registration', async ({ page }) => {
    const flip = page.getByTestId('enabled-flip')

    // Registered disabled: absent.
    await openOmnibar(page)
    await page.locator('.kbd-omnibar-input').fill('Flippable')
    await expect(labels(page)).toHaveText([])
    await page.keyboard.press('Escape')

    // Flip on (re-render only): present on open (empty query) and when searched.
    await flip.click()
    await expect(flip).toHaveText('Flippable probe: enabled')
    await openOmnibar(page)
    await expect(probeRow(page)).toHaveCount(1)
    await page.locator('.kbd-omnibar-input').fill('Flippable')
    await expect(labels(page)).toHaveText(['Flippable probe'])
    // Execute it, so it's also in recents for the next step.
    await page.keyboard.press('Enter')
    await expect(page.locator('.kbd-omnibar-input')).toHaveCount(0)

    // Flip off: gone from the empty-query list (incl. recents) and from search.
    await flip.click()
    await expect(flip).toHaveText('Flippable probe: disabled')
    await openOmnibar(page)
    await expect(probeRow(page)).toHaveCount(0)
    await page.locator('.kbd-omnibar-input').fill('Flippable')
    await expect(labels(page)).toHaveText([])
  })

  test('reopening with an unchanged (empty) query re-reads enabled state', async ({ page }) => {
    // No typing between opens, so `query` never changes — only reopening can
    // trigger the recompute (the `refreshKey` path).
    await openOmnibar(page)
    await expect(probeRow(page)).toHaveCount(0)
    await page.keyboard.press('Escape')
    await page.getByTestId('enabled-flip').click()
    await openOmnibar(page)
    await expect(probeRow(page)).toHaveCount(1)
  })
})

test.describe('Action pair / triplet entry labels', () => {
  // Members of a pair/triplet carry their own labels ("Previous year"), while the
  // group label ("Previous / Next year") labels the collapsed ShortcutsModal row.
  test.beforeEach(async ({ page }) => {
    await page.goto('/many-actions?pairProbe&n=5')
    await page.waitForSelector('#demo', { timeout: 5000 })
  })

  const searchLabels = async (page: import('@playwright/test').Page, query: string) => {
    await page.locator('body').click({ position: { x: 5, y: 5 } })
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar-input', { timeout: 5000 })
    await page.locator('.kbd-omnibar-input').fill(query)
    // Ranking order is a scoring detail; compare the sorted set of labels.
    return () => page.locator('.kbd-omnibar-result-label').allTextContents().then(ls => ls.sort())
  }

  test('ShortcutsModal collapses each group into one row with the group label', async ({ page }) => {
    await page.locator('body').click({ position: { x: 5, y: 5 } })
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })
    const modal = page.locator('.kbd-modal')
    await expect(modal.locator('[data-action-pair="probe:year"] .kbd-action-label')).toHaveText('Previous / Next year')
    await expect(modal.locator('[data-action-triplet="probe:quality"] .kbd-action-label')).toHaveText('Low / Mid / High quality')
    // Manual `useAction` registrations passing `actionPair.label`
    await expect(modal.locator('[data-action-pair="probe:size"] .kbd-action-label')).toHaveText('Shrink / Grow')
  })

  test('omnibar lists members by their own labels', async ({ page }) => {
    const labels = await searchLabels(page, 'year')
    await expect.poll(labels).toEqual(['Next year', 'Previous year'])
  })

  test('omnibar lists triplet members by their own labels', async ({ page }) => {
    const labels = await searchLabels(page, 'quality')
    await expect.poll(labels).toEqual(['High quality', 'Low quality', 'Mid quality'])
  })

  test('searching the group label finds every member', async ({ page }) => {
    // "Previous / Next" appears in neither member label — only the group label.
    const labels = await searchLabels(page, 'Previous / Next')
    await expect.poll(labels).toEqual(['Next year', 'Previous year'])
  })

  test('manual `actionPair.label`: members keep their labels, group label is searchable', async ({ page }) => {
    const labels = await searchLabels(page, 'Shrink / Grow')
    await expect.poll(labels).toEqual(['Grow', 'Shrink'])
  })
})

test.describe('Endpoint `sort` option', () => {
  // Three sync endpoints return the same query-independent entries. "ROUTE 501"
  // matches "kennedy" only via a keyword (×2), "Kennedy St" via its label (×3).
  test.beforeEach(async ({ page }) => {
    await page.goto('/many-actions?sortProbe&n=5')
    await page.waitForSelector('#demo', { timeout: 5000 })
    await page.locator('body').click({ position: { x: 5, y: 5 } })
    await page.keyboard.press('Meta+k')
    await page.waitForSelector('.kbd-omnibar-input', { timeout: 5000 })
    await page.locator('.kbd-omnibar-input').fill('kennedy')
  })

  // Endpoint result rows in display order, as [category, label]
  const endpointRows = (page: import('@playwright/test').Page) => () =>
    page.locator('.kbd-omnibar-result:has(.kbd-omnibar-result-category)').evaluateAll(els =>
      els.map(el => [
        el.querySelector('.kbd-omnibar-result-category')!.textContent,
        el.querySelector('.kbd-omnibar-result-label')!.textContent,
      ]))
  const inGroup = (rows: (string | null)[][], group: string) =>
    rows.filter(([g]) => g === group).map(([, label]) => label)

  test("`sort: 'none'` keeps the endpoint's order, despite a better fuzzy score", async ({ page }) => {
    await expect.poll(async () => inGroup(await endpointRows(page)(), 'Ranked')).toEqual(['ROUTE 501', 'Kennedy St'])
  })

  test('default endpoints still re-rank by fuzzy score', async ({ page }) => {
    await expect.poll(async () => inGroup(await endpointRows(page)(), 'Scored')).toEqual(['Kennedy St', 'ROUTE 501'])
  })

  test('priority across endpoints is still respected', async ({ page }) => {
    await expect.poll(async () => (await endpointRows(page)()).map(([g]) => g)).toEqual(
      ['Top', 'Ranked', 'Ranked', 'Scored', 'Scored'],
    )
  })

  test('Enter executes the highlighted endpoint row', async ({ page }) => {
    // Rows render grouped by endpoint; selection must index that same order
    // (not a score-interleaved flat list across same-priority endpoints).
    await expect.poll(async () => (await endpointRows(page)()).length).toBe(5)
    const selected = page.locator('.kbd-omnibar-result.selected')
    for (let i = 0; i < 20; i++) {
      const cat = await selected.locator('.kbd-omnibar-result-category').textContent().catch(() => null)
      const label = await selected.locator('.kbd-omnibar-result-label').textContent()
      if (cat === 'Scored' && label === 'Kennedy St') break
      await page.keyboard.press('ArrowDown')
    }
    await expect(selected.locator('.kbd-omnibar-result-label')).toHaveText('Kennedy St')
    await expect(selected.locator('.kbd-omnibar-result-category')).toHaveText('Scored')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('picked')).toHaveText('Scored: Kennedy St')
  })
})

test.describe('User-created modes', () => {
  // On /3d: "Toggle wireframe" (`f`) is a global action whose effect shows in
  // `data-testid="wireframe"`. Dev-defined modes there: Orbit, Pan.
  const MODES_KEY = 'use-kbd-demo-modes'
  const PRESENTATION = {
    label: 'Presentation',
    color: '#ff9800',
    bindings: ['g p'],
    actions: ['view:wireframe'],
  }

  const setup = async (page: import('@playwright/test').Page, userModes?: Record<string, object>) => {
    await page.addInitScript(({ key, userModes }) => {
      // Only seed on the first load, so reload tests see what the app persisted
      if (sessionStorage.getItem('seeded')) return
      sessionStorage.setItem('seeded', '1')
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
      localStorage.removeItem(key)
      if (userModes) localStorage.setItem(key, JSON.stringify({ additions: {}, removals: {}, userModes }))
    }, { key: MODES_KEY, userModes })
    await page.goto('/3d')
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
  }
  const openModal = async (page: import('@playwright/test').Page) => {
    await page.locator('body').click({ position: { x: 10, y: 10 } })
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })
  }
  const storedUserModes = (page: import('@playwright/test').Page) =>
    page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}').userModes, MODES_KEY)
  const entry = (page: import('@playwright/test').Page, id: string) =>
    page.locator(`.kbd-modes-entry[data-mode-id="${id}"]`)
  const indicator = (page: import('@playwright/test').Page) => page.locator('.kbd-mode-indicator-label')
  const wireframe = (page: import('@playwright/test').Page) => page.getByTestId('wireframe')

  test('create a mode from the modes section, add an action, persist', async ({ page }) => {
    await setup(page)
    await openModal(page)
    await page.locator('.kbd-modes-new-btn').click()
    await page.locator('.kbd-modes-form-label').fill('Presentation')
    await page.locator('.kbd-modes-form-color').fill('#ff9800')
    await page.locator('.kbd-modes-form-save').click()

    const mode = entry(page, 'user:presentation')
    await expect(mode.locator('.kbd-modes-label')).toHaveText('Presentation')
    await expect(mode.locator('.kbd-modes-label')).toHaveCSS('color', 'rgb(255, 152, 0)')
    await expect(mode.locator('.kbd-modes-empty')).toHaveText('No actions')

    // Add a global action to it
    await mode.locator('.kbd-modes-add-btn').click()
    await mode.locator('.kbd-modes-search').fill('wireframe')
    await mode.locator('.kbd-modes-search-item', { hasText: 'Toggle wireframe' }).click()
    await expect(mode.locator('.kbd-modes-action-row .kbd-action-label')).toHaveText(['Toggle wireframe'])

    expect(await storedUserModes(page)).toEqual({
      'user:presentation': { label: 'Presentation', color: '#ff9800', actions: ['view:wireframe'] },
    })

    // Survives a reload
    await page.keyboard.press('Escape')
    await page.reload()
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
    await openModal(page)
    await expect(entry(page, 'user:presentation').locator('.kbd-modes-action-row .kbd-action-label')).toHaveText(['Toggle wireframe'])
  })

  test('activation binding enters the mode; its actions fire only inside it; Escape exits', async ({ page }) => {
    await setup(page, { 'user:presentation': PRESENTATION })
    await page.locator('body').click({ position: { x: 10, y: 10 } })

    // Outside the mode, `f` (now scoped to Presentation) does nothing
    await page.keyboard.press('f')
    await expect(wireframe(page)).toHaveText('Wireframe: off')

    await page.keyboard.press('g')
    await page.keyboard.press('p')
    await expect(indicator(page)).toHaveText('Presentation')
    await page.keyboard.press('f')
    await expect(wireframe(page)).toHaveText('Wireframe: on')

    await page.keyboard.press('Escape')
    await expect(indicator(page)).toHaveCount(0)
    await page.keyboard.press('f')
    await expect(wireframe(page)).toHaveText('Wireframe: on')
  })

  test('set an activation binding from the modes section', async ({ page }) => {
    await setup(page, { 'user:presentation': { ...PRESENTATION, bindings: [] } })
    await openModal(page)
    const mode = entry(page, 'user:presentation')
    await mode.locator('.kbd-modes-activation .kbd-add-btn').click()
    await expect(mode.locator('.kbd-modes-activation .kbd-kbd.editing')).toBeVisible()
    await page.keyboard.press('g')
    await page.keyboard.press('p')
    await page.keyboard.press('Enter')
    await expect(mode.locator('.kbd-modes-activation .kbd-kbd.editing')).toHaveCount(0)

    await page.keyboard.press('Escape')
    await page.locator('body').click({ position: { x: 10, y: 10 } })
    await page.keyboard.press('g')
    await page.keyboard.press('p')
    await expect(indicator(page)).toHaveText('Presentation')
  })

  test('only user modes can be deleted; deleting returns their actions to global', async ({ page }) => {
    await setup(page, { 'user:presentation': PRESENTATION })
    await openModal(page)
    // Dev-defined modes have no Edit/Delete
    await expect(entry(page, 'view:orbit').locator('.kbd-modes-delete')).toHaveCount(0)
    await expect(entry(page, 'view:orbit').locator('.kbd-modes-edit')).toHaveCount(0)

    await entry(page, 'user:presentation').locator('.kbd-modes-delete').click()
    await expect(entry(page, 'user:presentation')).toHaveCount(0)
    expect(await storedUserModes(page)).toEqual(undefined)  // storage key removed when empty

    // `f` is global again
    await page.keyboard.press('Escape')
    await page.locator('body').click({ position: { x: 10, y: 10 } })
    await page.keyboard.press('f')
    await expect(wireframe(page)).toHaveText('Wireframe: on')
  })

  test('edit renames a user mode', async ({ page }) => {
    await setup(page, { 'user:presentation': PRESENTATION })
    await openModal(page)
    const mode = entry(page, 'user:presentation')
    await mode.locator('.kbd-modes-edit').click()
    await expect(page.locator('.kbd-modes-form-label')).toHaveValue('Presentation')
    await page.locator('.kbd-modes-form-label').fill('Demo')
    await page.locator('.kbd-modes-form-save').click()
    await expect(mode.locator('.kbd-modes-label')).toHaveText('Demo')

    await page.keyboard.press('Escape')
    await page.locator('body').click({ position: { x: 10, y: 10 } })
    await page.keyboard.press('g')
    await page.keyboard.press('p')
    await expect(indicator(page)).toHaveText('Demo')
  })
})

test.describe('useRowSelection setKeys', () => {
  // Select / deselect by key, whether or not the keys are in `rows` (here
  // [a, b, c, d], optionally with x prepended).
  test.beforeEach(async ({ page }) => {
    await page.goto('/many-actions?selProbe&n=5')
    await page.waitForSelector('[data-testid="sel-probe"]', { timeout: 5000 })
  })
  const sel = (page: import('@playwright/test').Page) => page.getByTestId('sel')
  const cursor = (page: import('@playwright/test').Page) => page.getByTestId('sel-cursor')

  test('keys not in `rows` are selected, counted, and styled once present', async ({ page }) => {
    await page.getByTestId('sel-add-xy').click()
    await expect(sel(page)).toHaveText('x,y')
    await expect(page.getByTestId('sel-count')).toHaveText('2')
    await page.getByTestId('sel-show-x').click()
    await expect(page.getByTestId('sel-row-x')).toHaveClass('selected')
    await expect(page.getByTestId('sel-row-a')).toHaveClass('')
  })

  test('adding freezes the active range into the selection and drops the cursor', async ({ page }) => {
    await page.getByTestId('sel-range-ac').click()
    await expect(sel(page)).toHaveText('a,b,c')
    await expect(cursor(page)).toHaveText('2')
    await page.getByTestId('sel-add-z').click()
    await expect(sel(page)).toHaveText('a,b,c,z')
    await expect(cursor(page)).toHaveText('-1')
  })

  test('removing deselects keys, in or out of `rows`', async ({ page }) => {
    await page.getByTestId('sel-range-ac').click()
    await page.getByTestId('sel-add-z').click()
    await page.getByTestId('sel-del-bz').click()
    await expect(sel(page)).toHaveText('a,c')
  })

  test('no keys: selection unchanged, but the range is committed', async ({ page }) => {
    await page.getByTestId('sel-range-ac').click()
    await page.getByTestId('sel-add-none').click()
    await expect(sel(page)).toHaveText('a,b,c')
    await expect(cursor(page)).toHaveText('-1')
  })
})

test.describe('Registration render isolation', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
    })
    await page.goto('/many-actions?n=30')
    await page.waitForSelector('#demo', { timeout: 5000 })
  })

  test('registering an action does not re-render existing registrants', async ({ page }) => {
    // Per-action commit counts recorded by DummyAction (window.__renders[id]).
    const snapshot = () =>
      page.evaluate(() => ({ ...(window.__renders ?? {}) } as Record<string, number>))

    // Wait until all 30 registrants + the display probe have committed.
    await expect
      .poll(async () => Object.keys(await snapshot()).length)
      .toBeGreaterThanOrEqual(31)

    const before = await snapshot()

    // Mount one more registrant → registry version bump (register). The version
    // bump re-renders the DisplayProbe (full-context consumer) in a *later*
    // commit than the newly-mounted registrant, so wait on __display to be sure
    // that re-render has flushed before asserting the pure registrants held.
    await page.locator('#register-extra').click()
    await expect
      .poll(async () => (await snapshot())['__display'] ?? 0)
      .toBeGreaterThan(before['__display'] ?? 0)

    const after = await snapshot()

    // The existing action registrants must NOT have re-rendered on the version
    // bump (only the display consumer and the newly-mounted registrant did).
    const registrantIds = Object.keys(before).filter(id => id !== '__display')
    const changed = registrantIds.filter(id => after[id] !== before[id])
    expect(changed).toEqual([])
    // Sanity: the display consumer *did* re-render (proves the bump happened).
    expect((after['__display'] ?? 0)).toBeGreaterThan(before['__display'] ?? 0)
  })

  test('a matched single keystroke does not re-render display consumers', async ({ page }) => {
    // `?keyProbe` binds a no-op action to `y`; DisplayProbe consumes the full
    // hotkeys context, so it re-renders whenever a keystroke fans out.
    await page.goto('/many-actions?n=6&keyProbe=1')
    await page.waitForSelector('#demo', { timeout: 5000 })

    const displayRenders = () =>
      page.evaluate(() => (window.__renders ?? {})['__display'] ?? 0)
    await expect.poll(displayRenders).toBeGreaterThan(0)

    await page.locator('body').click({ position: { x: 5, y: 5 } })
    const before = await displayRenders()

    // A matched single-key action clears pending state; that must be a no-op
    // (same-reference state) so it doesn't re-render the context consumers.
    await page.keyboard.press('y')
    await page.waitForTimeout(200)

    expect(await displayRenders()).toBe(before)
  })

  test('a multi-key sequence keystroke does not re-render non-sequence consumers', async ({ page }) => {
    await page.goto('/many-actions?n=6&keyProbe=1')
    await page.waitForSelector('#demo', { timeout: 5000 })

    const displayRenders = () =>
      page.evaluate(() => (window.__renders ?? {})['__display'] ?? 0)
    await expect.poll(displayRenders).toBeGreaterThan(0)

    await page.locator('body').click({ position: { x: 5, y: 5 } })
    const before = await displayRenders()

    // `g` starts the `g y` sequence → pendingKeys changes. Sequence state lives
    // in its own context now, so DisplayProbe (useHotkeysContext) must not
    // re-render on sequence input.
    await page.keyboard.press('g')
    await page.waitForTimeout(200)
    expect(await displayRenders()).toBe(before)

    await page.keyboard.press('Escape')
  })
})

test.describe('Arrow group conflict tooltip', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
    })
    // ?arrowConflict mounts an arrow group whose Up (arrowup) collides with a
    // regular "Clashing up" action.
    await page.goto('/many-actions?n=6&arrowConflict=1')
    await page.waitForSelector('#demo', { timeout: 5000 })
  })

  test('a conflicting arrow-group binding shows details on hover', async ({ page }) => {
    await page.keyboard.press('?')
    await page.waitForSelector('.kbd-modal', { timeout: 5000 })

    const chip = page.locator('.kbd-arrow-group-binding.conflict').first()
    await expect(chip).toBeVisible()

    // This route uses the default tooltip, which sets the conflict details as a
    // native `title` on the wrapping span. (Before the fix the arrow-group chip
    // had no conflict tooltip at all.)
    const wrapper = chip.locator('xpath=..')
    await expect(wrapper).toHaveAttribute('title', 'Binding conflict:\n• also triggers Clashing up')
  })
})

test.describe('cmdk Omnibar (spike)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem('use-kbd-demo')
      localStorage.removeItem('use-kbd-demo-removed')
      localStorage.removeItem('use-kbd-demo-recents')
    })
    await page.goto('/cmdk')
    await page.waitForSelector('#demo', { timeout: 5000 })
  })

  // /cmdk mounts two <OmnibarCmdk> instances: a modal (⌘K) and an always-visible
  // inline one. Scope locators to each container so they don't collide.
  const modal = (page: import('@playwright/test').Page) => page.locator('.kbd-omnibar-backdrop')
  const inlineBar = (page: import('@playwright/test').Page) => page.locator('.kbd-omnibar-inline')
  type Scope = import('@playwright/test').Locator

  const openPalette = async (page: import('@playwright/test').Page) => {
    await page.locator('body').click({ position: { x: 5, y: 5 } })
    await page.keyboard.press('Meta+k')
    await modal(page).locator('[cmdk-input]').waitFor({ timeout: 5000 })
  }
  const fruitItems = (scope: Scope) => scope.locator('[cmdk-item]').filter({ hasText: /^Fruit-/ })

  test('lists registry actions and async endpoint results', async ({ page }) => {
    await openPalette(page)
    const m = modal(page)
    await expect(m.locator('[cmdk-item]', { hasText: 'Increment' })).toHaveCount(1)
    await expect(m.locator('[cmdk-group-heading]', { hasText: 'Fruits' })).toBeVisible()
    await expect(fruitItems(m).first()).toBeVisible()
  })

  test('filtering narrows via endpoint refetch + rank', async ({ page }) => {
    await openPalette(page)
    await modal(page).locator('[cmdk-input]').fill('Fruit-07')
    await expect(fruitItems(modal(page))).toHaveText(['Fruit-07'])
  })

  test('arrow keys move the highlight, which is styled (accent border)', async ({ page }) => {
    await openPalette(page)
    const m = modal(page)
    const selected = m.locator('[cmdk-item][aria-selected="true"]')
    await expect(selected).toHaveCount(1)
    const first = await selected.textContent()
    await m.locator('[cmdk-input]').press('ArrowDown')
    await expect(selected).not.toHaveText(first ?? '')  // selection moved to another row
    // The selected row is visually distinguished (accent left-border) from the rest.
    const borders = await m.locator('[cmdk-item]').evaluateAll(els =>
      els.map(el => ({
        active: el.getAttribute('aria-selected') === 'true',
        border: getComputedStyle(el).borderLeftColor,
      })))
    const active = borders.find(b => b.active)!
    expect(active.border).not.toBe('rgba(0, 0, 0, 0)')
    expect(borders.filter(b => !b.active).every(b => b.border === 'rgba(0, 0, 0, 0)')).toBe(true)
  })

  test('ParamEntry: a placeholder action prompts for a value, then executes', async ({ page }) => {
    await openPalette(page)
    const m = modal(page)
    // Filter to the placeholder action and select it via keyboard (cmdk items
    // re-render, so a Playwright .click() races; Enter on the highlighted item
    // is the intended interaction).
    await m.locator('[cmdk-input]').fill('Set counter to N')
    await expect(m.locator('[cmdk-item]')).toHaveText([/Set counter to N/])
    await page.keyboard.press('Enter')
    const param = m.locator('.kbd-omnibar-param-input')
    await expect(param).toBeVisible()
    await param.fill('42')
    await param.press('Enter')
    await expect(page.getByTestId('count')).toHaveText('42')
    // modal palette closed (inline input remains)
    await expect(modal(page).locator('[cmdk-input]')).toHaveCount(0)
  })

  test('endpoint pagination loads more on scroll', async ({ page }) => {
    await openPalette(page)
    const m = modal(page)
    await expect(fruitItems(m)).toHaveCount(8)
    const list = m.locator('.kbd-omnibar-list')
    await list.evaluate(el => { el.scrollTop = el.scrollHeight })
    await expect(fruitItems(m)).toHaveCount(16)
    await list.evaluate(el => { el.scrollTop = el.scrollHeight })
    await expect(fruitItems(m)).toHaveCount(24)
  })

  test('recents appear in their own group when the query is empty', async ({ page }) => {
    await openPalette(page)
    const m = modal(page)
    // Filter to Increment and execute via Enter (see ParamEntry test re: clicks).
    await m.locator('[cmdk-input]').fill('Increment')
    // Item text includes the binding chip ("Increment" + "+"), so anchor a regex.
    await expect(m.locator('[cmdk-item]')).toHaveText([/^Increment/])
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('count')).toHaveText('1')
    await openPalette(page)
    const recentGroup = modal(page).locator('[cmdk-group]').filter({
      has: page.locator('[cmdk-group-heading]', { hasText: 'Recent' }),
    })
    await expect(recentGroup.locator('[cmdk-item]')).toHaveText([/^Increment/])
  })

  // The inline form factor: the same <OmnibarCmdk inline> rendered always-visible
  // in the page flow (no ⌘K, no backdrop). This is the cmdk-cheap capability the
  // modal <Omnibar> lacks.
  test('inline palette is visible and lists actions without opening anything', async ({ page }) => {
    // No ⌘K: the inline input is present on load.
    const bar = inlineBar(page)
    await expect(bar.locator('[cmdk-input]')).toBeVisible()
    await expect(modal(page)).toHaveCount(0)  // modal is not open
    await expect(bar.locator('[cmdk-item]', { hasText: 'Increment' })).toHaveCount(1)
  })

  test('inline filtering narrows to endpoint results', async ({ page }) => {
    const bar = inlineBar(page)
    await bar.locator('[cmdk-input]').fill('Fruit-07')
    await expect(fruitItems(bar)).toHaveText(['Fruit-07'])
  })

  test('modal and inline coexist: ⌘K still opens the modal (no toggle-action collision)', async ({ page }) => {
    // If the inline instance had clobbered the shared ACTION_OMNIBAR registration,
    // ⌘K would no longer open the modal.
    await expect(inlineBar(page).locator('[cmdk-input]')).toBeVisible()
    await openPalette(page)
    await expect(modal(page).locator('[cmdk-input]')).toBeVisible()
    // Both palettes are present simultaneously.
    await expect(page.locator('[cmdk-input]')).toHaveCount(2)
  })
})
