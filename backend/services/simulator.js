const Prediction = require("../models/Prediction");

const {
    lockPredictions,
    evaluatePredictions
} = require("./predictionService");
const mongoose = require("mongoose");
const Match = require("../models/Match");
const Ball = require("../models/Ball");
const { broadcastBall } = require("./websocket");
let timer = null;
let isRunning = false;

// Create demo match
const createDemoMatch = async () => {
    const match = await Match.findOneAndUpdate(
        { matchId: "demo" },
        {
            $setOnInsert: {
                matchId: "demo",
                team1: "India",
                team2: "Australia",
                battingTeam: "India",
                bowlingTeam: "Australia",
                totalOvers: 20,
                status: "live"
            }
        },
        {
            upsert: true,
            returnDocument: "after",
            setDefaultsOnInsert: true
        }
    );

    return match;
};

// Generate random ball outcome
const generateOutcome = () => {
    const outcomes = [
        0, 0, 0,
        1, 1, 1, 1,
        2, 2, 3,
        4, 4, 6,
        "W", "WD", "NB"
    ];

    const index = Math.floor(
        Math.random() * outcomes.length
    );

    return outcomes[index];
};

// Generate ball commentary
const getCommentary = (outcome) => {
    switch (outcome) {
        case 0:
            return "Dot ball! No run scored.";
        case 1:
            return "A quick single.";
        case 2:
            return "Good running! Two runs.";
        case 3:
            return "Three runs scored.";
        case 4:
            return "FOUR! Excellent boundary.";
        case 6:
            return "SIX! What a massive hit!";
        case "W":
            return "WICKET! The batter is out.";
        case "WD":
            return "Wide ball! One extra run.";
        case "NB":
            return "No-ball! One extra run.";
        default:
            return "Ball delivered.";
    }
};

// Generate and save one delivery
const simulateBall = async () => {
    if (isRunning) return null;

    isRunning = true;
    let session;

    try {
        session = await mongoose.startSession();

        let savedBall;

        await session.withTransaction(async () => {
            const match = await Match.findOne({
                matchId: "demo"
            }).session(session);

            if (!match) {
                throw new Error("Demo match not found");
            }

            // Restart completed demo match
            if (match.status === "completed") {
                match.matchCycle = (match.matchCycle || 1) + 1;
                match.runs = 0;
                match.wickets = 0;
                match.balls = 0;
                match.innings = 1;
                match.target = null;
                match.result = "";
                match.battingTeam = match.team1;
                match.bowlingTeam = match.team2;
                match.status = "live";
            }

            const outcome = generateOutcome();

            let runs = 0;
            let wicket = false;
            let extra = "none";
            let isLegal = true;

            const over = Math.floor(match.balls / 6);
            const ball = (match.balls % 6) + 1;

            if (outcome === "W") {
                wicket = true;
                match.wickets++;
            } else if (outcome === "WD") {
                runs = 1;
                extra = "wide";
                isLegal = false;
            } else if (outcome === "NB") {
                runs = 1;
                extra = "no-ball";
                isLegal = false;
            } else {
                runs = outcome;
            }

            match.runs += runs;

            if (isLegal) {
                match.balls++;
            }

            match.lastSeq++;

            const ballEvent = new Ball({
                matchId: match.matchId,
                matchCycle: match.matchCycle || 1,
                seq: match.lastSeq,
                innings: match.innings,
                over,
                ball,
                runs,
                wicket,
                extra,
                isLegal,
                totalRuns: match.runs,
                totalWickets: match.wickets,
                commentary: getCommentary(outcome)
            });

            await ballEvent.save({ session });
            await lockPredictions(ballEvent, session);

            // Check whether innings has ended
            const inningsEnded =
                match.balls >= match.totalOvers * 6 ||
                match.wickets >= 10;
            const chaseCompleted =
                match.innings === 2 && match.runs >= match.target;

            const overCompleted =
                isLegal && match.balls % 6 === 0;

            if (overCompleted) {
                await evaluatePredictions(ballEvent, session);
            }
            if (inningsEnded || chaseCompleted) {
                await Prediction.updateMany({
                    matchId: match.matchId,
                    matchCycle: match.matchCycle || 1,
                    innings: match.innings,
                    status: { $in: ["pending", "locked"] }
                },
                {
                    $set: {
                        status: "cancelled",
                        points: 0
                    }
                },
                { session });
            }
            // Second innings: successful chase
            if (
                match.innings === 2 &&
                match.runs >= match.target
            ) {
                match.status = "completed";

                match.result =
                    `${match.battingTeam} won by ` +
                    `${10 - match.wickets} wickets`;
            }

            // First innings completed
            else if (
                match.innings === 1 &&
                inningsEnded
            ) {
                match.target = match.runs + 1;
                match.innings = 2;

                const previousBattingTeam =
                    match.battingTeam;

                match.battingTeam = match.bowlingTeam;
                match.bowlingTeam = previousBattingTeam;

                match.runs = 0;
                match.wickets = 0;
                match.balls = 0;
            }

            // Second innings completed
            else if (
                match.innings === 2 &&
                inningsEnded
            ) {
                match.status = "completed";

                if (match.runs === match.target - 1) {
                    match.result = "Match tied";
                } else {
                    const margin =
                        match.target - 1 - match.runs;

                    match.result =
                        `${match.bowlingTeam} won by ` +
                        `${margin} runs`;
                }
            }

            await match.save({ session });

            savedBall = ballEvent.toObject();
        });

        console.log(
            `Ball ${savedBall.seq}: ` +
            `${savedBall.commentary} | ` +
            `Score: ${savedBall.totalRuns}/` +
            `${savedBall.totalWickets}`
        );
        broadcastBall(savedBall);
        return savedBall;

    } catch (error) {
        console.error(
            "Simulation error:",
            error.message
        );

        return null;

    } finally {
        if (session) {
            await session.endSession();
        }

        isRunning = false;
    }
};

// Start automatic simulation
const startSimulator = async () => {
    if (timer) return;

    await createDemoMatch();

    console.log("Cricket simulator started");

    timer = setInterval(async () => {
        await simulateBall();
    }, 3000);
};

// Stop automatic simulation
const stopSimulator = () => {
    if (timer) {
        clearInterval(timer);
        timer = null;
    }

    console.log("Cricket simulator stopped");
};

module.exports = {
    createDemoMatch,
    simulateBall,
    startSimulator,
    stopSimulator
};
