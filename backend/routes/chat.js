const express = require("express");
const ChatMessage = require("../models/ChatMessage");
const User = require("../models/User");
const Match = require("../models/Match");
const { authenticate, isAdmin } = require("../middleware/auth");

const {
    containsBlockedWords,
    checkRateLimit
} = require("../services/chatService");

const { broadcastChat, broadcastChatDelete } = require("../services/websocket");

const router = express.Router();

// Send a chat message
router.post("/", authenticate, async (req, res) => {
    try {
        const { matchId, message } = req.body;

        if (req.user.role !== "fan") {
            return res.status(403).json({
                message: "Only fans can send messages"
            });
        }

        if (
            typeof matchId !== "string" ||
            typeof message !== "string" ||
            !message.trim()
        ) {
            return res.status(400).json({
                message: "Match ID and message are required"
            });
        }

        if (message.trim().length > 300) {
            return res.status(400).json({
                message: "Message cannot exceed 300 characters"
            });
        }

        const match = await Match.findOne({ matchId });

        if (!match) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (containsBlockedWords(message)) {
            return res.status(400).json({
                message: "Inappropriate language is not allowed"
            });
        }

        if (!checkRateLimit(req.user.id)) {
            return res.status(429).json({
                message: "Please wait 3 seconds before sending another message"
            });
        }

        const chatMessage = await ChatMessage.create({
            matchId,
            userId: user._id,
            username: user.name,
            message: message.trim()
        });

        // Broadcast message to connected fans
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
});

// Get chat history
router.get("/:matchId", async (req, res) => {
    try {
        const messages = await ChatMessage.find({
            matchId: req.params.matchId,
            isDeleted: false
        })
        .sort({ createdAt: -1, _id: -1 })
        .limit(50);

        res.status(200).json(messages.reverse());

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch chat messages"
        });
    }
});
// Admin delete chat message
router.delete("/:messageId", authenticate, isAdmin, async (req, res) => {
    try {
        const { messageId } = req.params;

        if (!/^[a-fA-F0-9]{24}$/.test(messageId)) {
            return res.status(400).json({
                message: "Invalid message ID"
            });
        }

        const chatMessage = await ChatMessage.findOneAndUpdate(
            {
                _id: messageId,
                isDeleted: false
            },
            {
                $set: { isDeleted: true }
            },
            {
                returnDocument: "after"
            }
        );

        if (!chatMessage) {
            return res.status(404).json({
                message: "Message not found or already deleted"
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
});
module.exports = router;