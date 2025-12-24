import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import { userService } from '@/services';
import { UsersResponse } from '@/models';

export const useAllUsers = (limit: number = 50, enabled: boolean = true) => {
  return useQuery<UsersResponse>({
    queryKey: ['users', 'all', limit],
    queryFn: () => userService.getAllUsers(limit, 0),
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
    enabled,
  });
};

export const useInfiniteUsers = (limit: number = 50) => {
  return useInfiniteQuery<UsersResponse, Error, UsersResponse, (string | number)[], number>({
    queryKey: ['users', 'infinite', limit],
    queryFn: ({ pageParam }) => userService.getAllUsers(limit, pageParam as number),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.count < limit) return undefined;
      return allPages.length * limit;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
  });
};

export const useSearchUsers = (query: string) => {
  return useQuery<UsersResponse>({
    queryKey: ['users', 'search', query],
    queryFn: () => userService.searchUsers(query),
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 5, // 5 minutes
    enabled: query.length >= 2,
  });
};
