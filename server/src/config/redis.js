const { createClient } = require("redis");
require("dotenv").config();

const redisUrl = `redis://${process.env.REDIS_HOST}:${process.env.REDIS_PORT}`;

const publisher = createClient({
    url: redisUrl
});

const subscriber = createClient({
    url: redisUrl
});

publisher.on("error", (err) => {
    console.error("Redis Publisher Error:", err);
});

subscriber.on("error", (err) => {
    console.error("Redis Subscriber Error:", err);
});

async function connectRedis() {
    if (!publisher.isOpen) {
        await publisher.connect();
    }

    if (!subscriber.isOpen) {
        await subscriber.connect();
    }

    console.log("Redis connected");
}

module.exports = {
    publisher,
    subscriber,
    connectRedis
};