const express = require("express");

const Match = require("../models/Match");
const Ball = require("../models/Ball");

const {
    authenticate,
    isAdmin
} = require("../middleware/auth");

const {
    simulateBall
} = require("../services/simulator");

const {
    submitPrediction,
    getLeaderboard
} = require("./predictions");

const {
    sendChatMessage,
    getChatHistory
} = require("./chat");

const {
    askMatch,
    aiLimiter
} = require("./ai");

const router = express.Router();

// Get all matches
router.get("/", async (req, res) => {

    try {

        const matches = await Match.find().lean();

        res.status(200).json(matches);

    } catch (error) {

        res.status(500).json({
            message: "Failed to fetch matches"
        });
    }
});

// Get a specific match
router.get("/:matchId", async (req, res) => {

    try {

        const match = await Match.findOne({
            matchId: req.params.matchId
        }).lean();

        if (!match) {

            return res.status(404).json({
                message: "Match not found"
            });
        }

        const overs =
            `${Math.floor(match.balls / 6)}.${match.balls % 6}`;

        res.status(200).json({
            ...match,
            overs
        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to fetch match"
        });
    }
});

// Get ball events
router.get("/:matchId/balls", async (req, res) => {

    try {

        const matchId = req.params.matchId;

        const since = Number(req.query.since ?? 0);

        const currentCycle =
            req.query.currentCycle === "true";

        if (
            !Number.isSafeInteger(since) ||
            since < 0
        ) {

            return res.status(400).json({
                message: "Invalid sequence number"
            });
        }

        const match = await Match.findOne({
            matchId
        }).lean();

        if (!match) {

            return res.status(404).json({
                message: "Match not found"
            });
        }

        const filter = {
            matchId,

            seq: {
                $gt: since,
                $lte: match.lastSeq
            }
        };

        // Load only current match cycle when requested
        if (currentCycle) {

            filter.matchCycle = match.matchCycle;
        }

        const balls = await Ball.find(filter)
            .sort({ seq: 1 })
            .lean();

        res.status(200).json({
            balls
        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to fetch ball events"
        });
    }
});

// Submit a match-specific prediction
router.post(
    "/:matchId/predictions",
    authenticate,
    submitPrediction
);

// Get match-specific leaderboard
router.get(
    "/:matchId/leaderboard",
    getLeaderboard
);

// Send a match-specific chat message
router.post(
    "/:matchId/chat",
    authenticate,
    sendChatMessage
);

// Get match-specific chat history
router.get(
    "/:matchId/chat",
    getChatHistory
);

// AI Ask the Match endpoint
router.post(
    "/:matchId/ask",
    aiLimiter,
    askMatch
);

// Admin-only manual ball simulation
router.post(
    "/:matchId/simulate",
    authenticate,
    isAdmin,

    async (req, res) => {

        try {

            if (req.params.matchId !== "demo") {

                return res.status(404).json({
                    message: "Demo match not found"
                });
            }

            const ball = await simulateBall();

            if (!ball) {

                return res.status(503).json({
                    message:
                        "Simulation unavailable. Try again."
                });
            }

            res.status(200).json({
                message: "Ball simulated successfully",
                ball
            });

        } catch (error) {

            res.status(500).json({
                message: "Simulation failed"
            });
        }
    }
);

module.exports = router;