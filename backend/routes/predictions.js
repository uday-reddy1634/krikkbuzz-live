const express = require("express");
const mongoose = require("mongoose");

const Prediction = require("../models/Prediction");
const Match = require("../models/Match");
const Ball = require("../models/Ball");
const User = require("../models/User");

const { authenticate } = require("../middleware/auth");

const router = express.Router();

const VALID_BUCKETS = ["0-5", "6-10", "11+"];

// Submit a prediction
const submitPrediction = async (req, res) => {

    const body = req.body || {};

    const isMatchRoute = req.params.matchId !== undefined;

    const matchId = isMatchRoute
        ? req.params.matchId
        : body.matchId;

    const {
        matchCycle,
        innings,
        over
    } = body;

    const prediction = isMatchRoute
        ? body.bucket
        : body.prediction;

    if (req.user.role !== "fan") {
        return res.status(403).json({
            message: "Only fans can submit predictions"
        });
    }

    const validCycle =
        isMatchRoute && matchCycle === undefined
            ? true
            : Number.isSafeInteger(matchCycle) &&
              matchCycle >= 1;

    if (
        typeof matchId !== "string" ||
        !/^[a-zA-Z0-9_-]{1,80}$/.test(matchId) ||
        !validCycle ||
        ![1, 2].includes(innings) ||
        !Number.isSafeInteger(over) ||
        over < 0 ||
        !VALID_BUCKETS.includes(prediction)
    ) {
        return res.status(400).json({
            message: "Invalid prediction or target over"
        });
    }

    let session;

    try {

        session = await mongoose.startSession();

        let savedPrediction;

        await session.withTransaction(async () => {

            const match = await Match.findOneAndUpdate(
                {
                    matchId,
                    status: "live"
                },
                {
                    $inc: { __v: 1 }
                },
                {
                    session,
                    returnDocument: "after"
                }
            );

            if (!match) {
                throw new Error("No live match found");
            }

            const currentOver = Math.floor(match.balls / 6);

            const nextOver = currentOver + 1;

            if (
                (
                    matchCycle !== undefined &&
                    matchCycle !== match.matchCycle
                ) ||
                innings !== match.innings
            ) {
                throw new Error("Prediction target has changed");
            }

            if (over >= match.totalOvers) {
                throw new Error("No upcoming over available");
            }

            // Preserve existing frontend behaviour
            if (!isMatchRoute && over !== nextOver) {
                throw new Error("Prediction target has changed");
            }

            // New match-specific API
            if (isMatchRoute) {

                if (
                    over !== currentOver &&
                    over !== nextOver
                ) {
                    throw new Error(
                        "Prediction target has changed"
                    );
                }

                // Check whether the requested over has started
                const existingDelivery = await Ball.exists({
                    matchId: match.matchId,
                    matchCycle: match.matchCycle,
                    innings: match.innings,
                    over
                }).session(session);

                if (existingDelivery) {
                    throw new Error("Prediction window is locked");
                }
            }

            const records = await Prediction.create([
                {
                    userId: req.user.id,
                    matchId: match.matchId,
                    matchCycle: match.matchCycle,
                    innings: match.innings,
                    over,
                    prediction
                }
            ], { session });

            savedPrediction = records[0];

        });

        res.status(201).json({
            message: "Prediction submitted successfully",
            prediction: {
                ...savedPrediction.toObject(),
                bucket: savedPrediction.prediction
            }
        });

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                message: "You already predicted this over"
            });
        }

        if (error.message === "Prediction target has changed") {
            return res.status(409).json({
                message:
                    "Prediction target has changed. Refresh and try again."
            });
        }

        if (error.message === "Prediction window is locked") {
            return res.status(409).json({
                message: error.message
            });
        }

        if ([
            "No live match found",
            "No upcoming over available"
        ].includes(error.message)) {
            return res.status(400).json({
                message: error.message
            });
        }

        res.status(500).json({
            message: "Prediction submission failed"
        });

    } finally {

        if (session) {
            await session.endSession();
        }
    }
};

// Existing frontend prediction endpoint
router.post("/", authenticate, submitPrediction);

// Get logged-in fan's predictions
router.get("/my", authenticate, async (req, res) => {

    try {

        const predictions = await Prediction.find({
            userId: req.user.id
        })
            .sort({ createdAt: -1 })
            .lean();

        res.status(200).json(predictions);

    } catch (error) {

        res.status(500).json({
            message: "Failed to fetch predictions"
        });
    }
});

// Leaderboard handler
const getLeaderboard = async (req, res) => {

    try {

        const matchId = req.params.matchId;

        if (
            matchId !== undefined &&
            !/^[a-zA-Z0-9_-]{1,80}$/.test(matchId)
        ) {
            return res.status(400).json({
                message: "Invalid match ID"
            });
        }

        const filter = {
            status: {
                $in: ["correct", "incorrect"]
            }
        };

        // Match-specific leaderboard
        if (matchId !== undefined) {
            filter.matchId = matchId;
        }

        const leaderboard = await Prediction.aggregate([
            {
                $match: filter
            },
            {
                $group: {
                    _id: "$userId",

                    totalPoints: {
                        $sum: "$points"
                    },

                    totalPredictions: {
                        $sum: 1
                    },

                    correctPredictions: {
                        $sum: {
                            $cond: [
                                {
                                    $eq: [
                                        "$status",
                                        "correct"
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    }
                }
            },
            {
                $lookup: {
                    from: User.collection.name,
                    localField: "_id",
                    foreignField: "_id",
                    as: "user"
                }
            },
            {
                $unwind: "$user"
            },
            {
                $project: {
                    _id: 0,
                    userId: "$_id",
                    name: "$user.name",
                    totalPoints: 1,
                    totalPredictions: 1,
                    correctPredictions: 1
                }
            },
            {
                $sort: {
                    totalPoints: -1,
                    correctPredictions: -1,
                    userId: 1
                }
            }
        ]);

        const rankedLeaderboard = leaderboard.map(
            (fan, index) => ({
                rank: index + 1,
                ...fan
            })
        );

        res.status(200).json(rankedLeaderboard);

    } catch (error) {

        res.status(500).json({
            message: "Failed to fetch leaderboard"
        });
    }
};

// Existing frontend leaderboard endpoint
router.get("/leaderboard", getLeaderboard);

// Share handlers with match routes
router.submitPrediction = submitPrediction;
router.getLeaderboard = getLeaderboard;

module.exports = router;