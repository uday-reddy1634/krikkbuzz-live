const mongoose = require("mongoose");

const Prediction = require("../models/Prediction");
const Match = require("../models/Match");
const Ball = require("../models/Ball");

const {
    lockPredictions,
    evaluatePredictions
} = require("./predictionService");

const { broadcastBall } = require("./websocket");

const {
    queueBallCommentary,
    generateAIResponse
} = require("./aiService");

let timer = null;
let isRunning = false;

let pendingInningsSummary = null;
let lastPublishedSummarySeq = 0;

let summaryAIInFlight = false;
let summaryRequestsToday = 0;
let summaryRequestDay = "";

const configuredSummaryLimit = Number(
    process.env.AI_SUMMARY_DAILY_LIMIT ?? 10
);

const SUMMARY_DAILY_LIMIT =
    Number.isSafeInteger(configuredSummaryLimit) &&
    configuredSummaryLimit >= 0
        ? configuredSummaryLimit
        : 10;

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

// Standard commentary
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

// Reset daily summary request counter
const resetSummaryCounter = () => {
    const today = new Date()
        .toISOString()
        .slice(0, 10);

    if (summaryRequestDay !== today) {
        summaryRequestDay = today;
        summaryRequestsToday = 0;
    }
};

// Generate an innings summary without blocking live scoring
const generateInningsSummary = async (info) => {
    try {
        const deliveries = await Ball.find({
            matchId: info.matchId,
            matchCycle: info.matchCycle,
            innings: info.innings,
            seq: { $lte: info.sourceSeq }
        })
            .select("runs wicket extra isLegal")
            .lean();

        const fours = deliveries.filter(
            (ball) => ball.isLegal && ball.runs === 4
        ).length;

        const sixes = deliveries.filter(
            (ball) => ball.isLegal && ball.runs === 6
        ).length;

        const extras = deliveries.reduce(
            (total, ball) =>
                total + (
                    ball.extra !== "none"
                        ? ball.runs
                        : 0
                ),
            0
        );

        const dotBalls = deliveries.filter(
            (ball) =>
                ball.isLegal &&
                ball.runs === 0
        ).length;

        const overs =
            `${Math.floor(info.legalBalls / 6)}.` +
            `${info.legalBalls % 6}`;

        const runRate = info.legalBalls > 0
            ? (
                (info.runs * 6) /
                info.legalBalls
            ).toFixed(2)
            : "0.00";

        // All numerical facts are calculated by the backend.
        const facts = {
            score:
                `${info.battingTeam} finished on ` +
                `${info.runs}/${info.wickets} ` +
                `after ${overs} overs.`,

            boundaries:
                `The innings included ${fours} fours ` +
                `and ${sixes} sixes.`,

            extras:
                `${extras} extra runs were recorded.`,

            dotBalls:
                `${dotBalls} legal deliveries produced no runs.`,

            runRate:
                `The innings run rate was ${runRate}.`,

            outcome: info.innings === 1
                ? `${info.bowlingTeam} need ` +
                  `${info.runs + 1} runs to win.`
                : info.result || "The innings has ended."
        };

        // Default summary if AI quota is exhausted
        let highlights = [
            facts.score,
            facts.boundaries,
            facts.outcome
        ];

        let aiGenerated = false;

        resetSummaryCounter();

        if (
            !summaryAIInFlight &&
            summaryRequestsToday < SUMMARY_DAILY_LIMIT
        ) {
            summaryAIInFlight = true;
            summaryRequestsToday++;

            try {
                const prompt = `
You are a cricket match analyst.

Select the three most useful highlights
for the completed innings.

Available verified facts:
${JSON.stringify(facts)}

Return only a JSON array of exactly three
different fact keys.

You must include "score" and "outcome".

Choose one additional key from:
"boundaries", "extras", "dotBalls", "runRate".

Do not invent any facts or numbers.

Example:
["score", "boundaries", "outcome"]
`;

                const response = await generateAIResponse(
                    prompt,
                    "cricket"
                );

                const cleanResponse = response
                    .replace(/^```(?:json)?\s*/i, "")
                    .replace(/\s*```$/, "")
                    .trim();

                const selectedKeys = JSON.parse(cleanResponse);

                const allowedKeys = Object.keys(facts);

                const valid =
                    Array.isArray(selectedKeys) &&
                    selectedKeys.length === 3 &&
                    new Set(selectedKeys).size === 3 &&
                    selectedKeys.includes("score") &&
                    selectedKeys.includes("outcome") &&
                    selectedKeys.every(
                        (key) => allowedKeys.includes(key)
                    );

                if (valid) {
                    highlights = selectedKeys.map(
                        (key) => facts[key]
                    );

                    aiGenerated = true;
                }

            } catch (error) {
                console.error(
                    "AI innings summary unavailable:",
                    error.message
                );

                // Continue using verified standard summary
            } finally {
                summaryAIInFlight = false;
            }
        }

        const summary = {
            sourceSeq: info.sourceSeq,
            matchCycle: info.matchCycle,
            innings: info.innings,
            battingTeam: info.battingTeam,
            highlights,
            aiGenerated
        };

        // Persist summary on the completed innings' final ball
        await Ball.updateOne(
            {
                matchId: info.matchId,
                matchCycle: info.matchCycle,
                seq: info.sourceSeq
            },
            {
                $set: {
                    inningsSummary: summary
                }
            }
        );

        // Attach summary to the next available live delivery
        if (
            summary.sourceSeq > lastPublishedSummarySeq &&
            (
                !pendingInningsSummary ||
                summary.sourceSeq >
                    pendingInningsSummary.sourceSeq
            )
        ) {
            pendingInningsSummary = summary;
        }

        console.log(
            `${aiGenerated ? "AI" : "Standard"} innings summary ` +
            `generated for cycle ${info.matchCycle}, ` +
            `innings ${info.innings}`
        );

    } catch (error) {
        console.error(
            "Innings summary generation failed:",
            error.message
        );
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
        let completedInnings = null;

        const summaryToPublish = pendingInningsSummary;

        await session.withTransaction(async () => {
            completedInnings = null;

            const match = await Match.findOne({
                matchId: "demo"
            }).session(session);

            if (!match) {
                throw new Error("Demo match not found");
            }

            // Restart completed demo match
            if (match.status === "completed") {
                match.matchCycle =
                    (match.matchCycle || 1) + 1;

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

            const inningsEnded =
                match.balls >= match.totalOvers * 6 ||
                match.wickets >= 10;

            const chaseCompleted =
                match.innings === 2 &&
                match.target != null &&
                match.runs >= match.target;

            const finishedInnings =
                inningsEnded || chaseCompleted;

            // Preserve innings statistics before resetting
            if (finishedInnings) {
                completedInnings = {
                    matchId: match.matchId,
                    matchCycle: match.matchCycle || 1,
                    sourceSeq: match.lastSeq,
                    innings: match.innings,
                    battingTeam: match.battingTeam,
                    bowlingTeam: match.bowlingTeam,
                    runs: match.runs,
                    wickets: match.wickets,
                    legalBalls: match.balls,
                    result: ""
                };
            }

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
                commentary: getCommentary(outcome),
                inningsEnded: finishedInnings,
                inningsSummary: summaryToPublish || null
            });

            await ballEvent.save({ session });

            await lockPredictions(
                ballEvent,
                session
            );

            // Evaluate a completed over
            const overCompleted =
                isLegal &&
                match.balls % 6 === 0;

            if (overCompleted) {
                await evaluatePredictions(
                    ballEvent,
                    session
                );
            }

            // Cancel predictions for overs that were not completed
            if (finishedInnings) {
                await Prediction.updateMany(
                    {
                        matchId: match.matchId,
                        matchCycle: match.matchCycle || 1,
                        innings: match.innings,
                        status: {
                            $in: ["pending", "locked"]
                        }
                    },
                    {
                        $set: {
                            status: "cancelled",
                            points: 0
                        }
                    },
                    { session }
                );
            }

            // Second innings: successful chase
            if (chaseCompleted) {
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

            if (completedInnings) {
                completedInnings.result = match.result;
            }

            await match.save({ session });

            savedBall = ballEvent.toObject();
        });

        if (!savedBall) {
            return null;
        }

        if (summaryToPublish) {
            lastPublishedSummarySeq = Math.max(
                lastPublishedSummarySeq,
                summaryToPublish.sourceSeq
            );

            if (pendingInningsSummary === summaryToPublish) {
                pendingInningsSummary = null;
            }
        }

        console.log(
            `Ball ${savedBall.seq}: ` +
            `${savedBall.commentary} | ` +
            `Score: ${savedBall.totalRuns}/` +
            `${savedBall.totalWickets}`
        );

        // Broadcast immediately
        broadcastBall(savedBall);

        // Generate AI commentary in the background
        queueBallCommentary(savedBall);

        // Generate innings summary in the background
        if (completedInnings) {
            void generateInningsSummary(completedInnings);
        }

        return savedBall;

    } catch (error) {
        console.error(
            "Simulation error:",
            error.message
        );

        return null;

    } finally {
        try {
            if (session) {
                await session.endSession();
            }
        } finally {
            isRunning = false;
        }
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