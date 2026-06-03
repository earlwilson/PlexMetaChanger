export interface PlexLibrary {
  key: string;
  title: string;
  type: string;
  agent: string;
  thumb?: string;
  updatedAt?: number;
}

export interface PlexMediaItem {
  ratingKey: string;
  title: string;
  type: string;
  year?: number;
  thumb?: string;
  addedAt: number;
  originallyAvailableAt?: string;
  summary?: string;
  childCount?: number;
  leafCount?: number;
  parentTitle?: string;
  grandparentTitle?: string;
  index?: number;
  parentIndex?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  totalSize: number;
  offset: number;
  size: number;
}

export interface ArrConfigResponse {
  url: string;
  apiKey: string;
}

export interface ConfigResponse {
  configured: boolean;
  plexUrl?: string;
  plexToken?: string;
  sonarr?: ArrConfigResponse | null;
  radarr?: ArrConfigResponse | null;
}

export interface DownloadDateResponse {
  found: boolean;
  date?: string;
  timestamp?: number;
  source?: string;
  error?: string;
}

export interface LabelMapping {
  id: string;
  labelName: string;
  dateField: 'addedAt' | 'originallyAvailableAt';
  dateExpression: string;
  removeLabel: boolean;
}

export interface LabelProcessResult {
  processed: number;
  failed: number;
  errors: string[];
}
