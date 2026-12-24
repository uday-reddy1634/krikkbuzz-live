
const mongoose = require("mongoose");

const matchSchema = new mongoose.Schema({
    matchId: {
        type: String,
        required: true,
        unique: true
    },
    matchCycle: {
        type: Number,
        default: 1,
    },
    team1: {
        type: String,
        required: true
    },
    team2: {
        type: String,
        required: true
    },
    battingTeam: {
        type: String,
        required: true
    },
    bowlingTeam: {
        type: String,
        required: true
    },
    runs: {
        type: Number,
        default: 0
    },
    wickets: {
        type: Number,
        default: 0
    },
    balls: {
        type: Number,
        default: 0
    },
    innings: {
        type: Number,
        default: 1
    },
    target: {
        type: Number,
        default: null
    },
    totalOvers: {
        type: Number,
        default: 20
    },
    status: {
        type: String,
        enum: ["upcoming", "live", "completed"],
        default: "upcoming"
    },
    lastSeq: {
        type: Number,
        default: 0
    },
    result: {
        type: String,
        default: ""
    }
}, {
    timestamps: true
});

module.exports = mongoose.model("Match", matchSchema);
