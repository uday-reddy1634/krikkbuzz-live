const Prediction = require("../models/Prediction");
const Ball = require("../models/Ball");

const getCategory = (runs) => {
    if (runs <= 5) return "0-5";
    if (runs <= 10) return "6-10";
    return "11+";
};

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
            $set: { status: "locked" }
        },
        { session }
    );
};

const evaluatePredictions = async (ball, session) => {
    const filter = {
        matchId: ball.matchId,
        matchCycle: ball.matchCycle,
        innings: ball.innings,
        over: ball.over
    };

    const balls = await Ball.find(filter).session(session);

    const totalRuns = balls.reduce((total, delivery) => {
        return total + delivery.runs;
    }, 0);

    const actualCategory = getCategory(totalRuns);

    const predictions = await Prediction.find({
        ...filter,
        status: "locked"
    }).session(session);

    for (const prediction of predictions) {
        const isCorrect = prediction.prediction === actualCategory;

        prediction.actualRuns = totalRuns;
        prediction.status = isCorrect ? "correct" : "incorrect";
        prediction.points = isCorrect ? 10 : 0;

        await prediction.save({ session });
    }
};

module.exports = {
    getCategory,
    lockPredictions,
    evaluatePredictions
};