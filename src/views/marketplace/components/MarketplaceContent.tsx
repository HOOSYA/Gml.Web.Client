'use client';

import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { Module } from '../data';
import { fetchCatalog, Plugin, uploadPlugin } from '../api/plugins';

import { SearchAndFilter } from './SearchAndFilter';
import { MarketplaceTabs } from './MarketplaceTabs';

import { isAxiosError } from '@/shared/lib/isAxiosError/isAxiosError';

export const catalogKey = ['plugins', 'catalog'];

const toModule = (plugin: Plugin): Module => ({
  id: plugin.id,
  originalId: plugin.id,
  title: plugin.name,
  description: plugin.description ?? '',
  projectLink: plugin.projectLink ?? '',
  price: plugin.price ?? 0,
  isFree: plugin.isFree ?? !plugin.price,
  category: plugin.categories?.[0]?.id ?? 'all',
  categories: plugin.categories ?? [],
  tags: [],
  image: plugin.imageUrl ?? '',
});

export const MarketplaceContent = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortOrder, setSortOrder] = useState('default');
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const catalog = useQuery({ queryKey: catalogKey, queryFn: fetchCatalog });
  const modules = (catalog.data ?? []).map(toModule);
  const isLoadingProducts = catalog.isPending;
  const isLoadingCategories = catalog.isPending;

  const categories = [
    { value: 'all', label: 'Все категории' },
    ...Array.from(
      new Map(modules.flatMap((m) => m.categories ?? []).map((c) => [c.id, c.name])),
    ).map(([value, label]) => ({ value, label })),
  ];

  const upload = useMutation({
    mutationFn: uploadPlugin,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: catalogKey });
      toast.success('Успешно', { description: 'Модуль добавлен в каталог' });
    },
    onError: (error) => isAxiosError({ toast, error }),
  });

  // Filter modules based on search query and category
  const filteredModules = modules.filter((module) => {
    const matchesSearch =
      module.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      module.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      module.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()));

    // Check if the module matches the selected category
    // Either the selected category is 'all', or the module's primary category matches,
    // or any of the module's categories match the selected category
    const matchesCategory =
      selectedCategory === 'all' ||
      module.category === selectedCategory ||
      (module.categories && module.categories.some((cat) => cat.id === selectedCategory));

    return matchesSearch && matchesCategory;
  });

  // Sort modules based on selected sort order
  const sortedModules = [...filteredModules].sort((a, b) => {
    if (sortOrder === 'price-asc') return a.price - b.price;
    if (sortOrder === 'price-desc') return b.price - a.price;
    if (sortOrder === 'name-asc') return a.title.localeCompare(b.title);
    if (sortOrder === 'name-desc') return b.title.localeCompare(a.title);
    return 0; // default order (as in the original array)
  });

  return (
    <div className="">
      {/* Header with title, logout button, and mobile filter toggle */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold">Маркетплейс модулей</h1>
        <div className="flex items-center gap-2">
          <input
            ref={input}
            type="file"
            accept=".zip"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload.mutate(file);
              e.target.value = '';
            }}
          />
          <button
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-input bg-background hover:bg-accent hover:text-accent-foreground"
            onClick={() => input.current?.click()}
            disabled={upload.isPending}
            title="ZIP с product.json в корне. Код модуля выполняется на сервере."
          >
            {upload.isPending ? 'Загрузка…' : 'Добавить модуль (ZIP)'}
          </button>
          <button
            className="md:hidden flex items-center gap-2 px-4 py-2 rounded-lg border border-input bg-background hover:bg-accent hover:text-accent-foreground"
            onClick={() => setIsMobileFilterOpen(!isMobileFilterOpen)}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            Фильтры
          </button>
        </div>
      </div>

      {/* Main content with sidebar and modules grid */}
      <div className="flex flex-col md:flex-row gap-6">
        {/* Sidebar with filters - hidden on mobile unless toggled */}
        <div
          className={`${isMobileFilterOpen ? 'block' : 'hidden'} md:block md:w-1/4 lg:w-1/4 2xl:w-1/6 shrink-0`}
        >
          <div className="sticky top-4 bg-card rounded-xl border border-border p-4 shadow-sm">
            <SearchAndFilter
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              selectedCategory={selectedCategory}
              setSelectedCategory={setSelectedCategory}
              sortOrder={sortOrder}
              setSortOrder={setSortOrder}
              isVertical={true}
              categories={categories}
              isLoadingCategories={isLoadingCategories}
            />
          </div>
        </div>

        {/* Main content area */}
        <div className="flex-1">
          <MarketplaceTabs
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            sortedModules={sortedModules}
            categories={categories}
            isLoadingCategories={isLoadingCategories}
            isLoadingProducts={isLoadingProducts}
          />
        </div>
      </div>
    </div>
  );
};
