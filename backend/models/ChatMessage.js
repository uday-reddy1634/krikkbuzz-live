const mongoose = require("mongoose");

const chatMessageSchema = new mongoose.Schema({
    matchId: {
        type: String,
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    username: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true,
        trim: true,
        maxlength: 300
    },
    isDeleted: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

chatMessageSchema.index({
    matchId: 1,
    createdAt: -1
});

module.exports = mongoose.model(
    "ChatMessage",
    chatMessageSchema
);