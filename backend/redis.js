const Redis = require("ioredis");

let redisClient;

function getRedis() {
  if (!redisClient) {
    redisClient = new Redis({
      host: process.env.REDIS_HOST || "127.0.0.1",
      port: Number(process.env.REDIS_PORT) || 6379,
      password: process.env.REDIS_PASSWORD || undefined,
      // Automatically reconnect on failure
      retryStrategy: (times) => Math.min(times * 100, 3000),
    });

    redisClient.on("connect",  () => console.log("[Redis] Connected"));
    redisClient.on("error",    (err) => console.error("[Redis] Error:", err.message));
    redisClient.on("reconnecting", () => console.warn("[Redis] Reconnecting..."));
  }
  return redisClient;
}

module.exports = { getRedis };