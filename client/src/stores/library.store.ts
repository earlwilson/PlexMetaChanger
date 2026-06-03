import { defineStore } from 'pinia';
import { ref, computed, watch } from 'vue';
import { getLibraries, getLibraryItems } from '../api/libraries.api.js';
import type { PlexLibrary, PlexMediaItem } from '../types/index.js';

function loadTablePrefs() {
  try {
    const raw = localStorage.getItem('pmc-table-prefs');
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

function saveTablePrefs(prefs: { sortField: string; sortOrder: string; pageSize: number }) {
  try {
    localStorage.setItem('pmc-table-prefs', JSON.stringify(prefs));
  } catch {}
}

export const useLibraryStore = defineStore('library', () => {
  const saved = loadTablePrefs();
  const libraries = ref<PlexLibrary[]>([]);
  const items = ref<PlexMediaItem[]>([]);
  const totalSize = ref(0);
  const currentPage = ref(0);
  const pageSize = ref(saved?.pageSize ?? 25);
  const sortField = ref(saved?.sortField ?? 'titleSort');
  const sortOrder = ref<'asc' | 'desc'>(saved?.sortOrder ?? 'asc');
  const searchQuery = ref('');
  const isLoading = ref(false);
  const currentLibraryId = ref<string | null>(null);

  watch([sortField, sortOrder, pageSize], () => {
    saveTablePrefs({ sortField: sortField.value, sortOrder: sortOrder.value, pageSize: pageSize.value });
  });

  const currentLibrary = computed(() =>
    libraries.value.find((l) => l.key === currentLibraryId.value),
  );

  const sortString = computed(() => {
    const dir = sortOrder.value === 'desc' ? ':desc' : '';
    return `${sortField.value}${dir}`;
  });

  async function fetchLibraries() {
    isLoading.value = true;
    try {
      libraries.value = await getLibraries();
    } finally {
      isLoading.value = false;
    }
  }

  async function fetchItems(libraryId: string) {
    isLoading.value = true;
    currentLibraryId.value = libraryId;
    try {
      const result = await getLibraryItems(libraryId, {
        start: currentPage.value * pageSize.value,
        size: pageSize.value,
        sort: sortString.value,
        search: searchQuery.value || undefined,
      });
      items.value = result.items;
      totalSize.value = result.totalSize;
    } finally {
      isLoading.value = false;
    }
  }

  function setPage(page: number) {
    currentPage.value = page;
  }

  function setPageSize(size: number) {
    pageSize.value = size;
    currentPage.value = 0;
  }

  function setSort(field: string, order: 'asc' | 'desc') {
    sortField.value = field;
    sortOrder.value = order;
    currentPage.value = 0;
  }

  function setSearch(query: string) {
    searchQuery.value = query;
    currentPage.value = 0;
  }

  function reset() {
    const prefs = loadTablePrefs();
    items.value = [];
    totalSize.value = 0;
    currentPage.value = 0;
    searchQuery.value = '';
    sortField.value = prefs?.sortField ?? 'titleSort';
    sortOrder.value = prefs?.sortOrder ?? 'asc';
    currentLibraryId.value = null;
  }

  return {
    libraries,
    items,
    totalSize,
    currentPage,
    pageSize,
    sortField,
    sortOrder,
    searchQuery,
    isLoading,
    currentLibraryId,
    currentLibrary,
    fetchLibraries,
    fetchItems,
    setPage,
    setPageSize,
    setSort,
    setSearch,
    reset,
  };
});
