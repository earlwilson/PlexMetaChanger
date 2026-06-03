import { describe, it, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import PrimeVue from 'primevue/config';
import MediaDataTable from '../../src/components/library/MediaDataTable.vue';

const mockItems = [
  {
    ratingKey: '1',
    title: 'The Matrix',
    type: 'movie',
    year: 1999,
    addedAt: 1700000000,
    originallyAvailableAt: '1999-03-31',
  },
  {
    ratingKey: '2',
    title: 'Breaking Bad',
    type: 'show',
    year: 2008,
    addedAt: 1700100000,
    childCount: 5,
    leafCount: 62,
  },
];

function mountTable(props = {}) {
  return mount(MediaDataTable, {
    props: {
      items: mockItems,
      totalRecords: 100,
      loading: false,
      page: 0,
      pageSize: 25,
      sortField: 'titleSort',
      sortOrder: 'asc' as const,
      ...props,
    },
    global: {
      plugins: [PrimeVue],
    },
  });
}

describe('MediaDataTable', () => {
  it('renders items in the table', () => {
    const wrapper = mountTable();
    expect(wrapper.text()).toContain('The Matrix');
    expect(wrapper.text()).toContain('Breaking Bad');
  });

  it('renders search input', () => {
    const wrapper = mountTable();
    expect(wrapper.find('input[placeholder="Search by title..."]').exists()).toBe(true);
  });

  it('emits search event with debounce on input', async () => {
    vi.useFakeTimers();
    const wrapper = mountTable();
    const input = wrapper.find('input[placeholder="Search by title..."]');

    await input.setValue('Matrix');
    vi.advanceTimersByTime(300);

    expect(wrapper.emitted('search')).toBeTruthy();
    expect(wrapper.emitted('search')![0]).toEqual(['Matrix']);
    vi.useRealTimers();
  });

  it('shows year in parentheses', () => {
    const wrapper = mountTable();
    expect(wrapper.text()).toContain('(1999)');
  });

  it('formats addedAt as date', () => {
    const wrapper = mountTable();
    // 1700000000 = Nov 14, 2023 in most timezones
    const formattedDate = new Date(1700000000 * 1000).toLocaleString();
    expect(wrapper.text()).toContain(formattedDate);
  });

  it('shows originally available date', () => {
    const wrapper = mountTable();
    expect(wrapper.text()).toContain('1999-03-31');
  });

  it('shows dash for missing release date', () => {
    const wrapper = mountTable();
    // Breaking Bad has no originallyAvailableAt
    const cells = wrapper.findAll('td');
    const hasDash = cells.some((c) => c.text() === '-');
    expect(hasDash).toBe(true);
  });
});
