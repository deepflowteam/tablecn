import { describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '../src/app.css';
import DefaultsDemo from '../src/DefaultsDemo.svelte';
import DefaultsTable from '../src/DefaultsTable.svelte';

/** The class of the icon in a table's search button. */
const searchIcon = (label: string) =>
  (
    page
      .getByRole('region', { name: label })
      .getByRole('button', { name: 'Show/Hide search' })
      .element() as HTMLElement
  )
    .querySelector('svg')
    ?.getAttribute('class');

describe('Svelte shadcn-table ST_DefaultsProvider', () => {
  test("replaces a default icon with the provider's", async () => {
    render(DefaultsDemo);
    await expect
      .poll(() => searchIcon('Provider icon'))
      .toContain('lucide-telescope');
    expect(searchIcon('Provider icon')).not.toContain('lucide-search');
  });

  test("lets the table's icons option beat the provider", async () => {
    render(DefaultsDemo);
    await expect
      .poll(() => searchIcon('Own icon'))
      .toContain('lucide-binoculars');
    expect(searchIcon('Own icon')).not.toContain('lucide-telescope');
  });

  test('keeps the default icons outside a provider', async () => {
    render(DefaultsTable, { label: 'No provider' });
    await expect
      .poll(() => searchIcon('No provider'))
      .toContain('lucide-search');
  });
});
