import { RedisOptions } from 'ioredis';

export const getRedisConfig = (
  host: string,
  port: number,
  password?: string,
): RedisOptions => ({
  host,
  port,
  password: password || undefined,
  db: process.env.NODE_ENV === 'test' ? 1 : 0,
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});
