import { QueryClient } from "@tanstack/react-query";
import { isUnauthorized } from "../network/request.ts";

// EDATOS-5926: a 401 means the token was rejected; retrying it is pointless, and handleUnauthorized
// is already taking the user back to the OSM -> CAS login.
export const retryUnlessUnauthorized = (failureCount: number, error: Error) =>
  !isUnauthorized(error) && failureCount < 3;

// Note: In React 18 development mode, you may see duplicate requests in DevTools.
// This is expected behavior - React intentionally double-mounts components to help
// catch bugs. The second request will show 0B transferred because it's served from
// TanStack Query's cache. This only happens in dev mode, not in production.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000, // 30 seconds default
      gcTime: 5 * 60 * 1000, // 5 minutes (formerly cacheTime)
      retry: retryUnlessUnauthorized,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
});
