<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import Button from 'primevue/button';
import Divider from 'primevue/divider';
import Checkbox from 'primevue/checkbox';
import DatePicker from 'primevue/datepicker';
import DateTimeInput from './DateTimeInput.vue';
import DatePresets from './DatePresets.vue';
import { useAppToast } from '../../composables/useToast.js';
import { useConfigStore } from '../../stores/config.store.js';
import { updateItem, batchUpdate, getDownloadDate } from '../../api/items.api.js';
import type { PlexMediaItem } from '../../types/index.js';

const props = defineProps<{
  items: PlexMediaItem[];
  libraryType?: string;
}>();

const emit = defineEmits<{
  'updated': [];
}>();

const toast = useAppToast();
const configStore = useConfigStore();
const isLoading = ref(false);
const isLoadingDownloadDate = ref(false);
const downloadDatesApplied = ref(false);
const addedAtDate = ref<Date | null>(null);
const originallyAvailableAtDate = ref<Date | null>(null);
const cascadeToEpisodes = ref(true);
const usePerItemReleaseDate = ref(false);

const isSingle = computed(() => props.items.length === 1);
const title = computed(() => {
  if (props.items.length === 0) return '';
  if (isSingle.value) return props.items[0].title;
  return `${props.items.length} items selected`;
});

const hasShows = computed(() => props.items.some((i) => i.type === 'show'));

const sharedOriginallyAvailableAt = computed(() => {
  if (props.items.length === 0) return null;
  const first = props.items[0].originallyAvailableAt;
  if (!first) return null;
  return props.items.every((i) => i.originallyAvailableAt === first) ? first : null;
});

const hasAnyOriginallyAvailableAt = computed(() => {
  return props.items.some((i) => i.originallyAvailableAt);
});

const showDownloadDateButton = computed(() => {
  if (props.items.length === 0) return false;
  if (props.libraryType === 'movie' && configStore.radarrConfigured) return true;
  if (props.libraryType === 'show' && configStore.sonarrConfigured) return true;
  return false;
});

watch(() => props.items, (items) => {
  usePerItemReleaseDate.value = false;
  downloadDatesApplied.value = false;
  if (items.length === 0) {
    addedAtDate.value = null;
    originallyAvailableAtDate.value = null;
    return;
  }

  // Check if all items share the same addedAt
  const firstAddedAt = items[0].addedAt;
  const allSameAddedAt = items.every((i) => i.addedAt === firstAddedAt);
  addedAtDate.value = allSameAddedAt && firstAddedAt
    ? new Date(firstAddedAt * 1000)
    : null;

  // Check if all items share the same originallyAvailableAt
  const firstOAA = items[0].originallyAvailableAt;
  const allSameOAA = items.every((i) => i.originallyAvailableAt === firstOAA);
  originallyAvailableAtDate.value = allSameOAA && firstOAA
    ? new Date(firstOAA + 'T00:00:00')
    : null;
}, { immediate: true });

function useOriginallyAvailableDate() {
  if (sharedOriginallyAvailableAt.value) {
    addedAtDate.value = new Date(sharedOriginallyAvailableAt.value + 'T00:00:00');
    usePerItemReleaseDate.value = false;
    return;
  }

  // Toggle per-item mode for multi-select with different dates
  usePerItemReleaseDate.value = !usePerItemReleaseDate.value;
  if (usePerItemReleaseDate.value) {
    addedAtDate.value = null;
  }
}

async function useDownloadDate() {
  if (props.items.length === 0) return;
  isLoadingDownloadDate.value = true;
  try {
    if (isSingle.value) {
      const result = await getDownloadDate(props.items[0].ratingKey);
      if (result.found && result.timestamp) {
        addedAtDate.value = new Date(result.timestamp * 1000);
        usePerItemReleaseDate.value = false;
        toast.showSuccess(`Set to download date from ${result.source}`);
      } else {
        toast.showError(result.error || 'No download history found');
      }
    } else {
      let successCount = 0;
      let skipCount = 0;
      let failCount = 0;
      for (const item of props.items) {
        try {
          const result = await getDownloadDate(item.ratingKey);
          if (result.found && result.timestamp) {
            await updateItem(item.ratingKey, { addedAt: result.timestamp });
            successCount++;
          } else {
            skipCount++;
          }
        } catch {
          failCount++;
        }
      }
      if (failCount > 0) {
        toast.showError(`${failCount} item(s) failed to update`);
      }
      if (skipCount > 0) {
        toast.showInfo(`${skipCount} item(s) had no download history`);
      }
      if (successCount > 0) {
        toast.showSuccess(`Set download date for ${successCount} item(s)`);
        downloadDatesApplied.value = true;
        emit('updated');
      }
    }
  } catch (err: any) {
    toast.showError(err.response?.data?.error ?? 'Failed to fetch download date');
  } finally {
    isLoadingDownloadDate.value = false;
  }
}

function onAddedAtPreset(date: Date) {
  addedAtDate.value = date;
  usePerItemReleaseDate.value = false;
}

