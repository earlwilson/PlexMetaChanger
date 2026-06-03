import { describe, it, expect, vi, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useConfigStore } from '../../src/stores/config.store.js';

vi.mock('../../src/api/config.api.js', () => ({
  getConfig: vi.fn(),
  updateConfig: vi.fn(),
}));

import { getConfig, updateConfig } from '../../src/api/config.api.js';

describe('Config Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  describe('fetchConfig', () => {
    it('sets isConfigured to true when config exists', async () => {
      vi.mocked(getConfig).mockResolvedValue({
        configured: true,
        plexUrl: 'http://localhost:32400',
        plexToken: '****n123',
      });

      const store = useConfigStore();
      await store.fetchConfig();

      expect(store.isConfigured).toBe(true);
      expect(store.plexUrl).toBe('http://localhost:32400');
      expect(store.hasLoaded).toBe(true);
    });

    it('sets isConfigured to false when no config exists', async () => {
      vi.mocked(getConfig).mockResolvedValue({ configured: false });

      const store = useConfigStore();
      await store.fetchConfig();

      expect(store.isConfigured).toBe(false);
      expect(store.hasLoaded).toBe(true);
    });

    it('sets error on failure', async () => {
      vi.mocked(getConfig).mockRejectedValue({
        response: { data: { error: 'Server error' } },
      });

      const store = useConfigStore();
      await store.fetchConfig();

      expect(store.error).toBe('Server error');
    });
  });

  describe('saveConfig', () => {
    it('updates state on success', async () => {
      vi.mocked(updateConfig).mockResolvedValue({ configured: true });

      const store = useConfigStore();
      await store.saveConfig({ plexUrl: 'http://localhost:32400', plexToken: 'mytoken123' });

      expect(store.isConfigured).toBe(true);
      expect(store.plexUrl).toBe('http://localhost:32400');
      expect(store.plexToken).toBe('****n123');
    });

    it('sets error and rethrows on failure', async () => {
      vi.mocked(updateConfig).mockRejectedValue({
        response: { data: { error: 'Bad token' } },
      });

      const store = useConfigStore();
      await expect(
        store.saveConfig({ plexUrl: 'http://localhost:32400', plexToken: 'bad' }),
      ).rejects.toBeTruthy();
      expect(store.error).toBe('Bad token');
    });
  });
});
