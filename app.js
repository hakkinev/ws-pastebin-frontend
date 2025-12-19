const WS_URL = "wss://ws-pastebin-backend.onrender.com/?token="
let token = localStorage.getItem("authToken")
let refreshToken = localStorage.getItem("refreshToken")
const statusEl = document.getElementById("status")
const textEl = document.getElementById("text")

let ws = null   // WS-instans

async function refreshAccessToken() {

    // man kan inte förnya sessionen utan refresh token
    if (!refreshToken) return false

    // fråga Virtual Board backend för ny access token
    const res = await fetch("https://virtualboardbe.onrender.com/users/refresh", {
        method: "POST",
        headers: {
            Authorization: "Bearer " + refreshToken
        }
    })

    // om refresh failar måste användaren logga in på nytt
    if (!res.ok) {
        console.log("Refresh failed", await res.text())
        return false
    }

    const data = await res.json()

    // spara ny access token
    localStorage.setItem("authToken", data.accessToken)
    token = data.accessToken

    return true
}


// skapa WS-uppkoppling
function connect() {

    // uppdatera token varje gång man kopplar upp sig
    token = localStorage.getItem("authToken") // access token

    if (!token) {
        alert("Ingen access token hittad. Logga in först.")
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
    ws.onclose = async (event) => {
        statusEl.innerText = "Disconnected"
        console.log("WebSocket disconnected")

        // om servern stängde pga att access token gått ut
        if (event.code === 4003) {
            statusEl.innerText = "Session expired - refreshing..."

            // försök refresh, om ok - > reconnect
            const ok = await refreshAccessToken()

            if (ok) {
                statusEl.innerText = "Reconnecting..."
                connect()
            } else {
                alert("Sessionen gick ut. Logga in på nytt.")
            }
        }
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

document.getElementById("logoutBtn").addEventListener("click", async () => {

    refreshToken = localStorage.getItem("refreshToken")// hämta refresh token

    // om refresh token finns, backend raderar den
    if (refreshToken) {
        await fetch("https://virtualboardbe.onrender.com/users/logout", {
            method: "POST",
            headers: {
                Authorization: "Bearer " + refreshToken
            }
        })
    }

    // rensa båda tokens från ls
    localStorage.removeItem("authToken")
    localStorage.removeItem("refreshToken")

    // stäng WebSocket
    if (ws) {
        ws.close()
    }

    // ladda om sidan som utloggad
    location.reload()
})