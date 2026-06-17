const SERVER_URL = window.CHAT_SERVER_URL || "http://localhost:3000";
const API_URL = `${SERVER_URL}/api`;

const token = localStorage.getItem("token");
const user = JSON.parse(localStorage.getItem("user"));

if (!token || !user) {
    window.location.href = "login.html";
}

document.getElementById("currentUser").innerText = `Xin chao, ${user.username}`;

const socket = io(SERVER_URL);
socket.emit("userOnline", {
    userId: user.id,
    username: user.username
});

let currentRoom = null;

loadRooms();

async function loadRooms() {
    try {
        const response = await fetch(`${API_URL}/rooms`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const rooms = await response.json();
        console.log("ROOMS:", rooms);

        const roomList = document.getElementById("roomList");
        roomList.innerHTML = "";

        rooms.forEach(room => {
            addRoomButton(room);
        });

    } catch (error) {
        console.error("Khong lay duoc danh sach phong:", error);
    }
}

async function joinRoom(room) {
    currentRoom = room;

    document.getElementById("roomTitle").innerText = `Phong: ${room.room_name}`;
    document.getElementById("messages").innerHTML = "";

    socket.emit("joinRoom", {
        roomId: room.id,
        roomName: room.room_name,
        username: user.username
    });

    await loadMessageHistory(room.id);
}

async function loadMessageHistory(roomId) {
    try {
        const response = await fetch(`${API_URL}/messages/room/${roomId}`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const messages = await response.json();

        messages.forEach(msg => {
            addMessage({
                username: msg.username,
                userId: msg.user_id,
                message: msg.content,
                time: new Date(msg.created_at).toLocaleTimeString()
            });
        });

    } catch (error) {
        console.error("Khong lay duoc lich su tin nhan:", error);
    }
}

function sendMessage() {
    const input = document.getElementById("messageInput");
    const message = input.value.trim();

    if (!currentRoom) {
        alert("Vui long chon phong chat truoc");
        return;
    }

    if (message === "") {
        return;
    }

    socket.emit("sendMessage", {
        roomId: currentRoom.id,
        roomName: currentRoom.room_name,
        userId: user.id,
        username: user.username,
        message: message
    });

    input.value = "";
}

socket.on("receiveMessage", (data) => {
    addMessage(data);
});

socket.on("systemMessage", (data) => {
    const messagesDiv = document.getElementById("messages");

    const div = document.createElement("div");
    div.classList.add("system-message");
    div.innerText = data.message;

    messagesDiv.appendChild(div);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
});
socket.on("onlineUsers", (users) => {
    const onlineUsersDiv = document.getElementById("onlineUsers");

    if (!onlineUsersDiv) {
        return;
    }

    onlineUsersDiv.innerHTML = "";

    users.forEach(onlineUser => {
        const div = document.createElement("div");
        div.classList.add("online-user");

        div.innerHTML = `
            <span class="online-dot"></span>
            ${onlineUser.username}
        `;

        onlineUsersDiv.appendChild(div);
    });
});
socket.on("roomCreated", (room) => {
    addRoomButton(room);
});

function addMessage(data) {
    const messagesDiv = document.getElementById("messages");

    const div = document.createElement("div");
    div.classList.add("message");

    if (data.userId === user.id || data.username === user.username) {
        div.classList.add("me");
    }

    div.innerHTML = `
        <div class="meta">
            <b>${data.username}</b> - ${data.time}
        </div>
        <div>${data.message}</div>
    `;

    messagesDiv.appendChild(div);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}
function addRoomButton(room) {
    const roomList = document.getElementById("roomList");

    const existingButton = document.querySelector(
        `[data-room-id="${room.id}"]`
    );

    if (existingButton) {
        return;
    }

    const button = document.createElement("button");
    button.innerText = room.room_name;
    button.setAttribute("data-room-id", room.id);
    button.onclick = () => joinRoom(room);

    roomList.appendChild(button);
}
async function createRoom() {
    const input = document.getElementById("newRoomInput");
    const roomName = input.value.trim();

    if (roomName === "") {
        alert("Vui long nhap ten phong");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/rooms`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                room_name: roomName
            })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message);
            return;
        }

        input.value = "";

        addRoomButton(data.room);

        alert("Tao phong thanh cong");

    } catch (error) {
        console.error("Loi tao phong:", error);
        alert("Khong tao duoc phong");
    }
}
function logout() {
    socket.disconnect();

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    window.location.href = "login.html";
}

document.getElementById("messageInput").addEventListener("keypress", function (event) {
    if (event.key === "Enter") {
        sendMessage();
    }
});