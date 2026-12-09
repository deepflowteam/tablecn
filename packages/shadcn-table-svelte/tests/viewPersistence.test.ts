import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '../src/app.css';
import StoredViewDemo from '../src/StoredViewDemo.svelte';

const clearStoredViews = () =>
  Object.keys(localStorage)
    .filter((key) => key.startsWith('shadcn-table:'))
    .forEach((key) => localStorage.removeItem(key));

/** The stored views, parsed, of every table on the page. */
const storedViews = () =>
  Object.keys(localStorage)
    .filter((key) => key.startsWith('shadcn-table:'))
    .map((key) => JSON.parse(localStorage.getItem(key)!));

const columnMenu = (header: string) =>
  page.getByRole('button', { name: `${header} column menu` });

const hideColumn = async (header: string) => {
  await columnMenu(header).click();
  await page.getByRole('menuitem', { name: 'Hide' }).click();
  await expect
    .poll(() => storedViews()[0]?.columnVisibility?.[header.toLowerCase()])
    .toBe(false);
};

describe('Svelte shadcn-table stored view', () => {
  beforeEach(clearStoredViews);
  afterEach(clearStoredViews);

  test('the next mount applies a stored view', async () => {
    const first = await render(StoredViewDemo);
    await hideColumn('City');
    await first.unmount();

    await render(StoredViewDemo);
    await expect.element(page.getByRole('table')).toBeVisible();
    await expect.element(columnMenu('First name')).toBeVisible();
    await expect.element(columnMenu('City')).not.toBeInTheDocument();
    expect(storedViews()).toHaveLength(1);
    expect(storedViews()[0].columnVisibility).toEqual({ city: false });
  });

  test('grouping and ungrouping keep a stored view', async () => {
    const options = { enableGrouping: true };
    const first = await render(StoredViewDemo, { options });
    await hideColumn('Department');

    await columnMenu('City').click();
    await page.getByRole('menuitem', { name: 'Group by City' }).click();
    await expect
      .element(page.getByRole('button', { name: 'Expand' }).first())
      .toBeVisible();
    await expect.element(columnMenu('Department')).not.toBeInTheDocument();

    await columnMenu('City').click();
    await page.getByRole('menuitem', { name: 'Ungroup by City' }).click();
    await expect
      .element(page.getByRole('button', { name: 'Expand' }))
      .not.toBeInTheDocument();
    await expect.element(page.getByRole('table')).toBeVisible();
    await expect.element(columnMenu('Department')).not.toBeInTheDocument();
    await first.unmount();

    await render(StoredViewDemo, {
      options: { ...options, initialState: { grouping: ['city'] } },
    });
    await expect
      .element(page.getByRole('button', { name: 'Expand' }).first())
      .toBeVisible();
    await expect.element(columnMenu('City')).toBeVisible();
    await expect.element(columnMenu('Department')).not.toBeInTheDocument();
    expect(storedViews()[0].columnVisibility).toEqual({ department: false });
  });
});
