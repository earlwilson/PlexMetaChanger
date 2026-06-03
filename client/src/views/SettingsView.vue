<script setup lang="ts">
import { ref } from 'vue';
import { useConfigStore } from '../stores/config.store.js';
import { useAppToast } from '../composables/useToast.js';
import { useRouter } from 'vue-router';
import ConnectionForm from '../components/settings/ConnectionForm.vue';
import ArrConnectionForm from '../components/settings/ArrConnectionForm.vue';
import Card from 'primevue/card';

const configStore = useConfigStore();
const toast = useAppToast();
const router = useRouter();

const plexLoading = ref(false);
const plexError = ref('');
const sonarrLoading = ref(false);
const sonarrError = ref('');
const radarrLoading = ref(false);
const radarrError = ref('');

async function handlePlexSubmit(url: string, token: string) {
  plexLoading.value = true;
  plexError.value = '';
  try {
    await configStore.saveConfig({ plexUrl: url, plexToken: token });
    toast.showSuccess('Connected to Plex server successfully');
    router.push('/libraries');
  } catch (err: any) {
    plexError.value = err.response?.data?.error ?? 'Failed to save config';
  } finally {
    plexLoading.value = false;
  }
}

async function handleSonarrSubmit(url: string, apiKey: string) {
  sonarrLoading.value = true;
  sonarrError.value = '';
  try {
    await configStore.saveConfig({ sonarr: { url, apiKey } });
    toast.showSuccess('Connected to Sonarr successfully');
  } catch (err: any) {
    sonarrError.value = err.response?.data?.error ?? 'Failed to save Sonarr config';
  } finally {
    sonarrLoading.value = false;
  }
}

async function handleSonarrClear() {
  sonarrLoading.value = true;
  sonarrError.value = '';
  try {
    await configStore.saveConfig({ sonarr: null });
    toast.showSuccess('Sonarr configuration removed');
  } catch (err: any) {
    sonarrError.value = err.response?.data?.error ?? 'Failed to remove Sonarr config';
  } finally {
    sonarrLoading.value = false;
  }
}

async function handleRadarrSubmit(url: string, apiKey: string) {
  radarrLoading.value = true;
  radarrError.value = '';
  try {
    await configStore.saveConfig({ radarr: { url, apiKey } });
    toast.showSuccess('Connected to Radarr successfully');
  } catch (err: any) {
    radarrError.value = err.response?.data?.error ?? 'Failed to save Radarr config';
  } finally {
    radarrLoading.value = false;
  }
}

async function handleRadarrClear() {
  radarrLoading.value = true;
  radarrError.value = '';
  try {
    await configStore.saveConfig({ radarr: null });
    toast.showSuccess('Radarr configuration removed');
  } catch (err: any) {
    radarrError.value = err.response?.data?.error ?? 'Failed to remove Radarr config';
  } finally {
    radarrLoading.value = false;
  }
}
</script>

<template>
  <div class="flex-1 p-8">
    <h1 class="text-2xl font-bold mb-2 text-gray-900">Settings</h1>
    <p class="text-gray-500 mb-6">Configure your server connections</p>

    <div class="flex flex-col gap-6">
      <Card>
        <template #title>Plex Server Connection</template>
        <template #content>
          <div v-if="configStore.isConfigured" class="mb-4 flex items-center gap-2 text-green-600">
            <i class="pi pi-check-circle"></i>
            <span>Connected to {{ configStore.plexUrl }}</span>
          </div>
          <ConnectionForm
            :initial-url="configStore.plexUrl"
            :initial-token="configStore.plexToken"
            :loading="plexLoading"
            :error="plexError"
            @submit="handlePlexSubmit"
          />
        </template>
      </Card>

      <Card>
        <template #title>Radarr (Movies)</template>
        <template #subtitle>Optional — enables setting Added At from Radarr download history</template>
        <template #content>
          <div v-if="configStore.radarrConfigured" class="mb-4 flex items-center gap-2 text-green-600">
            <i class="pi pi-check-circle"></i>
            <span>Connected to {{ configStore.radarrUrl }}</span>
          </div>
          <ArrConnectionForm
            service="Radarr"
            :initial-url="configStore.radarrUrl"
            :initial-api-key="configStore.radarrApiKey"
            :loading="radarrLoading"
            :error="radarrError"
            :configured="configStore.radarrConfigured"
            @submit="handleRadarrSubmit"
            @clear="handleRadarrClear"
          />
        </template>
      </Card>

      <Card>
        <template #title>Sonarr (TV Shows)</template>
        <template #subtitle>Optional — enables setting Added At from Sonarr download history</template>
        <template #content>
          <div v-if="configStore.sonarrConfigured" class="mb-4 flex items-center gap-2 text-green-600">
            <i class="pi pi-check-circle"></i>
            <span>Connected to {{ configStore.sonarrUrl }}</span>
          </div>
          <ArrConnectionForm
            service="Sonarr"
            :initial-url="configStore.sonarrUrl"
            :initial-api-key="configStore.sonarrApiKey"
            :loading="sonarrLoading"
            :error="sonarrError"
            :configured="configStore.sonarrConfigured"
            @submit="handleSonarrSubmit"
            @clear="handleSonarrClear"
          />
        </template>
      </Card>
    </div>
  </div>
</template>
