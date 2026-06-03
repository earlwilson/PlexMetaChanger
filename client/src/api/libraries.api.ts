import apiClient from './client.js';
import type { PlexLibrary, PlexMediaItem, PaginatedResponse } from '../types/index.js';

export async function getLibraries(): Promise<PlexLibrary[]> {
  const { data } = await apiClient.get<{ libraries: PlexLibrary[] }>('/libraries');
  return data.libraries;
}

export interface LibraryItemsParams {
  start?: number;
  size?: number;
  sort?: string;
  search?: string;
}

export async function getLibraryItems(
  id: string,
  params: LibraryItemsParams = {},
): Promise<PaginatedResponse<PlexMediaItem>> {
  const { data } = await apiClient.get<PaginatedResponse<PlexMediaItem>>(`/libraries/${id}/items`, {
    params,
  });
  return data;
}
