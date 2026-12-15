import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchWithRetry, parseJsonResponse } from './apiClient';

export interface CatalogPage<T> {
  items: T[];
  total: number;
  offset: number;
  limit: number;
  hasMore: boolean;
  summary?: Record<string, unknown>;
}

export function usePaginatedCatalog<T>(requestUrl: string) {
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [summary, setSummary] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef(0);
  const busyRef = useRef(false);
  const generationRef = useRef(0);

  const loadPage = useCallback(async (url: string, offset: number, append: boolean, generation: number, signal?: AbortSignal) => {
    if (busyRef.current && append) return;
    busyRef.current = true;
    setLoading(true);
    setError(null);
    try {
      const separator = url.includes('?') ? '&' : '?';
      const response = await fetchWithRetry(`${url}${separator}offset=${offset}&limit=15`, { signal });
      const data = await parseJsonResponse(response);
      if (!response.ok || !data.success || !Array.isArray(data.items)) {
        throw new Error(data.error || 'Could not load more items.');
      }
      if (generation !== generationRef.current) return;
      const page = data as CatalogPage<T>;
      setItems(previous => append ? [...previous, ...page.items] : page.items);
      setTotal(page.total);
      setHasMore(page.hasMore);
      setSummary(page.summary ?? null);
      offsetRef.current = offset + page.items.length;
    } catch (loadError) {
      if (signal?.aborted || generation !== generationRef.current) return;
      setError(loadError instanceof Error ? loadError.message : 'Could not load more items.');
    } finally {
      if (generation === generationRef.current) {
        busyRef.current = false;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const generation = ++generationRef.current;
    if (!requestUrl) {
      busyRef.current = false;
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    busyRef.current = false;
    offsetRef.current = 0;
    setItems([]);
    setTotal(0);
    setHasMore(false);
    setSummary(null);
    setLoading(true);
    void loadPage(requestUrl, 0, false, generation, controller.signal);
    return () => controller.abort();
  }, [loadPage, requestUrl]);

  const loadMore = useCallback(() => {
    if (!hasMore || loading || error || busyRef.current) return;
    void loadPage(requestUrl, offsetRef.current, true, generationRef.current);
  }, [error, hasMore, loadPage, loading, requestUrl]);

  const reload = useCallback(() => {
    if (!requestUrl || loading || busyRef.current) return;
    void loadPage(requestUrl, 0, false, generationRef.current);
  }, [loadPage, loading, requestUrl]);

  const retry = useCallback(() => {
    if (!requestUrl || loading || busyRef.current) return;
    const offset = offsetRef.current;
    void loadPage(requestUrl, offset, offset > 0, generationRef.current);
  }, [loadPage, loading, requestUrl]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || loading || error || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) loadMore();
      },
      { rootMargin: '400px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [error, hasMore, loadMore, loading]);

  return { items, total, summary, hasMore, loading, error, sentinelRef, loadMore, reload, retry };
}
