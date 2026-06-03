import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import PrimeVue from 'primevue/config';
import ToastService from 'primevue/toastservice';
import DateEditDrawer from '../../src/components/items/DateEditDrawer.vue';

vi.mock('../../src/api/items.api.js', () => ({
  updateItem: vi.fn().mockResolvedValue(undefined),
  batchUpdate: vi.fn().mockResolvedValue({ success: ['1', '2'], failed: [] }),
}));

const singleItem = {
  ratingKey: '1',
  title: 'The Matrix',
  type: 'movie',
  addedAt: 1700000000,
  originallyAvailableAt: '1999-03-31',
};

const multiItems = [
  { ratingKey: '1', title: 'Movie A', type: 'movie', addedAt: 1000 },
  { ratingKey: '2', title: 'Movie B', type: 'movie', addedAt: 2000 },
];

const showItem = {
  ratingKey: '5',
  title: 'Breaking Bad',
  type: 'show',
  addedAt: 1000,
  childCount: 5,
};

function mountPanel(props = {}) {
  return mount(DateEditDrawer, {
    props: {
      items: [singleItem],
      ...props,
    },
    global: {
      plugins: [PrimeVue, ToastService, createPinia()],
    },
  });
}

describe('DateEditDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows single item title', () => {
    const wrapper = mountPanel({ items: [singleItem] });
    expect(wrapper.text()).toContain('The Matrix');
  });

  it('shows item count for multi-select', () => {
    const wrapper = mountPanel({ items: multiItems });
    expect(wrapper.text()).toContain('2 items selected');
  });

  it('shows empty state when no items selected', () => {
    const wrapper = mountPanel({ items: [] });
    expect(wrapper.text()).toContain('Select items from the table to edit their dates');
  });

  it('shows "Use originally available date" button for single item with release date', () => {
    const wrapper = mountPanel({ items: [singleItem] });
    expect(wrapper.text()).toContain('Use originally available date');
  });

  it('hides "Use originally available date" for multi-select', () => {
    const wrapper = mountPanel({ items: multiItems });
    expect(wrapper.text()).not.toContain('Use originally available date');
  });

  it('shows cascade checkbox when shows are selected', () => {
    const wrapper = mountPanel({ items: [showItem] });
    expect(wrapper.text()).toContain('Apply to all episodes');
  });

  it('hides cascade checkbox for movies only', () => {
    const wrapper = mountPanel({ items: [singleItem] });
    expect(wrapper.text()).not.toContain('Apply to all episodes');
  });

  it('renders Added At and Originally Available At sections', () => {
    const wrapper = mountPanel();
    expect(wrapper.text()).toContain('Added At');
    expect(wrapper.text()).toContain('Originally Available At');
  });

  it('renders Apply button', () => {
    const wrapper = mountPanel();
    expect(wrapper.text()).toContain('Apply');
  });
});
