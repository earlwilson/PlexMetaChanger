<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router';
import { computed } from 'vue';
import Toast from 'primevue/toast';
import AppSidebar from './components/layout/AppSidebar.vue';
import AppTopbar from './components/layout/AppTopbar.vue';
import { useConfigStore } from './stores/config.store.js';

const route = useRoute();
const configStore = useConfigStore();

const showLayout = computed(() => {
  return configStore.isConfigured || route.name !== 'settings';
});
</script>

<template>
  <div class="flex min-h-screen bg-gray-50">
    <Toast />
    <AppSidebar v-if="showLayout" />
    <div class="flex-1 flex flex-col">
      <AppTopbar v-if="showLayout" />
      <RouterView />
    </div>
  </div>
</template>
