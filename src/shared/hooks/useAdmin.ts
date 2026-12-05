import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { isAxiosError } from '@/shared/lib/isAxiosError/isAxiosError';

export const useAdminQuery = <T>(key: unknown[], queryFn: () => Promise<T>, enabled = true) =>
  useQuery({ queryKey: ['admin', ...key], queryFn, enabled, retry: false });

/** An action of an administrator: shows the answer of the server and refreshes everything. */
export const useAdminAction = <TArgs, TResult>(
  action: (args: TArgs) => Promise<TResult>,
  onDone?: (result: TResult) => void,
) => {
  const client = useQueryClient();

  return useMutation({
    mutationFn: action,
    onSuccess: async (result) => {
      const message = (result as { message?: string } | undefined)?.message;
      if (message) toast.success(message);
      await client.invalidateQueries({ queryKey: ['admin'] });
      onDone?.(result);
    },
    onError: (error) => {
      isAxiosError({ toast, error });
    },
  });
};
