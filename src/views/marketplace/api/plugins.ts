import { $api } from '@/services/api.service';
import { ResponseBaseEntity } from '@/shared/api/schemas';

export const getApiBaseUrl = () => {
  if (typeof window !== 'undefined') return window.location.origin;
  return '';
};

export type Plugin = {
  id: string;
  name: string;
  description?: string;
  projectLink?: string;
  imageUrl?: string;
  isFree?: boolean;
  price?: number;
  categories?: { id: string; name: string }[];
};

export const fetchCatalog = async (): Promise<Plugin[]> => {
  const { data } = await $api.get<ResponseBaseEntity & { data: Plugin[] }>('/plugins/catalog');

  return data.data;
};

export const installPlugin = async (id: string): Promise<void> => {
  await $api.post('/plugins/install', { id });
};

export const removeFromCatalog = async (id: string): Promise<void> => {
  await $api.delete(`/plugins/catalog/${id}`);
};

export const fetchInstalledPlugins = async (): Promise<Plugin[]> => {
  const { data } = await $api.get<ResponseBaseEntity & { data: Plugin[] }>('/plugins');

  return data.data;
};

export const uploadPlugin = async (file: File): Promise<void> => {
  const form = new FormData();
  form.append('file', file);

  await $api.post('/plugins/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
};

export const deletePlugin = async (id: string): Promise<void> => {
  await $api.delete(`/plugins/${id}`);
};
