const API_URL = "http://localhost:3000/api";

async function register() {
    const username = document.getElementById("registerUsername").value;
    const password = document.getElementById("registerPassword").value;
    const message = document.getElementById("message");

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            message.innerText = data.message;
            return;
        }

        message.style.color = "green";
        message.innerText = "Dang ky thanh cong, dang chuyen sang dang nhap...";

        setTimeout(() => {
            window.location.href = "login.html";
        }, 1000);

    } catch (error) {
        message.innerText = "Khong ket noi duoc server";
    }
}

async function login() {
    const username = document.getElementById("loginUsername").value;
    const password = document.getElementById("loginPassword").value;
    const message = document.getElementById("message");

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            message.innerText = data.message;
            return;
        }

        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));

        window.location.href = "chat-server1.html";
        //de demo can chuyen thanh chat-sever2.html hoac mo server 2 thu cong 
        // de chay thi cu run dev server 1 truoc rồi cd lại server, set PORT=3001 roi run dev

    } catch (error) {
        message.innerText = "Khong ket noi duoc server";
    }
}