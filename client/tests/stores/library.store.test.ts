import { describe, it, expect, vi, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useLibraryStore } from '../../src/stores/library.store.js';

vi.mock('../../src/api/libraries.api.js', () => ({
  getLibraries: vi.fn(),
  getLibraryItems: vi.fn(),
}));

import { getLibraries, getLibraryItems } from '../../src/api/libraries.api.js';

describe('Library Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  describe('fetchLibraries', () => {
    it('populates libraries array', async () => {
      vi.mocked(getLibraries).mockResolvedValue([
        { key: '1', title: 'Movies', type: 'movie', agent: 'plex' },
      ]);

      const store = useLibraryStore();
      await store.fetchLibraries();

      expect(store.libraries).toHaveLength(1);
      expect(store.libraries[0].title).toBe('Movies');
    });
  });

  describe('fetchItems', () => {
    it('populates items with pagination state', async () => {
      vi.mocked(getLibraryItems).mockResolvedValue({
        items: [{ ratingKey: '1', title: 'Test', type: 'movie', addedAt: 100 } as any],
        totalSize: 100,
        offset: 0,
        size: 25,
      });

      const store = useLibraryStore();
      await store.fetchItems('1');

      expect(store.items).toHaveLength(1);
      expect(store.totalSize).toBe(100);
      expect(store.currentLibraryId).toBe('1');
    });

    it('passes sort and search params to API', async () => {
      vi.mocked(getLibraryItems).mockResolvedValue({
        items: [],
        totalSize: 0,
        offset: 0,
        size: 25,
      });

      const store = useLibraryStore();
      store.setSort('addedAt', 'desc');
      store.setSearch('Matrix');
      await store.fetchItems('1');

      expect(getLibraryItems).toHaveBeenCalledWith('1', {
        start: 0,
        size: 25,
        sort: 'addedAt:desc',
        search: 'Matrix',
      });
    });
  });

  describe('pagination', () => {
    it('setPage updates currentPage', () => {
      const store = useLibraryStore();
      store.setPage(3);
      expect(store.currentPage).toBe(3);
    });

    it('setPageSize resets page to 0', () => {
      const store = useLibraryStore();
      store.setPage(5);
      store.setPageSize(50);
      expect(store.pageSize).toBe(50);
      expect(store.currentPage).toBe(0);
    });
  });

  describe('reset', () => {
    it('clears all state', () => {
      const store = useLibraryStore();
      store.setPage(5);
      store.setSearch('test');
      store.reset();

      expect(store.currentPage).toBe(0);
      expect(store.searchQuery).toBe('');
      expect(store.items).toEqual([]);
    });
  });
});
