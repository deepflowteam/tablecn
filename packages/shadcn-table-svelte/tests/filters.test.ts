import { describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '../src/app.css';
import { makePeople, type Person } from '../src/data';
import FiltersDemo from '../src/FiltersDemo.svelte';

const people = makePeople(100);

const pad = (value: number) => String(value).padStart(2, '0');
const day = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const time = (date: Date) =>
  `${pad(date.getHours())}:${pad(date.getMinutes())}`;
const dayTime = (date: Date) => `${day(date)}T${time(date)}`;
const minutes = (date: Date) => date.getHours() * 60 + date.getMinutes();

const count = (matches: (person: Person) => boolean) =>
  people.filter(matches).length;

/** The filtered row count, read from the pagination range "1-10 of N". */
const total = () =>
  Number(
    document
      .querySelector('[data-slot="st-pagination-range"]')
      ?.textContent?.trim()
      .split(' of ')[1],
  );

const expectTotal = (expected: number) =>
  expect.poll(total, { timeout: 4000 }).toBe(expected);

const headCell = (header: string) =>
  [...document.querySelectorAll<HTMLElement>('thead th')].find((th) =>
    th.querySelector(`[aria-label="${header} column menu"]`),
  )!;

/** A fresh locator each call: a filter changes the cell's accessible name. */
const inCell = (header: string) => page.elementLocator(headCell(header));

const closePopups = async () => {
  await userEvent.keyboard('{Escape}');
  await expect
    .poll(() => document.querySelectorAll('[role="dialog"]').length)
    .toBe(0);
};

const inputIn = (header: string, label: string) =>
  headCell(header).querySelector<HTMLInputElement>(
    `input[aria-label="${label}"]`,
  )!;

/** Sets a native date, datetime-local or time input the way typing does. */
const typeInto = (input: HTMLInputElement, value: string) => {
  input.focus();
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
};

describe('Svelte shadcn-table filter variants', () => {
  test('text', async () => {
    render(FiltersDemo);
    await page
      .getByRole('textbox', { name: 'Filter by First name' })
      .fill('Ada');
    await expectTotal(count((p) => p.firstName === 'Ada'));
  });

  test('autocomplete filters by the typed text and by a picked option', async () => {
    render(FiltersDemo);
    const input = page.getByRole('combobox', { name: 'Filter by City' });
    await input.click();
    await userEvent.keyboard('se');
    // Fuzzy text match while typing.
    await expectTotal(count((p) => p.city === 'Seoul'));
    await page.getByRole('option', { name: /^Seoul/ }).click();
    await expectTotal(count((p) => p.city === 'Seoul'));
    await expect.element(input).toHaveValue('Seoul');
    await headCell('City')
      .querySelector<HTMLElement>('button[aria-label="Clear filter"]')!
      .click();
    await expectTotal(100);
    await expect.element(input).toHaveValue('');
  });

  test('select', async () => {
    render(FiltersDemo);
    await page.getByRole('combobox', { name: 'Filter by Department' }).click();
    const expected = count((p) => p.department === 'Finance');
    // The options carry the faceted counts.
    await page.getByRole('option', { name: `Finance (${expected})` }).click();
    await expectTotal(expected);
    await headCell('Department')
      .querySelector<HTMLElement>('button[aria-label="Clear filter"]')!
      .click();
    await expectTotal(100);
  });

  test('multi-select', async () => {
    render(FiltersDemo);
    await page.getByRole('combobox', { name: 'Filter by Skill' }).click();
    await page.getByRole('option', { name: /^Rust/ }).click();
    await expectTotal(count((p) => p.skill === 'Rust'));
    await page.getByRole('option', { name: /^Go/ }).click();
    await expectTotal(count((p) => ['Go', 'Rust'].includes(p.skill)));
    await userEvent.keyboard('{Escape}');
    // A chip per value; its button removes the value.
    await page.getByRole('button', { name: 'Clear filter: Rust' }).click();
    await expectTotal(count((p) => p.skill === 'Go'));
  });

  test('range', async () => {
    render(FiltersDemo);
    const cell = () => inCell('Salary');
    await cell().getByRole('spinbutton', { name: 'Min' }).fill('60000');
    await expectTotal(count((p) => p.salary >= 60_000));
    await cell().getByRole('spinbutton', { name: 'Max' }).fill('90000');
    await expectTotal(count((p) => p.salary >= 60_000 && p.salary <= 90_000));
  });

  test('range-slider', async () => {
    render(FiltersDemo);
    const ages = people.map((p) => p.age);
    const min = Math.min(...ages);
    const thumb = headCell('Age').querySelector<HTMLElement>(
      '[data-slot="slider-thumb"]',
    )!;
    expect(thumb.getAttribute('aria-valuenow')).toBe(String(min));
    thumb.focus();
    await userEvent.keyboard(
      '{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}',
    );
    await expectTotal(count((p) => p.age >= min + 5));
  });

  test('checkbox cycles true, false and unset', async () => {
    render(FiltersDemo);
    const checkbox = page.getByRole('checkbox', { name: 'Filter by Active' });
    await expect.element(checkbox).toHaveAttribute('aria-checked', 'mixed');
    await checkbox.click();
    await expectTotal(count((p) => p.active));
    await checkbox.click();
    await expectTotal(count((p) => !p.active));
    await checkbox.click();
    await expectTotal(100);
  });

  test('date applies a typed value on Enter and a picked day at once', async () => {
    render(FiltersDemo);
    const target = people[3]!.startDate;
    const input = inputIn('Start date', 'Filter by Start date');
    typeInto(input, day(target));
    // A typed date waits for Enter or blur.
    await new Promise((resolve) => setTimeout(resolve, 700));
    expect(total()).toBe(100);
    await userEvent.keyboard('{Enter}');
    await expectTotal(count((p) => day(p.startDate) === day(target)));

    await inCell('Start date')
      .getByRole('button', { name: 'Select date' })
      .click();
    const other = new Date(target.getFullYear(), target.getMonth(), 2);
    await page
      .getByRole('dialog')
      .getByRole('button', { name: new RegExp(`\\b2,`) })
      .first()
      .click();
    await expectTotal(count((p) => day(p.startDate) === day(other)));
    expect(input.value).toBe(day(other));
  });

  test('date-range', async () => {
    render(FiltersDemo);
    await inCell('Start range')
      .getByRole('button', { name: 'Pick a date' })
      .click();
    const dialog = page.getByRole('dialog');
    typeInto(
      dialog.getByLabelText('Min').element() as HTMLInputElement,
      '2021-01-01',
    );
    typeInto(
      dialog.getByLabelText('Max').element() as HTMLInputElement,
      '2022-12-31',
    );
    await userEvent.keyboard('{Enter}');
    await expectTotal(
      count((p) => [2021, 2022].includes(p.startDate.getFullYear())),
    );
  });

  test('datetime', async () => {
    render(FiltersDemo);
    const target = people[5]!.lastLogin;
    typeInto(inputIn('Last login', 'Filter by Last login'), dayTime(target));
    await userEvent.keyboard('{Enter}');
    await expectTotal(count((p) => dayTime(p.lastLogin) === dayTime(target)));
  });

  test('datetime-range', async () => {
    render(FiltersDemo);
    await inCell('Login range')
      .getByRole('button', { name: 'Pick a date and time range' })
      .click();
    const dialog = page.getByRole('dialog');
    typeInto(
      dialog.getByLabelText('Min').element() as HTMLInputElement,
      '2026-11-05T00:00',
    );
    typeInto(
      dialog.getByLabelText('Max').element() as HTMLInputElement,
      '2026-11-10T12:00',
    );
    await userEvent.keyboard('{Enter}');
    const from = new Date(2026, 10, 5).getTime();
    const to = new Date(2026, 10, 10, 12).getTime();
    await expectTotal(
      count(
        (p) => p.lastLogin.getTime() >= from && p.lastLogin.getTime() <= to,
      ),
    );
  });

  test('time', async () => {
    render(FiltersDemo);
    typeInto(inputIn('Shift start', 'Filter by Shift start'), '09:30');
    await userEvent.keyboard('{Enter}');
    await expectTotal(count((p) => time(p.shiftStart) === '09:30'));
  });

  test('time-range', async () => {
    render(FiltersDemo);
    typeInto(inputIn('Shift range', 'Min'), '08:00');
    typeInto(inputIn('Shift range', 'Max'), '10:00');
    await userEvent.keyboard('{Enter}');
    await expectTotal(
      count(
        (p) => minutes(p.shiftStart) >= 480 && minutes(p.shiftStart) <= 600,
      ),
    );
  });
});

describe('Svelte shadcn-table filter modes', () => {
  test('the field button switches the mode and the result', async () => {
    render(FiltersDemo);
    const cell = () => inCell('First name');
    await expect.element(cell().getByText('Filter Mode: Fuzzy')).toBeVisible();
    await cell()
      .getByRole('textbox', { name: 'Filter by First name' })
      .fill('a');
    await expectTotal(count((p) => /a/i.test(p.firstName)));
    await cell().getByRole('button', { name: 'Change filter mode' }).click();
    await page.getByRole('menuitem', { name: 'Starts with' }).click();
    await expect
      .element(cell().getByText('Filter Mode: Starts with'))
      .toBeVisible();
    await expectTotal(count((p) => /^a/i.test(p.firstName)));
  });

  test('an empty mode needs no value and shows its chip in the field', async () => {
    render(FiltersDemo);
    const cell = () => inCell('First name');
    await cell().getByRole('button', { name: 'Change filter mode' }).click();
    await page.getByRole('menuitem', { name: 'Not empty' }).click();
    await expectTotal(100);
    await cell().getByRole('button', { name: 'Change filter mode' }).click();
    await page.getByRole('menuitem', { name: /^\S\s*Empty$/ }).click();
    await expectTotal(0);
    await expect
      .element(cell().getByRole('textbox', { name: 'Filter by First name' }))
      .toBeDisabled();
    // The chip's button clears the empty mode.
    await cell().getByRole('button', { name: 'Clear filter' }).click();
    await expectTotal(100);
    await expect.element(cell().getByText('Filter Mode: Fuzzy')).toBeVisible();
  });

  test('the column menu lists the modes as a submenu', async () => {
    render(FiltersDemo);
    await page.getByRole('button', { name: 'First name column menu' }).click();
    await page.getByRole('menuitem', { name: 'Filter' }).click();
    await page.getByRole('menuitem', { name: /^=\s*Equals$/ }).click();
    const cell = () => inCell('First name');
    await expect.element(cell().getByText('Filter Mode: Equals')).toBeVisible();
    await cell()
      .getByRole('textbox', { name: 'Filter by First name' })
      .fill('ad');
    await expectTotal(0);
    await cell()
      .getByRole('textbox', { name: 'Filter by First name' })
      .fill('ada');
    await expectTotal(count((p) => p.firstName === 'Ada'));
  });

  test('a range column offers the range modes only', async () => {
    render(FiltersDemo);
    await inCell('Salary')
      .getByRole('button', { name: 'Change filter mode' })
      .click();
    const items = [...document.querySelectorAll('[role="menuitem"]')].map(
      (item) => item.textContent?.trim().replace(/\s+/g, ' '),
    );
    expect(items).toHaveLength(2);
    expect(items.every((item) => item?.includes('Between'))).toBe(true);
  });
});

describe('Svelte shadcn-table filter display modes', () => {
  test('popover: the header icon opens the filter', async () => {
    render(FiltersDemo, { mode: 'popover' });
    expect(
      document.querySelector('input[aria-label="Filter by First name"]'),
    ).toBeNull();
    await inCell('First name')
      .getByRole('button', { name: 'Filter by First name' })
      .click();
    const input = page
      .getByRole('dialog')
      .getByRole('textbox', { name: 'Filter by First name' });
    await expect.element(input).toHaveFocus();
    await input.fill('Grace');
    await expectTotal(count((p) => p.firstName === 'Grace'));
    // Enter closes the popover.
    await userEvent.keyboard('{Enter}');
    await expect
      .poll(() => document.querySelector('[role="dialog"]'))
      .toBeNull();
  });

  test('chips: adds a filter from the toolbar and removes it from its chip', async () => {
    render(FiltersDemo, { mode: 'chips' });
    await page.getByRole('button', { name: 'Filter', exact: true }).click();
    await page.getByRole('option', { name: 'First name' }).click();
    const input = page
      .getByRole('dialog')
      .getByRole('textbox', { name: 'Filter by First name' });
    await expect.element(input).toHaveFocus();
    await input.fill('Linus');
    await expectTotal(count((p) => p.firstName === 'Linus'));
    await closePopups();
    const chip = () =>
      document.querySelector<HTMLElement>('[data-filter-chip="firstName"]');
    await expect
      .poll(() => chip()?.textContent?.trim().replace(/\s+/g, ' '))
      .toBe('First name fuzzy: Linus');

    chip()!.click();
    await page.getByRole('button', { name: 'Remove filter' }).click();
    await expectTotal(100);
    await expect.poll(chip).toBeNull();
  });

  test('chips: the editor switches the filter mode', async () => {
    render(FiltersDemo, { mode: 'chips' });
    await page.getByRole('button', { name: 'Filter', exact: true }).click();
    await page.getByRole('option', { name: 'First name' }).click();
    const dialog = page.getByRole('dialog');
    await dialog
      .getByRole('textbox', { name: 'Filter by First name' })
      .fill('a');
    await expectTotal(count((p) => /a/i.test(p.firstName)));
    await dialog.getByRole('button', { name: 'Change filter mode' }).click();
    await page.getByRole('menuitemradio', { name: 'Starts with' }).click();
    await expectTotal(count((p) => /^a/i.test(p.firstName)));
    await dialog.getByRole('button', { name: 'Change filter mode' }).click();
    await page.getByRole('menuitemradio', { name: 'Not empty' }).click();
    await expectTotal(100);
    // An empty mode takes no value: the editor drops its input.
    expect(
      document.querySelector('input[aria-label="Filter by First name"]'),
    ).toBeNull();
    await expect
      .poll(() =>
        document
          .querySelector('[data-filter-chip="firstName"]')
          ?.textContent?.trim()
          .replace(/\s+/g, ' '),
      )
      .toBe('First name is not empty');
  });

  test('chips: "+ Filter" adds a second chip and "Clear filters" drops all', async () => {
    render(FiltersDemo, { mode: 'chips' });
    await page.getByRole('button', { name: 'Filter', exact: true }).click();
    await page.getByRole('option', { name: 'Department' }).click();
    await page.getByRole('combobox', { name: 'Filter by Department' }).click();
    await page.getByRole('option', { name: /^Design/ }).click();
    await expectTotal(count((p) => p.department === 'Design'));
    await closePopups();

    // "+ Filter" in the chip row; the toolbar button of the same name has no text.
    [...document.querySelectorAll<HTMLElement>('button')]
      .find((button) => button.textContent?.trim() === 'Filter')!
      .click();
    // A column with a chip leaves the list.
    await expect
      .poll(() =>
        [...document.querySelectorAll('[role="option"]')].some(
          (option) => option.textContent?.trim() === 'Department',
        ),
      )
      .toBe(false);
    await page.getByRole('option', { name: 'Active' }).click();
    await page.getByRole('checkbox', { name: 'Filter by Active' }).click();
    await expectTotal(count((p) => p.department === 'Design' && p.active));
    await closePopups();
    expect(document.querySelectorAll('[data-filter-chip]')).toHaveLength(2);

    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expectTotal(100);
    await expect
      .poll(() => document.querySelectorAll('[data-filter-chip]').length)
      .toBe(0);
  });

  test('chips: the column menu opens the editor on the header', async () => {
    render(FiltersDemo, { mode: 'chips' });
    await page.getByRole('button', { name: 'City column menu' }).click();
    await page.getByRole('menuitem', { name: 'Filter' }).click();
    const input = page
      .getByRole('dialog')
      .getByRole('combobox', { name: 'Filter by City' });
    await expect.element(input).toHaveFocus();
    await input.fill('Tokyo');
    await expectTotal(count((p) => p.city === 'Tokyo'));
    await expect
      .poll(() => !!document.querySelector('[data-filter-chip="city"]'))
      .toBe(true);
  });
});
