import IORedis from 'ioredis';

console.log(process.env.REDIS_HOST)

export const redis = new IORedis({
    host: process.env.REDIS_HOST || 'localhost',
    port: Number(process.env.REDIS_PORT || 6379),
    maxRetriesPerRequest: null,
});