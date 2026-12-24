
const mongoose = require("mongoose");

const ballSchema = new mongoose.Schema({
    matchId: {
        type: String,
        required: true
    },
    matchCycle: {
        type: Number,
        default: 1
    },
    seq: {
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
    ball: {
        type: Number,
        required: true
    },
    runs: {
        type: Number,
        default: 0
    },
    wicket: {
        type: Boolean,
        default: false
    },
    extra: {
        type: String,
        enum: ["none", "wide", "no-ball"],
        default: "none"
    },
    isLegal: {
        type: Boolean,
        default: true
    },
    totalRuns: {
        type: Number,
        required: true
    },
    totalWickets: {
        type: Number,
        required: true
    },
    commentary: {
        type: String,
        default: ""
    }
}, {
    timestamps: true
});

ballSchema.index(
    { matchId: 1, seq: 1 },
    { unique: true }
);
ballSchema.index({
    matchId: 1,
    matchCycle: 1,
    innings: 1,
    over: 1
});
module.exports = mongoose.model("Ball", ballSchema);
