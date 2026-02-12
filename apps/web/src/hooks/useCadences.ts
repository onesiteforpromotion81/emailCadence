'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Cadence } from '@emailcadence/shared';
import { api } from '../lib/api';

export function useCadences() {
  const [cadences, setCadences] = useState<Cadence[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.cadences.list();
      setCadences(data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
      console.error('Failed to fetch cadences:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { cadences, loading, error, refetch };
}
