const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
require("dotenv").config();

const db = require("./config/db");
const { publisher, subscriber, connectRedis } = require("./config/redis");

const authRoutes = require("./routes/auth.routes");
const roomRoutes = require("./routes/room.routes");
const messageRoutes = require("./routes/message.routes");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const SERVER_ID = `SERVER_${process.env.PORT || 3000}`;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.json({
        message: "Distributed Realtime Chat API is running",
        server: SERVER_ID
    });
});

app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/messages", messageRoutes);

async function startRedisSubscriber() {
    await connectRedis();

    await subscriber.subscribe("chat_messages", (message) => {
        const data = JSON.parse(message);

        if (data.serverId === SERVER_ID) {
            return;
        }

        console.log(`[${SERVER_ID}] Received from Redis:`, data.message);

        io.to(data.roomId.toString()).emit("receiveMessage", data);
    });
    await subscriber.subscribe("user_status", (message) => {
        const data = JSON.parse(message);

        if (data.serverId === SERVER_ID) {
            return;
        }

        if (data.status === "online") {
            onlineUsers.set(data.socketId, {
                userId: data.userId,
                username: data.username,
                serverId: data.serverId
            });
        }

        if (data.status === "offline") {
            onlineUsers.delete(data.socketId);
        }

        broadcastOnlineUsers();
    });
    await subscriber.subscribe("room_events", (message) => {
        const data = JSON.parse(message);

        if (data.type === "ROOM_CREATED") {
            io.emit("roomCreated", data.room);
        }
    });
}
const onlineUsers = new Map();
io.on("connection", (socket) => {
    console.log(`[${SERVER_ID}] User connected:`, socket.id);

    socket.on("userOnline", (data) => {
        const { userId, username } = data;

        onlineUsers.set(socket.id, {
            userId,
            username
        });

        io.emit("onlineUsers", Array.from(onlineUsers.values()));

        console.log(`[${SERVER_ID}] ${username} online`);
    });

    socket.on("joinRoom", async (data) => {
        const { roomId, roomName, username } = data;

        socket.join(roomId.toString());

        console.log(`[${SERVER_ID}] ${username} joined room ${roomName}`);

        socket.emit("systemMessage", {
            message: `Ban da vao phong ${roomName} tai ${SERVER_ID}`
        });
    });

    socket.on("sendMessage", async (data) => {
        try {
            const { roomId, userId, username, message } = data;

            if (!roomId || !userId || !message) {
                return;
            }

            const [result] = await db.execute(
                "INSERT INTO messages (room_id, user_id, content) VALUES (?, ?, ?)",
                [roomId, userId, message]
            );

            const chatMessage = {
                id: result.insertId,
                roomId,
                userId,
                username,
                message,
                time: new Date().toLocaleTimeString(),
                serverId: SERVER_ID
            };

            io.to(roomId.toString()).emit("receiveMessage", chatMessage);

            await publisher.publish(
                "chat_messages",
                JSON.stringify(chatMessage)
            );

        } catch (error) {
            console.error("Loi khi gui tin nhan:", error);
        }
    });

    socket.on("disconnect", () => {
        const user = onlineUsers.get(socket.id);

        onlineUsers.delete(socket.id);

        io.emit("onlineUsers", Array.from(onlineUsers.values()));

        if (user) {
            console.log(`[${SERVER_ID}] ${user.username} offline`);
        }

        console.log(`[${SERVER_ID}] User disconnected:`, socket.id);
    });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, async () => {
    console.log(`[${SERVER_ID}] Server dang chay tai http://localhost:${PORT}`);
    await startRedisSubscriber();
});