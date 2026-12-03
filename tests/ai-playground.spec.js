import { test, expect } from '@playwright/test';

test.describe('AI Playground Feature Suite', () => {
  test('verifies navbar navigation, playground landing, and sub-pages', async ({ page }) => {
    // 1. Visit homepage
    await page.goto('http://localhost:4173/#/');
    await expect(page.locator('header')).toBeVisible();

    // 2. Verify "About" is removed and "AI Playground" is present in desktop nav
    const playgroundLink = page.locator('nav[aria-label="Main navigation"]').getByRole('link', { name: /AI Playground/i });
    await expect(playgroundLink).toBeVisible();
    await expect(page.locator('nav[aria-label="Main navigation"]')).not.toContainText('About');

    // 3. Click AI Playground link
    await playgroundLink.click();
    await expect(page).toHaveURL(/#\/playground$/);

    // 4. Verify AI Playground Landing Page contents
    await expect(page.locator('h1')).toContainText('Personal AI experiences');
    await expect(page.getByText('AI EXPERIMENTAL LAB')).not.toBeVisible();

    // Verify the remaining cards are rendered (NameGenius moved to the main site)
    const flowsyCard = page.locator('article').filter({ hasText: 'Flowsy' });
    const composiCard = page.locator('article').filter({ hasText: 'Composi' });

    await expect(flowsyCard).toBeVisible();
    await expect(page.locator('article').filter({ hasText: 'NameGenius' })).toHaveCount(0);
    await expect(composiCard).toBeVisible();

    // Verify Flowsy card content: project name, small explanation, circular CTA button
    await expect(flowsyCard.locator('h2')).toHaveText('Flowsy');
    await expect(flowsyCard.getByText(/Make better small talk with real-time scenarios/i)).toBeVisible();
    await expect(flowsyCard.getByRole('link', { name: /Launch Flowsy/i })).toHaveAttribute('href', 'https://talkflow-mvp.vercel.app');
    await expect(flowsyCard.getByRole('button', { name: /Details/i })).not.toBeVisible();

    // Verify Composi card content: project name, small explanation, circular CTA button
    await expect(composiCard.locator('h2')).toHaveText('Composi');
    await expect(composiCard.getByText(/A looping music maker/i)).toBeVisible();
    await expect(composiCard.getByRole('link', { name: /Launch Composi/i })).toHaveAttribute('href', 'https://composi.vercel.app');

    // 5. Navigate back to Home
    await page.getByRole('button', { name: /Back to Portfolio/i }).click();
    await expect(page.locator('#work')).toBeVisible();
  });
});
