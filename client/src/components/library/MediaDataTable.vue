<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import Checkbox from 'primevue/checkbox';
import InputText from 'primevue/inputtext';
import Select from 'primevue/select';
import ProgressSpinner from 'primevue/progressspinner';
import type { PlexMediaItem } from '../../types/index.js';
import { PAGE_SIZE_OPTIONS } from '../../composables/usePagination.js';

const props = defineProps<{
  items: PlexMediaItem[];
  totalRecords: number;
  loading: boolean;
  page: number;
  pageSize: number;
  sortField: string;
  sortOrder: 'asc' | 'desc';
}>();

const emit = defineEmits<{
  pageChange: [page: number, size: number];
  sortChange: [field: string, order: 'asc' | 'desc'];
  search: [query: string];
  select: [items: PlexMediaItem[]];
  rowClick: [item: PlexMediaItem];
}>();

const selectedKeys = ref<Record<string, true>>({});
const lastClickedIndex = ref<number | null>(null);
const searchInput = ref('');
let debounceTimer: ReturnType<typeof setTimeout>;

const currentPageSize = ref(props.pageSize);

const totalPages = computed(() => Math.max(1, Math.ceil(props.totalRecords / props.pageSize)));

const allSelected = computed(() => {
  return props.items.length > 0 && props.items.every((i) => i.ratingKey in selectedKeys.value);
});

function isSelected(item: PlexMediaItem) {
  return item.ratingKey in selectedKeys.value;
}

function emitSelection() {
  emit('select', props.items.filter((i) => i.ratingKey in selectedKeys.value));
}

function onCheckboxClick(event: MouseEvent, item: PlexMediaItem, index: number) {
  const newKeys = { ...selectedKeys.value };

  if (event.shiftKey && lastClickedIndex.value !== null) {
    const start = Math.min(lastClickedIndex.value, index);
    const end = Math.max(lastClickedIndex.value, index);
    for (let i = start; i <= end; i++) {
      newKeys[props.items[i].ratingKey] = true;
    }
  } else {
    if (item.ratingKey in newKeys) {
      delete newKeys[item.ratingKey];
    } else {
      newKeys[item.ratingKey] = true;
    }
  }

  selectedKeys.value = newKeys;
  lastClickedIndex.value = index;
  emitSelection();
}

function toggleAll() {
  if (allSelected.value) {
    selectedKeys.value = {};
  } else {
    const keys: Record<string, true> = {};
    for (const item of props.items) {
      keys[item.ratingKey] = true;
    }
    selectedKeys.value = keys;
  }
  lastClickedIndex.value = null;
  emitSelection();
}

function onSort(field: string) {
  if (props.sortField === field) {
    emit('sortChange', field, props.sortOrder === 'asc' ? 'desc' : 'asc');
  } else {
    emit('sortChange', field, 'asc');
  }
}

function sortIcon(field: string) {
  if (props.sortField !== field) return 'pi pi-sort-alt';
  return props.sortOrder === 'asc' ? 'pi pi-sort-amount-up-alt' : 'pi pi-sort-amount-down';
}

function goToPage(p: number) {
  if (p < 0 || p >= totalPages.value) return;
  emit('pageChange', p, props.pageSize);
}

function onSearchInput() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    emit('search', searchInput.value);
  }, 300);
}

function clearSearch() {
  searchInput.value = '';
  clearTimeout(debounceTimer);
  emit('search', '');
}

function onPageSizeChange() {
  emit('pageChange', 0, currentPageSize.value);
}

function onRowClick(event: MouseEvent, item: PlexMediaItem) {
  const target = event.target as HTMLElement;
  if (target.closest('[data-checkbox-col]')) return;
  emit('rowClick', item);
}

function formatDate(timestamp: number): string {
  if (!timestamp) return '-';
  return new Date(timestamp * 1000).toLocaleDateString();
}

