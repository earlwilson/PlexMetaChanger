import apiClient from './client.js';
import type { ConfigResponse } from '../types/index.js';

export interface UpdateConfigRequest {
  plexUrl?: string;
  plexToken?: string;
  sonarr?: { url: string; apiKey: string } | null;
  radarr?: { url: string; apiKey: string } | null;
}

export async function getConfig(): Promise<ConfigResponse> {
  const { data } = await apiClient.get<ConfigResponse>('/config');
  return data;
}

export async function updateConfig(config: UpdateConfigRequest): Promise<ConfigResponse> {
  const { data } = await apiClient.put<ConfigResponse>('/config', config);
  return data;
}
