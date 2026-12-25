const { WebSocketServer, WebSocket } = require("ws");
const Ball = require("../models/Ball");
const Match = require("../models/Match");

let wss;

const HEARTBEAT_INTERVAL = 10000;
const MAX_CONNECTIONS = 100;
const MAX_PENDING_BALLS = 1000;
const MAX_BUFFERED_BYTES = 2 * 1024 * 1024;

const initializeWebSocket = (server) => {

    const allowedOrigins = (process.env.CLIENT_URL || "")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);

    if (process.env.NODE_ENV !== "production") {
        allowedOrigins.push(
            "http://localhost:5173",
            "http://127.0.0.1:5173"
        );
    }

    wss = new WebSocketServer({
        server,
        path: "/ws",
        maxPayload: 16 * 1024,

        verifyClient: (info, done) => {
            const origin = info.origin;

            if (origin && !allowedOrigins.includes(origin)) {
                return done(false, 403, "Origin not allowed");
            }

            if (wss && wss.clients.size >= MAX_CONNECTIONS) {
                return done(false, 503, "Connection limit reached");
            }

            done(true);
        }
    });

    // Detect disconnected clients
    const heartbeat = setInterval(() => {
        wss.clients.forEach((socket) => {

            if (socket.isAlive === false) {
                socket.terminate();
                return;
            }

            if (socket.readyState === WebSocket.OPEN) {
                socket.isAlive = false;
                socket.ping();
            }
        });
    }, HEARTBEAT_INTERVAL);

    wss.on("close", () => {
        clearInterval(heartbeat);
    });

    wss.on("connection", async (socket, request) => {

        socket.isAlive = true;

        socket.on("pong", () => {
            socket.isAlive = true;
        });

        socket.on("close", () => {
            socket.pendingBalls = [];
            console.log("WebSocket client disconnected");
        });

        socket.on("error", () => {
            console.error("WebSocket client error");
        });

        const url = new URL(request.url, "http://localhost");

        const matchId = url.searchParams.get("matchId") || "demo";
        const since = Number(url.searchParams.get("since") ?? 0);

        if (!Number.isSafeInteger(since) || since < 0) {
            socket.close(1008, "Invalid sequence number");
            return;
        }

        if (!/^[a-zA-Z0-9_-]{1,80}$/.test(matchId)) {
            socket.close(1008, "Invalid match ID");
            return;
        }

        socket.matchId = matchId;
        socket.lastSeq = since;
        socket.readyForLive = false;
        socket.pendingBalls = [];

        console.log("WebSocket client connected:", matchId);

        try {
            const match = await Match.findOne({ matchId })
                .select("lastSeq")
                .lean();

            if (socket.readyState !== WebSocket.OPEN) {
                return;
            }

            if (!match) {
                socket.close(1008, "Match not found");
                return;
            }

            if (since > match.lastSeq) {
                socket.close(1008, "Invalid replay sequence");
                return;
            }

            // Replay stored deliveries using a cursor
            const cursor = Ball.find({
                matchId,
                seq: {
                    $gt: since,
                    $lte: match.lastSeq
                }
            })
                .sort({ seq: 1 })
                .lean()
                .cursor();

            try {
                for await (const ball of cursor) {
                    if (!sendBall(socket, ball)) {
                        return;
                    }
                }
            } finally {
                await cursor.close();
            }

            if (socket.readyState !== WebSocket.OPEN) {
                return;
            }

            socket.pendingBalls.sort((a, b) => a.seq - b.seq);

            for (const ball of socket.pendingBalls) {
                if (!sendBall(socket, ball)) {
                    return;
                }
            }

            socket.pendingBalls = [];
            socket.readyForLive = true;

        } catch (error) {
            console.error("WebSocket replay failed");

            if (socket.readyState === WebSocket.OPEN) {
                socket.close(1011, "Replay failed");
            }
        }
    });

    console.log("WebSocket server initialized");
};

// Safely send WebSocket messages
const sendMessage = (socket, payload) => {

    if (socket.readyState !== WebSocket.OPEN) {
        return false;
    }

    if (socket.bufferedAmount > MAX_BUFFERED_BYTES) {
        socket.terminate();
        return false;
    }

    socket.send(JSON.stringify(payload));

    return true;
};

// Send ball without duplicates
const sendBall = (socket, ball) => {

    if (socket.readyState !== WebSocket.OPEN) {
        return false;
    }

    if (ball.seq <= socket.lastSeq) {
        return true;
    }

    const sent = sendMessage(socket, {
        type: "ball",
        seq: ball.seq,
        data: ball
    });

    if (sent) {
        socket.lastSeq = ball.seq;
    }

    return sent;
};

// Broadcast live ball
const broadcastBall = (ball) => {

    if (!wss) return;

    wss.clients.forEach((socket) => {

        if (
            socket.readyState === WebSocket.OPEN &&
            socket.matchId === ball.matchId
        ) {
            if (socket.readyForLive) {
                sendBall(socket, ball);
            } else {

                if (
                    socket.pendingBalls.length >=
                    MAX_PENDING_BALLS
                ) {
                    socket.terminate();
                    return;
                }

                socket.pendingBalls.push(ball);
            }
        }
    });
};

// Broadcast fan chat
const broadcastChat = (chatMessage) => {

    if (!wss) return;

    wss.clients.forEach((socket) => {

        if (
            socket.readyState === WebSocket.OPEN &&
            socket.matchId === chatMessage.matchId
        ) {
            sendMessage(socket, {
                type: "chat",
                data: chatMessage
            });
        }
    });
};

// Broadcast deleted chat message
const broadcastChatDelete = (chatMessage) => {

    if (!wss) return;

    wss.clients.forEach((socket) => {

        if (
            socket.readyState === WebSocket.OPEN &&
            socket.matchId === chatMessage.matchId
        ) {
            sendMessage(socket, {
                type: "chat_deleted",
                data: {
                    messageId: chatMessage._id,
                    matchId: chatMessage.matchId
                }
            });
        }
    });
};
// Broadcast AI commentary without duplicating ball events
const broadcastCommentary = (ball) => {

    if (!wss) return;

    wss.clients.forEach((socket) => {

        if (
            socket.readyState === WebSocket.OPEN &&
            socket.matchId === ball.matchId
        ) {

            sendMessage(socket, {
                type: "commentary",

                data: {
                    matchId: ball.matchId,
                    matchCycle: ball.matchCycle,
                    seq: ball.seq,
                    aiCommentary: ball.aiCommentary
                }
            });
        }
    });
};
module.exports = {
    initializeWebSocket,
    broadcastBall,
    broadcastChat,
    broadcastChatDelete,
    broadcastCommentary
};