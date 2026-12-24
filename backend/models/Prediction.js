const mongoose = require("mongoose");

const predictionSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    matchId: {
        type: String,
        required: true
    },
    matchCycle: {
        type: Number,
        required: true
    },
    innings: {
        type: Number,
        required: true
    },
    over: {
        type: Number,
        required: true
    },
    prediction: {
        type: String,
        enum: ["0-5", "6-10", "11+"],
        required: true
    },
    actualRuns: {
        type: Number,
        default: null
    },
    status: {
        type: String,
        enum: ["pending", "locked", "correct", "incorrect", "cancelled"],
        default: "pending"
    },
    points: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

predictionSchema.index({
    userId: 1,
    matchId: 1,
    matchCycle: 1,
    innings: 1,
    over: 1
}, {
    unique: true
});

module.exports = mongoose.model("Prediction", predictionSchema);