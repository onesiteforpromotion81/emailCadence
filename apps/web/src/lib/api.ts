import type { Cadence, Enrollment, EnrollmentState } from '@emailcadence/shared';

const getBaseUrl = (): string =>
  (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_URL) || 'http://localhost:3001';

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const base = getBaseUrl().replace(/\/$/, '');
  const url = `${base}${path.startsWith('/') ? path : `/${path}`}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string | string[]; error?: string };
    const raw = body?.message ?? body?.error ?? res.statusText;
    const message = Array.isArray(raw) ? raw[0] : raw;
    const err = new Error(typeof message === 'string' ? message : 'Request failed');
    (err as Error & { status?: number; response?: typeof body }).status = res.status;
    (err as Error & { status?: number; response?: typeof body }).response = body;
    throw err;
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

export const api = {
  cadences: {
    list: (): Promise<Cadence[]> => request<Cadence[]>('/cadences'),
    get: (id: string): Promise<Cadence> => request<Cadence>(`/cadences/${id}`),
    create: (body: { name: string; steps: Array<{ id: string; type: string; subject?: string; body?: string; seconds?: number }> }): Promise<Cadence> =>
      request<Cadence>('/cadences', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: { name?: string; steps?: Array<{ id: string; type: string; subject?: string; body?: string; seconds?: number }> }): Promise<Cadence> =>
      request<Cadence>(`/cadences/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id: string): Promise<void> =>
      request<void>(`/cadences/${id}`, { method: 'DELETE' }),
  },

  enrollments: {
    list: (): Promise<Enrollment[]> => request<Enrollment[]>('/enrollments'),
    get: (id: string): Promise<EnrollmentState> => request<EnrollmentState>(`/enrollments/${id}`),
    create: (body: { cadenceId: string; contactEmail: string }): Promise<Enrollment> =>
      request<Enrollment>('/enrollments', { method: 'POST', body: JSON.stringify(body) }),
    updateCadence: (id: string, body: { steps: Array<{ id: string; type: string; subject?: string; body?: string; seconds?: number }> }): Promise<{ success: boolean; message: string }> =>
      request(`/enrollments/${id}/update-cadence`, { method: 'POST', body: JSON.stringify(body) }),
    delete: (id: string): Promise<void> =>
      request<void>(`/enrollments/${id}`, { method: 'DELETE' }),
  },
};
