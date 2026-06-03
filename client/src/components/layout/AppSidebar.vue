<script setup lang="ts">
import { useRoute } from 'vue-router';
import { computed } from 'vue';

const route = useRoute();

const navItems = [
  { label: 'Libraries', icon: 'pi pi-folder', to: '/libraries' },
  { label: 'Labels', icon: 'pi pi-tag', to: '/labels' },
  { label: 'Settings', icon: 'pi pi-cog', to: '/settings' },
];

const isActive = (path: string) => computed(() => route.path.startsWith(path));
</script>

<template>
  <aside class="w-60 bg-gray-900 text-white flex flex-col sticky top-0 h-screen overflow-y-auto">
    <div class="p-5 border-b border-gray-700">
      <h2 class="text-lg font-bold tracking-tight">PlexMetaChanger</h2>
      <p class="text-xs text-gray-400 mt-1">Media Date Manager</p>
    </div>

    <nav class="flex-1 py-4">
      <router-link
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        class="flex items-center gap-3 px-5 py-3 text-sm transition-colors"
        :class="isActive(item.to).value
          ? 'bg-gray-700 text-white border-l-3 border-blue-400'
          : 'text-gray-300 hover:bg-gray-800 hover:text-white border-l-3 border-transparent'"
      >
        <i :class="item.icon" />
        <span>{{ item.label }}</span>
      </router-link>
    </nav>
  </aside>
</template>
