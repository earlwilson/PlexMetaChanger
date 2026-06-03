<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { useLibraryStore } from '../stores/library.store.js';
import { getChildren } from '../api/items.api.js';
import MediaDataTable from '../components/library/MediaDataTable.vue';
import TvShowBreadcrumb, { type BreadcrumbItem } from '../components/library/TvShowBreadcrumb.vue';
import DateEditDrawer from '../components/items/DateEditDrawer.vue';
import Button from 'primevue/button';
import { useRouter } from 'vue-router';
import type { PlexMediaItem } from '../types/index.js';

const props = defineProps<{ id: string }>();
const libraryStore = useLibraryStore();
const router = useRouter();

const selectedItems = ref<PlexMediaItem[]>([]);

// Hierarchy navigation
const breadcrumbs = ref<BreadcrumbItem[]>([]);
const hierarchyItems = ref<PlexMediaItem[]>([]);
const hierarchyLoading = ref(false);
const isInHierarchy = ref(false);

onMounted(() => {
  loadItems();
  if (libraryStore.libraries.length === 0) {
    libraryStore.fetchLibraries();
  }
});

watch(() => props.id, () => {
  libraryStore.reset();
  resetHierarchy();
  loadItems();
});

function loadItems() {
  libraryStore.fetchItems(props.id);
}

function resetHierarchy() {
  breadcrumbs.value = [];
  hierarchyItems.value = [];
  isInHierarchy.value = false;
}

function onPageChange(page: number, size: number) {
  libraryStore.setPageSize(size);
  libraryStore.setPage(page);
  loadItems();
}

function onSortChange(field: string, order: 'asc' | 'desc') {
  libraryStore.setSort(field, order);
  loadItems();
}

function onSearch(query: string) {
  libraryStore.setSearch(query);
  loadItems();
}

function onSelect(items: PlexMediaItem[]) {
  selectedItems.value = items;
}

function onUpdated() {
  selectedItems.value = [];
  if (isInHierarchy.value && breadcrumbs.value.length > 0) {
    const last = breadcrumbs.value[breadcrumbs.value.length - 1];
    if (last.ratingKey) {
      getChildren(last.ratingKey).then((c) => { hierarchyItems.value = c; });
    }
  } else {
    loadItems();
  }
}

async function onRowClick(item: PlexMediaItem) {
  if (item.type === 'show' || item.type === 'season') {
    hierarchyLoading.value = true;
    isInHierarchy.value = true;
    try {
      const children = await getChildren(item.ratingKey);
      hierarchyItems.value = children;

      if (item.type === 'show') {
        breadcrumbs.value = [{ label: item.title, ratingKey: item.ratingKey }];
      } else if (item.type === 'season') {
        breadcrumbs.value.push({ label: item.title, ratingKey: item.ratingKey });
      }
    } finally {
      hierarchyLoading.value = false;
    }
  }
}

async function onBreadcrumbNavigate(index: number) {
  if (index < 0) {
    resetHierarchy();
    return;
  }

  breadcrumbs.value = breadcrumbs.value.slice(0, index + 1);
  const target = breadcrumbs.value[index];
  if (target.ratingKey) {
    hierarchyLoading.value = true;
    try {
      hierarchyItems.value = await getChildren(target.ratingKey);
    } finally {
      hierarchyLoading.value = false;
    }
  }
}

function goBackToLibrary() {
  if (isInHierarchy.value) {
    if (breadcrumbs.value.length > 1) {
      onBreadcrumbNavigate(breadcrumbs.value.length - 2);
    } else {
      resetHierarchy();
    }
  } else {
    router.push('/libraries');
  }
}

const displayItems = ref<PlexMediaItem[]>([]);

watch([() => libraryStore.items, hierarchyItems, isInHierarchy], () => {
  displayItems.value = isInHierarchy.value ? hierarchyItems.value : libraryStore.items;
}, { immediate: true });
</script>

<template>
  <div class="flex-1 flex min-h-0">
    <div class="flex-1 p-8 overflow-y-auto">
      <div class="flex items-center gap-4 mb-4">
        <Button icon="pi pi-arrow-left" text rounded @click="goBackToLibrary" />
        <h1 class="text-2xl font-bold text-gray-900">
          {{ libraryStore.currentLibrary?.title || 'Library' }}
        </h1>
      </div>

      <TvShowBreadcrumb
        v-if="isInHierarchy && breadcrumbs.length > 0"
        :items="breadcrumbs"
        class="mb-4"
        @navigate="onBreadcrumbNavigate"
      />

      <div class="mb-4 p-3 bg-blue-50 rounded-lg">
        <span class="text-sm font-medium">{{ selectedItems.length > 0 ? `${selectedItems.length} item(s) selected` : 'No items selected' }}</span>
      </div>

      <MediaDataTable
        :items="displayItems"
        :total-records="isInHierarchy ? hierarchyItems.length : libraryStore.totalSize"
        :loading="isInHierarchy ? hierarchyLoading : libraryStore.isLoading"
        :page="isInHierarchy ? 0 : libraryStore.currentPage"
        :page-size="isInHierarchy ? 1000 : libraryStore.pageSize"
        :sort-field="libraryStore.sortField"
        :sort-order="libraryStore.sortOrder"
        @page-change="onPageChange"
        @sort-change="onSortChange"
        @search="onSearch"
        @select="onSelect"
        @row-click="onRowClick"
      />
    </div>

    <DateEditDrawer
      :items="selectedItems"
      :library-type="libraryStore.currentLibrary?.type ?? ''"
      @updated="onUpdated"
    />
  </div>
</template>
