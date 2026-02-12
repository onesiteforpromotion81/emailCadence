function getEnv(key: string, fallback: string): string {
  const value = process.env[key];
  return value !== undefined && value !== '' ? value : fallback;
}

export const config = {
  temporal: {
    address: getEnv('TEMPORAL_ADDRESS', 'localhost:7233'),
    namespace: getEnv('TEMPORAL_NAMESPACE', 'default'),
    taskQueue: getEnv('TEMPORAL_TASK_QUEUE', 'email-cadence'),
  },
} as const;
