<script setup lang="ts">
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useLibraryStore } from '../stores/library.store.js';
import LibraryCard from '../components/library/LibraryCard.vue';
import ProgressSpinner from 'primevue/progressspinner';

const libraryStore = useLibraryStore();
const router = useRouter();

onMounted(() => {
  libraryStore.fetchLibraries();
});

function openLibrary(key: string) {
  router.push(`/libraries/${key}`);
}
</script>

<template>
  <div class="flex-1 p-8">
    <h1 class="text-2xl font-bold mb-6 text-gray-900">Libraries</h1>

    <div v-if="libraryStore.isLoading" class="flex justify-center py-12">
      <ProgressSpinner />
    </div>

    <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <LibraryCard
        v-for="lib in libraryStore.libraries"
        :key="lib.key"
        :library="lib"
        @click="openLibrary(lib.key)"
      />
    </div>

    <p v-if="!libraryStore.isLoading && libraryStore.libraries.length === 0" class="text-gray-500">
      No libraries found. Check your Plex server connection.
    </p>
  </div>
</template>
