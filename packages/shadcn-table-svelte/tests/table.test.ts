import { describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import App from '../src/App.svelte';
// The virtualized container needs its Tailwind max height, or it grows with
// its rows and renders all of them.
import '../src/app.css';
import { makePeople } from '../src/data';

const people = makePeople(100);

const pagedTable = () => page.getByRole('table').nth(0);
const virtualTable = () => page.getByRole('table').nth(1);
const range = () => page.getByText(/^\d+-\d+ of \d+$/).first();

/** The text of every body cell in one column, by its visible index. */
const columnTexts = (table: HTMLElement, index: number) =>
  [...table.querySelectorAll('tbody tr')].map(
    (row) => row.querySelectorAll('td')[index]?.textContent?.trim() ?? '',
  );

describe('Svelte shadcn-table PoC', () => {
  test('sorts a column from its column menu', async () => {
    render(App);
    await pagedTable()
      .getByRole('button', { name: 'Salary column menu' })
      .click();
    await page.getByRole('menuitem', { name: 'Sort descending' }).click();
    const sortedHeader = () =>
      (pagedTable().element() as HTMLElement).querySelector('th[data-sort]');
    await expect
      .poll(() => sortedHeader()?.getAttribute('aria-sort'))
      .toBe('descending');
    await expect
      .element(pagedTable().getByRole('img', { name: 'Sorted descending' }))
      .toBeVisible();
    const maxSalary = Math.max(...people.map((p) => p.salary));
    const salaries = columnTexts(pagedTable().element() as HTMLElement, 4);
    expect(salaries[0]).toBe(`$${maxSalary.toLocaleString('en-US')}`);
  });

  test('paginates', async () => {
    render(App);
    await expect.element(range()).toHaveTextContent('1-10 of 100');
    await page.getByRole('button', { name: 'Go to next page' }).first().click();
    await expect.element(range()).toHaveTextContent('11-20 of 100');
    await page.getByRole('button', { name: 'Go to last page' }).first().click();
    await expect.element(range()).toHaveTextContent('91-100 of 100');
  });

  test('filters globally', async () => {
    render(App);
    await page
      .getByRole('button', { name: 'Show/Hide search' })
      .first()
      .click();
    const search = page.getByRole('textbox', { name: 'Search' }).first();
    await expect.element(search).toHaveFocus();
    await search.fill('Nairobi');
    const expected = people.filter((p) => p.city === 'Nairobi').length;
    await expect.element(range()).toHaveTextContent(`1-10 of ${expected}`);
    const cities = columnTexts(pagedTable().element() as HTMLElement, 3);
    expect(cities.every((city) => city === 'Nairobi')).toBe(true);
  });

  test('filters a column', async () => {
    render(App);
    await page
      .getByRole('button', { name: 'Show/Hide filters' })
      .first()
      .click();
    await page.getByRole('textbox', { name: 'Filter by City' }).fill('Tokyo');
    const expected = people.filter((p) => p.city === 'Tokyo').length;
    await expect.element(range()).toHaveTextContent(`1-10 of ${expected}`);
    const cities = columnTexts(pagedTable().element() as HTMLElement, 3);
    expect(cities.every((city) => city === 'Tokyo')).toBe(true);
  });

  test('selects rows and the page', async () => {
    render(App);
    const count = page.getByTestId('selected-count');
    await expect.element(count).toHaveTextContent('0 selected');
    await pagedTable()
      .getByRole('checkbox', { name: 'Toggle select row' })
      .first()
      .click();
    await expect.element(count).toHaveTextContent('1 selected');
    await pagedTable()
      .getByRole('checkbox', { name: 'Toggle select all' })
      .click();
    await expect.element(count).toHaveTextContent('10 selected');
  });

  test('virtualizes 10,000 rows', async () => {
    render(App);
    const table = virtualTable();
    await expect.element(table.getByText('Lovelace').first()).toBeVisible();
    const element = table.element() as HTMLElement;
    const rendered = () => element.querySelectorAll('tbody tr').length;
    await expect.poll(rendered).toBeGreaterThan(5);
    expect(rendered()).toBeLessThan(60);
    const container = element.parentElement!;
    container.scrollTop = container.scrollHeight;
    await expect
      .poll(() => element.querySelector('tbody tr[data-index="9999"]'))
      .not.toBeNull();
  });
});
