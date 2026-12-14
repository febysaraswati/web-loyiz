const Redis = require('ioredis');

const memoryStore = new Map();

const client = new Redis({
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: Number(process.env.REDIS_PORT || 6379),
  maxRetriesPerRequest: 1,
  retryStrategy(times) {
    if (times > 3) return null; // berhenti spam error kalau Redis belum ada
    return Math.min(times * 200, 1000);
  },
  lazyConnect: true,
});

let isRedisReady = false;

client.on('ready', () => {
  isRedisReady = true;
  console.log('Redis terhubung di 127.0.0.1:6379');
});

client.on('error', () => {
  if (isRedisReady) console.warn('Koneksi Redis terputus, memakai fallback memori sementara.');
  isRedisReady = false;
});

client.connect().catch(() => {
  // Diamkan jika Redis belum terpasang di Windows; pakai fallback memori
});

const cacheAdapter = {
  async get(key) {
    if (isRedisReady) {
      return client.get(key);
    }
    const entry = memoryStore.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      memoryStore.delete(key);
      return null;
    }
    return entry.value;
  },

  async set(key, value, _exMode, ttlSeconds = 60) {
    if (isRedisReady) {
      return client.set(key, value, 'EX', ttlSeconds);
    }
    memoryStore.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
    return 'OK';
  },

  async keys(pattern) {
    if (isRedisReady) {
      return client.keys(pattern);
    }
    const prefix = pattern.replace('*', '');
    return Array.from(memoryStore.keys()).filter((k) => k.startsWith(prefix));
  },

  async del(keys) {
    const arr = Array.isArray(keys) ? keys : [keys];
    if (isRedisReady) {
      if (arr.length > 0) return client.del(arr);
      return 0;
    }
    for (const k of arr) memoryStore.delete(k);
    return arr.length;
  },
};

module.exports = cacheAdapter;