function onOriginallyAvailableAtPreset(date: Date) {
  originallyAvailableAtDate.value = date;
}

async function apply() {
  isLoading.value = true;
  try {
    // Per-item release date mode: set each item's addedAt to its own originallyAvailableAt
    if (usePerItemReleaseDate.value) {
      const itemsWithDate = props.items.filter((i) => i.originallyAvailableAt);
      let failCount = 0;
      for (const item of itemsWithDate) {
        const addedAt = Math.floor(new Date(item.originallyAvailableAt + 'T00:00:00').getTime() / 1000);
        try {
          await updateItem(item.ratingKey, { addedAt });
        } catch {
          failCount++;
        }
      }
      if (failCount > 0) {
        toast.showError(`${failCount} item(s) failed to update`);
      } else {
        toast.showSuccess(`Set Added At from release date for ${itemsWithDate.length} item(s)`);
      }
      emit('updated');
      return;
    }

    const addedAt = addedAtDate.value
      ? Math.floor(addedAtDate.value.getTime() / 1000)
      : undefined;
    const originallyAvailableAt = originallyAvailableAtDate.value
      ? originallyAvailableAtDate.value.toISOString().split('T')[0]
      : undefined;

    if (!addedAt && !originallyAvailableAt) {
      toast.showError('Please set at least one date field');
      return;
    }

    if (isSingle.value) {
      await updateItem(props.items[0].ratingKey, { addedAt, originallyAvailableAt });
    } else {
      const result = await batchUpdate({
        ratingKeys: props.items.map((i) => i.ratingKey),
        addedAt,
        originallyAvailableAt,
        cascadeToEpisodes: hasShows.value ? cascadeToEpisodes.value : undefined,
      });

      if (result.failed.length > 0) {
        toast.showError(`${result.failed.length} item(s) failed to update`);
      }
    }

    toast.showSuccess('Dates updated successfully');
    emit('updated');
  } catch (err: any) {
    toast.showError(err.response?.data?.error ?? 'Failed to update dates');
  } finally {
    isLoading.value = false;
  }
}
</script>

<template>
  <aside class="w-[380px] shrink-0 border-l border-gray-200 bg-white overflow-y-auto sticky top-0 h-screen">
    <div class="p-5 border-b border-gray-200">
      <h2 class="text-lg font-semibold text-gray-900">Edit Dates</h2>
      <p class="text-sm text-gray-500 mt-1">{{ title || 'Select items to edit' }}</p>
    </div>

    <div v-if="items.length === 0" class="p-5 text-sm text-gray-400 text-center mt-8">
      <i class="pi pi-calendar text-3xl mb-3 block" />
      <p>Select items from the table to edit their dates.</p>
    </div>

    <div v-else class="p-5 flex flex-col gap-6">
      <!-- Added At -->
      <div>
        <h3 class="text-sm font-semibold mb-3 text-gray-700">Added At</h3>
        <div :class="{ 'opacity-40 pointer-events-none': usePerItemReleaseDate }">
          <DateTimeInput v-model="addedAtDate" />
          <div class="mt-3">
            <DatePresets @select="onAddedAtPreset" />
          </div>
        </div>
        <div v-if="usePerItemReleaseDate" class="mt-2 text-xs text-gray-500 italic">
          Each item will use its own release date
        </div>
        <Button
          v-if="hasAnyOriginallyAvailableAt"
          label="Use originally available date"
          icon="pi pi-copy"
          size="small"
          :text="!usePerItemReleaseDate"
          :severity="usePerItemReleaseDate ? 'primary' : undefined"
          :outlined="usePerItemReleaseDate"
          class="mt-2"
          @click="useOriginallyAvailableDate"
        />
        <Button
          v-if="showDownloadDateButton"
          label="Use download date"
          icon="pi pi-download"
          size="small"
          text
          class="mt-2"
          :loading="isLoadingDownloadDate"
          @click="useDownloadDate"
        />
      </div>

      <Divider />

      <!-- Originally Available At -->
      <div>
        <h3 class="text-sm font-semibold mb-3 text-gray-700">Originally Available At</h3>
        <DatePicker
          v-model="originallyAvailableAtDate"
          date-format="yy-mm-dd"
          show-icon
          class="w-full"
        />
        <div class="mt-3">
          <DatePresets @select="onOriginallyAvailableAtPreset" />
        </div>
      </div>

      <!-- Cascade option for shows -->
      <div v-if="hasShows" class="flex items-center gap-2">
        <Checkbox v-model="cascadeToEpisodes" :binary="true" input-id="cascade" />
        <label for="cascade" class="text-sm">Apply to all episodes</label>
      </div>

      <Divider />

      <!-- Actions -->
      <div class="flex gap-3">
        <Button
          label="Apply"
          icon="pi pi-check"
          :loading="isLoading"
          :disabled="items.length === 0 || downloadDatesApplied"
          @click="apply"
        />
        <small v-if="downloadDatesApplied" class="text-xs text-gray-500">
          Download dates already applied individually
        </small>
      </div>
    </div>
  </aside>
</template>
