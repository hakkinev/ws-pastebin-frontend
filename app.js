const WS_URL = "wss://ws-pastebin-backend.onrender.com/?token="
const token = localStorage.getItem("authToken")
const statusEl = document.getElementById("status")
const textEl = document.getElementById("text")

let ws = null   // WS-instans

// skapa WS-uppkoppling
function connect() {
    if (!token) {
        alert("Ingen JWT hittad. Logga in först.")
        return
    }

    // WebSocket med JWT som query
    ws = new WebSocket(WS_URL + encodeURIComponent(token))

    // connect
    ws.onopen = () => {
        statusEl.innerText = "Connected"
        console.log("WebSocket connected")
    }

    // disconnect
    ws.onclose = () => {
        statusEl.innerText = "Disconnected"
        console.log("WebSocket disconnected")
    }

    // felmeddelanden
    ws.onerror = (err) => {
        statusEl.innerText = "Error"
        console.log("WebSocket error", err)
    }

    // meddelande tas emot
    ws.onmessage = (event) => {
        const data = JSON.parse(event.data)

        // visa i textrutan
        if (data.type === "text") {
            textEl.value = data.text
        }
    }
}

// skicka text till servern när man skriver
textEl.addEventListener("input", () => {
    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(textEl.value)
    }
})

document.getElementById("connectBtn").addEventListener("click", connect)
document.getElementById("reconnectBtn").addEventListener("click", connect)