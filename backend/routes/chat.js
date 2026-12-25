const express = require("express");

const ChatMessage = require("../models/ChatMessage");
const User = require("../models/User");
const Match = require("../models/Match");

const {
    authenticate,
    isAdmin
} = require("../middleware/auth");

const {
    checkRateLimit,
    moderateMessage
} = require("../services/chatService");

const {
    broadcastChat,
    broadcastChatDelete
} = require("../services/websocket");

const router = express.Router();

// Send a chat message
const sendChatMessage = async (req, res) => {

    try {

        const body = req.body || {};

        const isMatchRoute =
            req.params.matchId !== undefined;

        const matchId = isMatchRoute
            ? req.params.matchId
            : body.matchId;

        const message = isMatchRoute
            ? body.text
            : body.message;

        // Only fans can send messages
        if (req.user.role !== "fan") {

            return res.status(403).json({
                message: "Only fans can send messages"
            });
        }

        // Validate input
        if (
            typeof matchId !== "string" ||
            !/^[a-zA-Z0-9_-]{1,80}$/.test(matchId) ||
            typeof message !== "string" ||
            !message.trim()
        ) {

            return res.status(400).json({
                message: "Match ID and message are required"
            });
        }

        const normalizedMessage = message.trim();

        if (normalizedMessage.length > 300) {

            return res.status(400).json({
                message: "Message cannot exceed 300 characters"
            });
        }

        // Maximum 5 messages in 10 seconds
        if (!checkRateLimit(req.user.id)) {

            res.set("Retry-After", "10");

            return res.status(429).json({
                message:
                    "Rate limit exceeded. Maximum 5 messages per 10 seconds."
            });
        }

        // Verify match
        const match = await Match.findOne({
            matchId
        }).lean();

        if (!match) {

            return res.status(404).json({
                message: "Match not found"
            });
        }

        // Verify user
        const user = await User.findById(
            req.user.id
        ).lean();

        if (!user) {

            return res.status(404).json({
                message: "User not found"
            });
        }

        // AI moderation
        let moderation;

        try {

            moderation = await moderateMessage(
                normalizedMessage
            );

        } catch (error) {

            console.error("Chat moderation unavailable");

            return res.status(503).json({
                message:
                    "Chat moderation is temporarily unavailable. Please try again shortly."
            });
        }

        // Reject abusive messages
        if (!moderation.allowed) {

            return res.status(422).json({
                message: moderation.reason
            });
        }

        // Save approved message
        const chatMessage = await ChatMessage.create({
            matchId,
            userId: user._id,
            username: user.name,
            message: normalizedMessage
        });

        // Broadcast approved message to connected fans
        broadcastChat(chatMessage);

        res.status(201).json({
            message: "Chat message sent successfully",
            chatMessage
        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to send chat message"
        });
    }
};

// Existing frontend chat endpoint
router.post(
    "/",
    authenticate,
    sendChatMessage
);

// Get chat history
const getChatHistory = async (req, res) => {

    try {

        const matchId = req.params.matchId;

        if (
            !/^[a-zA-Z0-9_-]{1,80}$/.test(matchId)
        ) {

            return res.status(400).json({
                message: "Invalid match ID"
            });
        }

        const messages = await ChatMessage.find({
            matchId,
            isDeleted: false
        })
            .sort({
                createdAt: -1,
                _id: -1
            })
            .limit(50)
            .lean();

        res.status(200).json(
            messages.reverse()
        );

    } catch (error) {

        res.status(500).json({
            message: "Failed to fetch chat messages"
        });
    }
};

router.get("/:matchId", getChatHistory);

// Admin delete chat message
router.delete(
    "/:messageId",
    authenticate,
    isAdmin,
    async (req, res) => {

        try {

            const { messageId } = req.params;

            if (!/^[a-fA-F0-9]{24}$/.test(messageId)) {

                return res.status(400).json({
                    message: "Invalid message ID"
                });
            }

            const chatMessage =
                await ChatMessage.findOneAndUpdate(
                    {
                        _id: messageId,
                        isDeleted: false
                    },
                    {
                        $set: {
                            isDeleted: true
                        }
                    },
                    {
                        returnDocument: "after"
                    }
                );

            if (!chatMessage) {

                return res.status(404).json({
                    message:
                        "Message not found or already deleted"
                });
            }

            broadcastChatDelete(chatMessage);

            res.status(200).json({
                message: "Chat message deleted successfully",
                messageId: chatMessage._id
            });

        } catch (error) {

            res.status(500).json({
                message: "Failed to delete chat message"
            });
        }
    }
);

// Share handlers with match routes
router.sendChatMessage = sendChatMessage;
router.getChatHistory = getChatHistory;

module.exports = router;