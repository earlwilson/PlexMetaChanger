<script setup lang="ts">
import { useConfigStore } from '../../stores/config.store.js';

const configStore = useConfigStore();
</script>

<template>
  <header class="flex items-center justify-end px-6 py-3 border-b border-gray-200 bg-white">
    <div class="flex items-center gap-2 text-sm">
      <span
        class="w-2.5 h-2.5 rounded-full"
        :class="configStore.isConfigured ? 'bg-green-500' : 'bg-red-500'"
      />
      <span class="text-gray-500">
        {{ configStore.isConfigured ? 'Connected' : 'Not configured' }}
      </span>
    </div>
  </header>
</template>
