const Prediction = require("../models/Prediction");
const Ball = require("../models/Ball");

const BUCKETS = ["0-5", "6-10", "11+"];

// Convert total over runs into a prediction bucket
const getCategory = (runs) => {
    if (runs <= 5) return "0-5";
    if (runs <= 10) return "6-10";
    return "11+";
};

// Calculate prediction points
const getPoints = (predictedCategory, actualCategory) => {
    const predictedIndex = BUCKETS.indexOf(predictedCategory);
    const actualIndex = BUCKETS.indexOf(actualCategory);

    if (predictedIndex === -1 || actualIndex === -1) {
        return 0;
    }

    const difference = Math.abs(
        predictedIndex - actualIndex
    );

    if (difference === 0) return 10;
    if (difference === 1) return 3;

    return 0;
};

// Lock predictions when an over starts
const lockPredictions = async (ball, session) => {

    // Skip unnecessary database operations after
    // the first legal delivery.
    // Wides and no-balls can repeat delivery number 1.
    if (ball.ball !== 1) {
        return;
    }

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
        { session }
    );
};

// Evaluate predictions after an over completes
const evaluatePredictions = async (ball, session) => {

    const filter = {
        matchId: ball.matchId,
        matchCycle: ball.matchCycle,
        innings: ball.innings,
        over: ball.over
    };

    // Check for locked predictions first
    const predictions = await Prediction.find({
        ...filter,
        status: "locked"
    })
        .select("_id prediction")
        .session(session)
        .lean();

    // Skip further database operations when
    // there are no predictions to evaluate.
    if (predictions.length === 0) {
        return;
    }

    // Retrieve only the required runs field
    const balls = await Ball.find(filter)
        .select("runs")
        .session(session)
        .lean();

    const totalRuns = balls.reduce(
        (total, delivery) => total + delivery.runs,
        0
    );

    const actualCategory = getCategory(totalRuns);

    // Prepare all prediction updates together
    const operations = predictions.map((prediction) => {

        const points = getPoints(
            prediction.prediction,
            actualCategory
        );

        return {
            updateOne: {
                filter: {
                    _id: prediction._id,
                    status: "locked"
                },
                update: {
                    $set: {
                        actualRuns: totalRuns,
                        status: points === 10
                            ? "correct"
                            : "incorrect",
                        points
                    }
                }
            }
        };
    });

    // Save all results in a single bulk operation
    await Prediction.bulkWrite(
        operations,
        { session }
    );
};

module.exports = {
    getCategory,
    getPoints,
    lockPredictions,
    evaluatePredictions
};