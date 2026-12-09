import { describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import App from '../src/App.svelte';
import '../src/app.css';
import { makePeople } from '../src/data';

const people = makePeople(100);

const pagedTable = () => page.getByRole('table').nth(0);
const tableElement = () => pagedTable().element() as HTMLElement;
const layout = () =>
  tableElement().closest<HTMLElement>('[data-slot="st-table-layout"]')!;
const headerTexts = () =>
  [...tableElement().querySelectorAll('thead th')].map(
    (th) => th.textContent?.trim() ?? '',
  );
const headCell = (name: string) =>
  [...tableElement().querySelectorAll<HTMLElement>('thead th')].find(
    (th) => th.textContent?.trim() === name,
  )!;
const firstRowHeight = () =>
  tableElement().querySelector<HTMLElement>('tbody td')!.offsetHeight;
const toolbarButton = (name: string) =>
  page.getByRole('button', { name }).first();

describe('Svelte shadcn-table toolbars and columns', () => {
  test('cycles the density', async () => {
    render(App);
    await expect.poll(firstRowHeight).toBe(48);
    await toolbarButton('Toggle density').click();
    await expect.poll(firstRowHeight).toBe(56);
    await toolbarButton('Toggle density').click();
    await expect.poll(firstRowHeight).toBe(40);
    await toolbarButton('Toggle density').click();
    await expect.poll(firstRowHeight).toBe(48);
  });

  test('enters and leaves full screen', async () => {
    render(App);
    const position = () => getComputedStyle(layout()).position;
    expect(position()).toBe('relative');
    await toolbarButton('Toggle full screen').click();
    await expect.poll(position).toBe('fixed');
    expect(layout().offsetHeight).toBe(window.innerHeight);
    await userEvent.keyboard('{Escape}');
    await expect.poll(position).toBe('relative');
  });

  test('hides and shows columns', async () => {
    render(App);
    expect(headerTexts()).toContain('City');
    await toolbarButton('Show/Hide columns').click();
    await page.getByRole('menuitemcheckbox', { name: 'City' }).click();
    await expect.poll(headerTexts).not.toContain('City');
    // Toggling a column keeps the menu open.
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect.poll(headerTexts).toContain('City');
  });

  test('pins and unpins a column', async () => {
    render(App);
    await pagedTable()
      .getByRole('button', { name: 'City column menu' })
      .click();
    await page.getByRole('menuitem', { name: 'Pin to start' }).click();
    await expect
      .poll(() => headCell('City').getAttribute('data-pinned'))
      .toBe('true');
    expect(getComputedStyle(headCell('City')).position).toBe('sticky');
    // Start-pinned columns lead the row.
    expect(headerTexts()[0]).toBe('City');
    const bodyCell = tableElement().querySelector<HTMLElement>('tbody td')!;
    expect(bodyCell.getAttribute('data-pinned')).toBe('true');
    expect(getComputedStyle(bodyCell).position).toBe('sticky');

    await pagedTable()
      .getByRole('button', { name: 'City column menu' })
      .click();
    await page.getByRole('menuitem', { name: 'Unpin' }).click();
    await expect
      .poll(() => headCell('City').getAttribute('data-pinned'))
      .toBeNull();
  });

  test('pins a column from the columns menu', async () => {
    render(App);
    await toolbarButton('Show/Hide columns').click();
    const row = document.querySelector<HTMLElement>('[data-column="salary"]')!;
    row
      .querySelector<HTMLElement>('button[aria-label="Pin to right"]')!
      .click();
    await expect
      .poll(() => headCell('Salary').getAttribute('data-pinned'))
      .toBe('true');
    expect(headerTexts().at(-1)).toBe('Salary');
    await page.getByRole('button', { name: 'Unpin all' }).click();
    await expect
      .poll(() => headCell('Salary').getAttribute('data-pinned'))
      .toBeNull();
  });

  test('resizes a column and resets its size', async () => {
    render(App);
    const cell = () => headCell('Last name');
    const handle = cell().querySelector<HTMLElement>(
      '[data-slot="st-resize-handle"]',
    )!;
    const width = () => Math.round(cell().getBoundingClientRect().width);
    const sized = () =>
      tableElement().style.getPropertyValue('--col-lastName-size');
    expect(sized()).toBe('180');
    const { x, y } = handle.getBoundingClientRect();
    const before = width();
    handle.dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true, clientX: x, clientY: y }),
    );
    document.dispatchEvent(
      new MouseEvent('mousemove', { clientX: x + 60, clientY: y }),
    );
    document.dispatchEvent(
      new MouseEvent('mouseup', { clientX: x + 60, clientY: y }),
    );
    await expect.poll(sized).toBe('240');
    expect(width()).toBeGreaterThan(before);

    await pagedTable()
      .getByRole('button', { name: 'Last name column menu' })
      .click();
    await page.getByRole('menuitem', { name: 'Reset column size' }).click();
    await expect.poll(sized).toBe('180');
  });

  test('sorts from the sort popover', async () => {
    render(App);
    await toolbarButton('Sort').click();
    await page.getByRole('option', { name: 'City' }).click();
    await expect
      .poll(() => headCell('City').getAttribute('aria-sort'))
      .toBe('ascending');
    const cities = [...new Set(people.map((p) => p.city))].sort();
    expect(
      tableElement().querySelectorAll('tbody tr td')[3]?.textContent?.trim(),
    ).toBe(cities[0]);

    // With a sort the popover lists the rules.
    const rule = () => document.querySelector('[data-sort-rule="city"]');
    if (!rule()) await toolbarButton('Sort').click();
    await expect.poll(rule).not.toBeNull();
    await page.getByRole('button', { name: 'Remove sort on City' }).click();
    await expect
      .poll(() => headCell('City').getAttribute('aria-sort'))
      .toBe('none');
  });

  test('lists the column actions that apply', async () => {
    render(App);
    await pagedTable()
      .getByRole('button', { name: 'Column Actions' })
      .first()
      .click();
    const items = () =>
      [...document.querySelectorAll('[role="menuitem"]')].map(
        (item) => item.textContent?.trim() ?? '',
      );
    await expect
      .poll(items)
      .toEqual([
        'Sort ascending',
        'Sort descending',
        'Filter',
        'Pin to start',
        'Pin to end',
        'Hide',
      ]);
    await page.getByRole('menuitem', { name: 'Hide' }).click();
    await expect.poll(headerTexts).not.toContain('First name');
  });

  test('shows the selection in the alert banner', async () => {
    render(App);
    const banner = page.getByRole('alert').first();
    await pagedTable()
      .getByRole('checkbox', { name: 'Toggle select row' })
      .first()
      .click();
    await expect.element(banner).toHaveTextContent('1 of 100 row(s) selected');
    await expect
      .element(
        pagedTable()
          .getByRole('checkbox', { name: 'Toggle select row' })
          .first(),
      )
      .toBeChecked();
    await pagedTable()
      .getByRole('checkbox', { name: 'Toggle select all' })
      .click();
    await expect.element(banner).toHaveTextContent('10 of 100 row(s) selected');
    await page.getByRole('button', { name: 'Clear selection' }).click();
    await expect
      .element(page.getByTestId('selected-count'))
      .toHaveTextContent('0 selected');
    await expect
      .poll(() => document.querySelector('[role="alert"]')?.textContent ?? '')
      .not.toContain('selected');
  });

  test('renders the footer and follows the filter', async () => {
    render(App);
    const footer = () =>
      [...tableElement().querySelectorAll('tfoot td')].map(
        (td) => td.textContent?.trim() ?? '',
      );
    const total = (rows: typeof people) =>
      `$${rows.reduce((sum, p) => sum + p.salary, 0).toLocaleString('en-US')}`;
    await expect.poll(footer).toEqual(['', 'Total', '', '', total(people)]);
    await toolbarButton('Show/Hide search').click();
    await page.getByRole('textbox', { name: 'Search' }).first().fill('Tokyo');
    await expect
      .poll(() => footer().at(-1))
      .toBe(total(people.filter((p) => p.city === 'Tokyo')));
  });

  test('shows the loading overlay and the progress bars', async () => {
    render(App);
    const overlay = () =>
      layout().querySelector('[data-slot="st-loading-overlay"]');
    expect(overlay()).toBeNull();
    await page.getByRole('checkbox', { name: 'Loading' }).click();
    await expect.poll(overlay).not.toBeNull();
    await expect
      .element(page.getByRole('progressbar', { name: 'Loading' }).first())
      .toBeVisible();
    expect(tableElement().parentElement!.getAttribute('aria-busy')).toBe(
      'true',
    );
  });

  test('changes a view setting and pins it to the toolbar', async () => {
    render(App);
    await toolbarButton('View settings').click();
    const secondRow = () =>
      tableElement().querySelectorAll<HTMLElement>('tbody tr')[1]!;
    const background = () => getComputedStyle(secondRow()).backgroundColor;
    const plain = background();
    await page.getByRole('switch', { name: 'Alternating row colors' }).click();
    await expect.poll(background).not.toBe(plain);

    await page
      .getByRole('button', { name: 'Pin to toolbar: Alternating row colors' })
      .click();
    await userEvent.keyboard('{Escape}');
    await toolbarButton('Alternating row colors').click();
    await expect.poll(background).toBe(plain);
  });
});
