const express = require("express");
const mongoose = require("mongoose");
const Prediction = require("../models/Prediction");
const Match = require("../models/Match");
const User = require("../models/User");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

// Submit a prediction
router.post("/", authenticate, async (req, res) => {
    const {
        matchId,
        matchCycle,
        innings,
        over,
        prediction
    } = req.body || {};

    if (req.user.role !== "fan") {
        return res.status(403).json({
            message: "Only fans can submit predictions"
        });
    }

    if (
        typeof matchId !== "string" ||
        !/^[a-zA-Z0-9_-]{1,80}$/.test(matchId) ||
        !Number.isSafeInteger(matchCycle) ||
        matchCycle < 1 ||
        ![1, 2].includes(innings) ||
        !Number.isSafeInteger(over) ||
        over < 0 ||
        !["0-5", "6-10", "11+"].includes(prediction)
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
                { matchId, status: "live" },
                { $inc: { __v: 1 } },
                { session, returnDocument: "after" }
            );

            if (!match) {
                throw new Error("No live match found");
            }

            const nextOver = Math.floor(match.balls / 6) + 1;

            // Verify that the selected target is still available
            if (
                matchCycle !== match.matchCycle ||
                innings !== match.innings ||
                over !== nextOver
            ) {
                throw new Error("Prediction target has changed");
            }

            if (nextOver >= match.totalOvers) {
                throw new Error("No upcoming over available");
            }

            const records = await Prediction.create([{
                userId: req.user.id,
                matchId: match.matchId,
                matchCycle: match.matchCycle,
                innings: match.innings,
                over: nextOver,
                prediction
            }], { session });

            savedPrediction = records[0];
        });

        res.status(201).json({
            message: "Prediction submitted successfully",
            prediction: savedPrediction
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "You already predicted this over"
            });
        }

        if (error.message === "Prediction target has changed") {
            return res.status(409).json({
                message: "Prediction target has changed. Refresh and try again."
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
});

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

// Get leaderboard
router.get("/leaderboard", async (req, res) => {
    try {
        const leaderboard = await Prediction.aggregate([
            {
                $match: {
                    status: { $in: ["correct", "incorrect"] }
                }
            },
            {
                $group: {
                    _id: "$userId",
                    totalPoints: { $sum: "$points" },
                    totalPredictions: { $sum: 1 },
                    correctPredictions: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "correct"] },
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
            { $unwind: "$user" },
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
});

module.exports = router;