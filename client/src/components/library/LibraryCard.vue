<script setup lang="ts">
import Card from 'primevue/card';
import Tag from 'primevue/tag';
import type { PlexLibrary } from '../../types/index.js';

defineProps<{
  library: PlexLibrary;
}>();

defineEmits<{
  click: [];
}>();

const typeLabels: Record<string, string> = {
  movie: 'Movies',
  show: 'TV Shows',
  artist: 'Music',
  photo: 'Photos',
};

const typeIcons: Record<string, string> = {
  movie: 'pi pi-video',
  show: 'pi pi-desktop',
  artist: 'pi pi-headphones',
  photo: 'pi pi-image',
};
</script>

<template>
  <Card
    class="cursor-pointer hover:shadow-lg transition-shadow"
    @click="$emit('click')"
  >
    <template #title>
      <div class="flex items-center gap-2">
        <i :class="typeIcons[library.type] || 'pi pi-folder'" />
        <span>{{ library.title }}</span>
      </div>
    </template>
    <template #content>
      <Tag :value="typeLabels[library.type] || library.type" severity="info" />
    </template>
  </Card>
</template>
