const delay = (ms) => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

const outcomes = [
  0, 0, 0,
  1, 1, 1, 1,
  2, 2, 3,
  4, 4, 6,
  "W", "WD", "NB"
];

const commentary = {
  0: "Dot ball! No run scored.",
  1: "A quick single.",
  2: "Good running! Two runs.",
  3: "Three runs scored.",
  4: "FOUR! Excellent boundary.",
  6: "SIX! What a massive hit!",
  W: "WICKET! The batter is out.",
  WD: "Wide ball! One extra run.",
  NB: "No-ball! One extra run."
};

export async function startOfflineSimulator(onMessage, signal) {
  let seq = 0;
  let matchCycle = 1;
  let innings = 1;
  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;
  let target = null;
  let battingTeam = "India";
  let bowlingTeam = "Australia";

  while (!signal?.aborted) {

    // Wait for three seconds before generating a delivery
    await delay(3000);

    if (signal?.aborted) break;

    const outcome =
      outcomes[Math.floor(Math.random() * outcomes.length)];

    let ballRuns = 0;
    let wicket = false;
    let extra = "none";
    let isLegal = true;

    const over = Math.floor(legalBalls / 6);
    const ball = (legalBalls % 6) + 1;

    if (outcome === "W") {
      wickets++;
      wicket = true;
    } else if (outcome === "WD") {
      ballRuns = 1;
      extra = "wide";
      isLegal = false;
    } else if (outcome === "NB") {
      ballRuns = 1;
      extra = "no-ball";
      isLegal = false;
    } else {
      ballRuns = outcome;
    }

    runs += ballRuns;

    if (isLegal) {
      legalBalls++;
    }

    seq++;

    const inningsEnded =
      legalBalls >= 120 || wickets >= 10;

    const chaseCompleted =
      innings === 2 && runs >= target;

    const matchCompleted =
      innings === 2 && (inningsEnded || chaseCompleted);

    let result = "";

    if (matchCompleted) {
      if (chaseCompleted) {
        result = `${battingTeam} won by ${10 - wickets} wickets`;
      } else if (runs === target - 1) {
        result = "Match tied";
      } else {
        result = `${bowlingTeam} won by ${target - 1 - runs} runs`;
      }
    }

    const payload = {
      type: "ball",
      seq,

      data: {
        matchId: "demo",
        matchCycle,
        seq,
        innings,
        over,
        ball,
        runs: ballRuns,
        wicket,
        extra,
        isLegal,
        totalRuns: runs,
        totalWickets: wickets,
        commentary: commentary[outcome],
        createdAt: new Date().toISOString()
      },

      match: {
        matchId: "demo",
        matchCycle,
        team1: "India",
        team2: "Australia",
        battingTeam,
        bowlingTeam,
        innings,
        runs,
        wickets,
        balls: legalBalls,
        overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
        totalOvers: 20,
        target,
        lastSeq: seq,

        runRate: legalBalls > 0
          ? Number(((runs / legalBalls) * 6).toFixed(2))
          : 0,

        status: matchCompleted ? "completed" : "live",
        result
      },

      source: "offline-demo"
    };

    // Deliver JSON to the frontend
    onMessage(JSON.stringify(payload));

    // Start second innings
    if (innings === 1 && inningsEnded) {
      target = runs + 1;
      innings = 2;
      battingTeam = "Australia";
      bowlingTeam = "India";

      runs = 0;
      wickets = 0;
      legalBalls = 0;
    }

    // Restart completed match
    else if (matchCompleted) {
      matchCycle++;
      innings = 1;
      battingTeam = "India";
      bowlingTeam = "Australia";

      runs = 0;
      wickets = 0;
      legalBalls = 0;
      target = null;
    }
  }
}