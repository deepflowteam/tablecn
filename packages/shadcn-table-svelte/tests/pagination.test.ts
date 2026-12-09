import { describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '../src/app.css';
import ServerPagingDemo from '../src/ServerPagingDemo.svelte';

const pageIndex = () => page.getByTestId('server-page-index');

describe('Svelte shadcn-table server-side pagination', () => {
  test('keeps a page past the loaded rows under rowCount', async () => {
    await render(ServerPagingDemo);
    const next = page.getByRole('button', { name: 'Go to next page' });
    await next.click();
    await expect
      .element(page.getByText('Row 11', { exact: true }))
      .toBeVisible();
    await next.click();
    await expect
      .element(page.getByText('Row 21', { exact: true }))
      .toBeVisible();
    await expect.element(pageIndex()).toHaveTextContent('2');
    await expect.element(page.getByText(/^21-30 of 200$/)).toBeVisible();
    // The page stays after the swapped data settles.
    await new Promise((resolve) => setTimeout(resolve, 100));
    await expect.element(pageIndex()).toHaveTextContent('2');
  });
});
