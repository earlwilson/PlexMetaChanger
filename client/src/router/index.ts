import { createRouter, createWebHistory } from 'vue-router';
import { useConfigStore } from '../stores/config.store.js';

const routes = [
  {
    path: '/',
    redirect: '/libraries',
  },
  {
    path: '/settings',
    name: 'settings',
    component: () => import('../views/SettingsView.vue'),
  },
  {
    path: '/libraries',
    name: 'libraries',
    component: () => import('../views/LibraryListView.vue'),
  },
  {
    path: '/libraries/:id',
    name: 'library-detail',
    component: () => import('../views/LibraryDetailView.vue'),
    props: true,
  },
  {
    path: '/labels',
    name: 'labels',
    component: () => import('../views/LabelManagerView.vue'),
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach(async (to) => {
  if (to.name === 'settings') return true;

  const configStore = useConfigStore();
  if (!configStore.hasLoaded) {
    await configStore.fetchConfig();
  }
  if (!configStore.isConfigured) {
    return { name: 'settings' };
  }
  return true;
});
