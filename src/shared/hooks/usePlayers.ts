import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { playersService } from '@/shared/services/PlayersService';
import { modsKeys } from '@/shared/hooks/useMods';
import { isAxiosError } from '@/shared/lib/isAxiosError/isAxiosError';
import {
  TGetPlayerGroupsRequest,
  TGetPlayersRequest,
  TPostBanPlayersRequest,
  TPostRemovePlayersRequest,
} from '@/shared/api/contracts';

export const playersKeys = {
  all: ['players'] as const,
  getPlayers: () => [...modsKeys.all, 'getPlayers'] as const,
  banPlayer: () => [...modsKeys.all, 'banPlayer'] as const,
  pardonPlayer: () => [...modsKeys.all, 'pardonPlayer'] as const,
  removePlayer: () => [...modsKeys.all, 'pardonPlayer'] as const,
};

export type PlayersFilters = Partial<Omit<TGetPlayersRequest, 'offset'>>;

export const usePlayer = (uuid: string, enabled: boolean) =>
  useQuery({
    queryKey: [...playersKeys.all, 'card', uuid],
    queryFn: () => playersService.getPlayers({ take: 1, offset: 0, findUuid: uuid }),
    select: (data) => data.data.find((player) => player.uuid === uuid),
    enabled,
  });

export const usePlayerGroups = (params: Omit<TGetPlayerGroupsRequest, 'offset'>) =>
  useInfiniteQuery({
    queryKey: [...playersKeys.all, 'groups', params],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => playersService.getPlayerGroups({ ...params, offset: pageParam }),
    select: (data) => data.pages.flatMap((page) => page.data),
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.data.length < params.take) return undefined;
      return allPages.length * params.take;
    },
  });

export const usePlayers = (filters: string | PlayersFilters) => {
  const normalized: PlayersFilters =
    typeof filters === 'string' ? { findName: filters } : filters || {};
  const take = normalized.take ?? 20;

  return useInfiniteQuery({
    queryKey: [...playersKeys.all, normalized],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      playersService.getPlayers({
        take,
        offset: pageParam,
        ...normalized,
      }),
    select: (data) => data.pages.flatMap((page) => page.data),
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.data.length < take) return undefined;
      return allPages.length * take;
    },
  });
};

export const useBanPlayer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: playersKeys.banPlayer(),
    mutationFn: (data: TPostBanPlayersRequest) => playersService.banPlayer(data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: playersKeys.all });
      toast.success('Успешно', {
        description: `Пользователь заблокирован`,
      });
    },
    onError: (error) => {
      isAxiosError({ toast, error });
    },
  });
};

export const useBanPlayerHardware = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: playersKeys.banPlayer(),
    mutationFn: (data: TPostBanPlayersRequest) =>
      playersService.banPlayer(data, { deviceBlock: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: playersKeys.all });
      toast.success('Успешно', {
        description: `Пользователь заблокирован по железу`,
      });
    },
    onError: (error) => {
      isAxiosError({ toast, error });
    },
  });
};

export const useRemoveUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: playersKeys.banPlayer(),
    mutationFn: (data: TPostRemovePlayersRequest) => playersService.removePlayer(data),
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: playersKeys.all });
      toast.success('Успешно', {
        description: `Пользователь удален`,
      });
    },
    onError: (error) => {
      isAxiosError({ toast, error });
    },
  });
};

export const usePardonPlayer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: playersKeys.pardonPlayer(),
    mutationFn: (data: TPostBanPlayersRequest) => playersService.pardonPlayer(data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: playersKeys.all });
      toast.success('Успешно', {
        description: `Пользователь разблокирован`,
      });
    },
    onError: (error) => {
      isAxiosError({ toast, error });
    },
  });
};

export const usePardonPlayerHardware = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: playersKeys.pardonPlayer(),
    mutationFn: (data: TPostBanPlayersRequest) =>
      playersService.pardonPlayer(data, { deviceUnblock: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: playersKeys.all });
      toast.success('Успешно', {
        description: `Пользователь разблокирован по железу`,
      });
    },
    onError: (error) => {
      isAxiosError({ toast, error });
    },
  });
};
