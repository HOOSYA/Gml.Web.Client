'use client';

import { useState } from 'react';
import { Download, ExternalLink, FolderIcon, Package, TagIcon, Trash2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';
import { toast } from 'sonner';

import { Module } from '../data';
import { installPlugin, removeFromCatalog } from '../api/plugins';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/shared/ui/tooltip';
import { isAxiosError } from '@/shared/lib/isAxiosError/isAxiosError';

interface ModuleCardProps {
  module: Module;
}

export const ModuleCard = ({ module }: ModuleCardProps) => {
  // State for tracking installation status
  const [isInstalling, setIsInstalling] = useState(false);
  const queryClient = useQueryClient();

  // Function to handle plugin installation
  const handleInstall = async () => {
    try {
      setIsInstalling(true);
      await installPlugin(module.originalId!);
      toast('Успешно', { description: `Модуль "${module.title}" успешно установлен` });
    } catch (error) {
      isAxiosError({ toast, error: error as Error });
    } finally {
      setIsInstalling(false);
    }
  };

  const handleRemove = async () => {
    if (!window.confirm(`Убрать «${module.title}» из каталога?`)) return;

    try {
      await removeFromCatalog(module.originalId!);
      await queryClient.invalidateQueries({ queryKey: ['plugins', 'catalog'] });
    } catch (error) {
      isAxiosError({ toast, error: error as Error });
    }
  };

  return (
    <TooltipProvider>
      <Card
        key={module.id}
        className="overflow-hidden flex flex-col group transition-all duration-300 hover:shadow-md hover:border-primary/20 hover:translate-y-[-2px]"
      >
        <div className="h-[200px] bg-muted relative overflow-hidden">
          {module.image ? (
            <Image
              src={module.image}
              alt={module.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              width={400}
              height={200}
              priority
              unoptimized
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <Package className="h-16 w-16 text-muted-foreground" />
            </div>
          )}
          <Button
            variant="outline"
            className="absolute top-3 left-3 h-8 w-8 p-0"
            onClick={handleRemove}
            aria-label="Убрать из каталога"
            title="Убрать из каталога"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
          <div className="absolute top-3 right-3">
            <Badge
              variant={module.isFree ? 'default' : 'secondary'}
              className={`font-medium backdrop-blur-sm border shadow-sm ${
                module.isFree
                  ? 'bg-green-100/80 text-green-800 border-green-200'
                  : 'bg-background/80'
              }`}
            >
              {module.isFree ? 'Бесплатно' : `${module.price.toLocaleString('ru-RU')} ₽`}
            </Badge>
          </div>
        </div>

        <CardHeader className="pb-2">
          <div className="flex justify-between items-start">
            <CardTitle className="text-lg font-semibold">{module.title}</CardTitle>
          </div>
          {/*<div className="flex items-center gap-1 mt-1 mb-2">*/}
          {/*  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />*/}
          {/*  <span className="text-sm font-medium">{rating}</span>*/}
          {/*  <span className="text-xs text-muted-foreground ml-1">(24 отзыва)</span>*/}
          {/*</div>*/}
          <CardDescription className="line-clamp-2">{module.description}</CardDescription>
        </CardHeader>

        <CardContent className="pb-2">
          {/* Display categories if available */}
          {module.categories && module.categories.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {module.categories.map((category) => (
                <Tooltip key={category.id}>
                  <TooltipTrigger asChild>
                    <Badge
                      variant="outline"
                      className="flex items-center gap-1 text-xs bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100 transition-colors"
                    >
                      <FolderIcon className="h-3 w-3" />
                      {category.name}
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Категория: {category.name}</p>
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          )}

          {/* Display tags */}
          <div className="flex flex-wrap gap-1.5">
            {module.tags.map((tag) => (
              <Tooltip key={tag}>
                <TooltipTrigger asChild>
                  <Badge
                    variant="outline"
                    className="flex items-center gap-1 text-xs bg-primary/5 hover:bg-primary/10 transition-colors"
                  >
                    <TagIcon className="h-3 w-3" />
                    {tag}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Поиск по тегу: {tag}</p>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        </CardContent>

        <CardFooter className="mt-auto pt-4">
          <div className="flex flex-wrap gap-2 w-full">
            {module.projectLink && (
              <a href={module.projectLink} target="_blank" rel="noreferrer">
                <Button variant="outline" className="flex-1 gap-1.5 hover:bg-background">
                  <ExternalLink className="h-4 w-4" />
                  Подробнее
                </Button>
              </a>
            )}
            <Button
              className="flex-1 gap-1.5 bg-blue-500 hover:bg-blue-500/80 text-white"
              onClick={handleInstall}
              disabled={isInstalling}
            >
              {isInstalling ? (
                <span className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {isInstalling ? 'Установка...' : 'Установить'}
            </Button>
          </div>
        </CardFooter>
      </Card>
    </TooltipProvider>
  );
};
