import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { getConfig, updateConfig } from '../api/config.api.js';
import type { UpdateConfigRequest } from '../api/config.api.js';

export const useConfigStore = defineStore('config', () => {
  const plexUrl = ref('');
  const plexToken = ref('');
  const isConfigured = ref(false);
  const isLoading = ref(false);
  const error = ref('');
  const loaded = ref(false);

  const sonarrUrl = ref('');
  const sonarrApiKey = ref('');
  const sonarrConfigured = ref(false);

  const radarrUrl = ref('');
  const radarrApiKey = ref('');
  const radarrConfigured = ref(false);

  const hasLoaded = computed(() => loaded.value);

  async function fetchConfig() {
    isLoading.value = true;
    error.value = '';
    try {
      const config = await getConfig();
      isConfigured.value = config.configured;
      plexUrl.value = config.plexUrl ?? '';
      plexToken.value = config.plexToken ?? '';

      if (config.sonarr) {
        sonarrUrl.value = config.sonarr.url;
        sonarrApiKey.value = config.sonarr.apiKey;
        sonarrConfigured.value = true;
      } else {
        sonarrUrl.value = '';
        sonarrApiKey.value = '';
        sonarrConfigured.value = false;
      }

      if (config.radarr) {
        radarrUrl.value = config.radarr.url;
        radarrApiKey.value = config.radarr.apiKey;
        radarrConfigured.value = true;
      } else {
        radarrUrl.value = '';
        radarrApiKey.value = '';
        radarrConfigured.value = false;
      }

      loaded.value = true;
    } catch (err: any) {
      error.value = err.response?.data?.error ?? 'Failed to load config';
    } finally {
      isLoading.value = false;
    }
  }

  async function saveConfig(req: UpdateConfigRequest) {
    isLoading.value = true;
    error.value = '';
    try {
      await updateConfig(req);
      isConfigured.value = true;

      if (req.plexUrl !== undefined) {
        plexUrl.value = req.plexUrl;
      }
      if (req.plexToken !== undefined) {
        plexToken.value = '****' + req.plexToken.slice(-4);
      }

      if (req.sonarr) {
        sonarrUrl.value = req.sonarr.url;
        sonarrApiKey.value = req.sonarr.apiKey;
        sonarrConfigured.value = true;
      } else if (req.sonarr === null) {
        sonarrUrl.value = '';
        sonarrApiKey.value = '';
        sonarrConfigured.value = false;
      }

      if (req.radarr) {
        radarrUrl.value = req.radarr.url;
        radarrApiKey.value = req.radarr.apiKey;
        radarrConfigured.value = true;
      } else if (req.radarr === null) {
        radarrUrl.value = '';
        radarrApiKey.value = '';
        radarrConfigured.value = false;
      }

      loaded.value = true;
    } catch (err: any) {
      error.value = err.response?.data?.error ?? 'Failed to save config';
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  return {
    plexUrl,
    plexToken,
    isConfigured,
    isLoading,
    error,
    hasLoaded,
    sonarrUrl,
    sonarrApiKey,
    sonarrConfigured,
    radarrUrl,
    radarrApiKey,
    radarrConfigured,
    fetchConfig,
    saveConfig,
  };
});