function formatDateTime(timestamp: number): string {
  if (!timestamp) return '-';
  return new Date(timestamp * 1000).toLocaleString();
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex items-center gap-4">
      <div class="flex-1 relative">
        <InputText
          v-model="searchInput"
          placeholder="Search by title..."
          class="w-full pr-8"
          @input="onSearchInput"
        />
        <button
          v-if="searchInput"
          class="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
          @click="clearSearch"
        >
          <i class="pi pi-times" />
        </button>
      </div>
      <div class="flex items-center gap-2">
        <label class="text-sm text-gray-500">Per page:</label>
        <Select
          v-model="currentPageSize"
          :options="PAGE_SIZE_OPTIONS"
          option-label="label"
          option-value="value"
          class="w-24"
          @change="onPageSizeChange"
        />
      </div>
    </div>

    <div class="relative overflow-x-auto rounded-lg border border-gray-200">
      <div v-if="loading" class="absolute inset-0 bg-white/70 z-10 flex items-center justify-center">
        <ProgressSpinner style="width: 40px; height: 40px" />
      </div>

      <table class="w-full text-sm text-left select-none">
        <thead class="text-xs text-gray-700 uppercase bg-gray-50 border-b border-gray-200">
          <tr>
            <th class="w-12 px-3 py-3">
              <div class="flex justify-center cursor-pointer" @click="toggleAll">
                <Checkbox :model-value="allSelected" :binary="true" class="pointer-events-none" />
              </div>
            </th>
            <th class="px-4 py-3 cursor-pointer hover:bg-gray-100" @click="onSort('titleSort')">
              <span class="inline-flex items-center gap-1">Title <i :class="sortIcon('titleSort')" class="text-xs" /></span>
            </th>
            <th class="px-4 py-3 w-[100px]">Type</th>
            <th class="px-4 py-3 w-[180px] cursor-pointer hover:bg-gray-100" @click="onSort('addedAt')">
              <span class="inline-flex items-center gap-1">Added At <i :class="sortIcon('addedAt')" class="text-xs" /></span>
            </th>
            <th class="px-4 py-3 w-[140px] cursor-pointer hover:bg-gray-100" @click="onSort('originallyAvailableAt')">
              <span class="inline-flex items-center gap-1">Release Date <i :class="sortIcon('originallyAvailableAt')" class="text-xs" /></span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(item, index) in items"
            :key="item.ratingKey"
            class="border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
            :class="{ 'bg-gray-50/50': index % 2 === 1 }"
            @click="onRowClick($event, item)"
          >
            <td class="px-3 py-2" data-checkbox-col>
              <div class="flex justify-center cursor-pointer" @click.stop="(e: MouseEvent) => onCheckboxClick(e, item, index)">
                <Checkbox :model-value="isSelected(item)" :binary="true" class="pointer-events-none" />
              </div>
            </td>
            <td class="px-4 py-2">
              <div class="flex items-center gap-2">
                <i v-if="item.type === 'show'" class="pi pi-chevron-right text-gray-400 text-xs" />
                <span>{{ item.title }}</span>
                <span v-if="item.year" class="text-gray-400 text-sm">({{ item.year }})</span>
              </div>
            </td>
            <td class="px-4 py-2 capitalize">{{ item.type }}</td>
            <td class="px-4 py-2">{{ formatDateTime(item.addedAt) }}</td>
            <td class="px-4 py-2">{{ item.originallyAvailableAt || '-' }}</td>
          </tr>
          <tr v-if="items.length === 0 && !loading">
            <td colspan="5" class="px-4 py-8 text-center text-gray-400">No items found.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div v-if="totalRecords > 0" class="flex items-center justify-between text-sm text-gray-600">
      <span>
        Showing {{ page * pageSize + 1 }}–{{ Math.min((page + 1) * pageSize, totalRecords) }} of {{ totalRecords }}
      </span>
      <div class="flex items-center gap-1">
        <button
          class="px-2 py-1 rounded hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
          :disabled="page === 0"
          @click="goToPage(0)"
        >
          <i class="pi pi-angle-double-left text-xs" />
        </button>
        <button
          class="px-2 py-1 rounded hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
          :disabled="page === 0"
          @click="goToPage(page - 1)"
        >
          <i class="pi pi-angle-left text-xs" />
        </button>
        <span class="px-3 py-1">Page {{ page + 1 }} of {{ totalPages }}</span>
        <button
          class="px-2 py-1 rounded hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
          :disabled="page >= totalPages - 1"
          @click="goToPage(page + 1)"
        >
          <i class="pi pi-angle-right text-xs" />
        </button>
        <button
          class="px-2 py-1 rounded hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
          :disabled="page >= totalPages - 1"
          @click="goToPage(totalPages - 1)"
        >
          <i class="pi pi-angle-double-right text-xs" />
        </button>
      </div>
    </div>
  </div>
</template>
