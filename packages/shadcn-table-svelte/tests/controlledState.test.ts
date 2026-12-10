import { describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '../src/app.css';
import ControlledStateDemo from '../src/ControlledStateDemo.svelte';

const parentPageIndex = () => page.getByTestId('parent-page-index');
const parentGrouping = () => page.getByTestId('parent-grouping');
const tableGrouping = () => page.getByTestId('table-grouping');
const range = () => page.getByText(/^\d+-\d+ of \d+$/).first();
const menuItem = (name: string) => page.getByRole('menuitem', { name });

describe('Svelte shadcn-table controlled state', () => {
  test('controlled pagination: the parent owns the page', async () => {
    render(ControlledStateDemo);
    await expect.element(range()).toHaveTextContent('1-10 of 50');
    await page.getByRole('button', { name: 'Go to next page' }).click();
    await expect.element(parentPageIndex()).toHaveTextContent('1');
    await expect.element(range()).toHaveTextContent('11-20 of 50');
    await expect
      .element(page.getByText('Row 11', { exact: true }))
      .toBeVisible();
    // A page the parent sets moves the table.
    await page.getByRole('button', { name: 'Parent page 4' }).click();
    await expect.element(parentPageIndex()).toHaveTextContent('3');
    await expect.element(range()).toHaveTextContent('31-40 of 50');
    await expect
      .element(page.getByText('Row 31', { exact: true }))
      .toBeVisible();
  });

  test('controlled grouping: the parent owns the grouping', async () => {
    render(ControlledStateDemo);
    await page.getByRole('button', { name: 'City column menu' }).click();
    await menuItem('Group by City').click();
    await expect.element(parentGrouping()).toHaveTextContent('city');
    await expect.element(tableGrouping()).toHaveTextContent('city');
    await expect
      .element(page.getByRole('button', { name: 'Expand' }).first())
      .toBeVisible();
    // A grouping the parent clears ungroups the table.
    await page.getByRole('button', { name: 'Parent ungroup' }).click();
    await expect.element(tableGrouping()).toHaveTextContent('');
    await expect
      .element(page.getByText('Row 1', { exact: true }))
      .toBeVisible();
  });
});
