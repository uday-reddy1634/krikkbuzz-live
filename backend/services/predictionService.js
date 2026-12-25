const Prediction = require("../models/Prediction");
const Ball = require("../models/Ball");

const BUCKETS = ["0-5", "6-10", "11+"];

// Convert total over runs into a prediction bucket
const getCategory = (runs) => {

    if (runs <= 5) return "0-5";

    if (runs <= 10) return "6-10";

    return "11+";
};

// Calculate points
const getPoints = (predictedCategory, actualCategory) => {

    const predictedIndex = BUCKETS.indexOf(predictedCategory);

    const actualIndex = BUCKETS.indexOf(actualCategory);

    if (predictedIndex === -1 || actualIndex === -1) {
        return 0;
    }

    const difference = Math.abs(
        predictedIndex - actualIndex
    );

    // Correct prediction
    if (difference === 0) {
        return 10;
    }

    // Adjacent bucket
    if (difference === 1) {
        return 3;
    }

    // Incorrect prediction
    return 0;
};

// Lock predictions when the first delivery is bowled
const lockPredictions = async (ball, session) => {

    await Prediction.updateMany(
        {
            matchId: ball.matchId,
            matchCycle: ball.matchCycle,
            innings: ball.innings,
            over: ball.over,
            status: "pending"
        },
        {
            $set: {
                status: "locked"
            }
        },
        {
            session
        }
    );
};

// Evaluate predictions when the over is completed
const evaluatePredictions = async (ball, session) => {

    const filter = {
        matchId: ball.matchId,
        matchCycle: ball.matchCycle,
        innings: ball.innings,
        over: ball.over
    };

    const balls = await Ball.find(filter)
        .session(session);

    const totalRuns = balls.reduce(
        (total, delivery) => {
            return total + delivery.runs;
        },
        0
    );

    const actualCategory = getCategory(totalRuns);

    const predictions = await Prediction.find({
        ...filter,
        status: "locked"
    }).session(session);

    for (const prediction of predictions) {

        const points = getPoints(
            prediction.prediction,
            actualCategory
        );

        prediction.actualRuns = totalRuns;

        prediction.status =
            points === 10
                ? "correct"
                : "incorrect";

        prediction.points = points;

        await prediction.save({ session });
    }
};

module.exports = {
    getCategory,
    getPoints,
    lockPredictions,
    evaluatePredictions
};