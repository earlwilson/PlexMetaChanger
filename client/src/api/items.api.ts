import apiClient from './client.js';
import type { PlexMediaItem, DownloadDateResponse } from '../types/index.js';

export async function getItem(ratingKey: string): Promise<PlexMediaItem> {
  const { data } = await apiClient.get<PlexMediaItem>(`/items/${ratingKey}`);
  return data;
}

export async function getChildren(ratingKey: string): Promise<PlexMediaItem[]> {
  const { data } = await apiClient.get<{ children: PlexMediaItem[] }>(`/items/${ratingKey}/children`);
  return data.children;
}

export interface DateUpdate {
  addedAt?: number;
  originallyAvailableAt?: string;
}

export async function updateItem(ratingKey: string, dates: DateUpdate): Promise<void> {
  await apiClient.put(`/items/${ratingKey}`, dates);
}

export interface BatchUpdateRequest {
  ratingKeys: string[];
  addedAt?: number;
  originallyAvailableAt?: string;
  cascadeToEpisodes?: boolean;
}

export interface BatchUpdateResponse {
  success: string[];
  failed: Array<{ ratingKey: string; error: string }>;
}

export async function batchUpdate(req: BatchUpdateRequest): Promise<BatchUpdateResponse> {
  const { data } = await apiClient.put<BatchUpdateResponse>('/items/batch', req);
  return data;
}

export async function getDownloadDate(ratingKey: string): Promise<DownloadDateResponse> {
  const { data } = await apiClient.get<DownloadDateResponse>(`/items/${ratingKey}/download-date`);
  return data;
}
