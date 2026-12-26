const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");

const BASE = (
    process.env.TEST_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const email = `test-${randomUUID()}@example.com`;
const password = `Test-${randomUUID()}`;

let token;
let passed = 0;
let failed = 0;

async function request(path, method = "GET", body) {
    const headers = {};

    if (body !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${BASE}${path}`, {
        method,
        headers,
        body: body === undefined
            ? undefined
            : JSON.stringify(body),
        signal: AbortSignal.timeout(90000)
    });

    const data = await response.json();

    return {
        status: response.status,
        data
    };
}

async function check(name, action) {
    try {
        await action();
        passed++;
        console.log(`PASS | ${name}`);
    } catch (error) {
        failed++;
        console.log(`FAIL | ${name}: ${error.message}`);
    }
}

async function main() {
    console.log(`Testing API: ${BASE}`);

    await check("Health check", async () => {
        const result = await request("/api/health");

        assert.equal(result.status, 200);
        assert.equal(result.data.status, "ok");
    });

    await check("Signup returns JWT and fan role", async () => {
        const result = await request(
            "/api/auth/signup",
            "POST",
            {
                name: "Automated Test Fan",
                email,
                password
            }
        );

        assert.equal(result.status, 201);
        assert.ok(result.data.token);
        assert.equal(result.data.user.role, "fan");

        token = result.data.token;
    });

    await check("Login returns JWT", async () => {
        const result = await request(
            "/api/auth/login",
            "POST",
            { email, password }
        );

        assert.equal(result.status, 200);
        assert.ok(result.data.token);

        token = result.data.token;
    });

    await check("Match list", async () => {
        const result = await request("/api/matches");

        assert.equal(result.status, 200);
        assert.ok(Array.isArray(result.data));
    });

    await check("Demo match", async () => {
        const result = await request("/api/matches/demo");

        assert.equal(result.status, 200);
        assert.equal(result.data.matchId, "demo");
    });

    await check("Sequenced ball response", async () => {
        const match = await request("/api/matches/demo");

        assert.equal(match.status, 200);

        const since = Math.max(
            0,
            match.data.lastSeq - 5
        );

        const result = await request(
            `/api/matches/demo/balls?since=${since}`
        );

        assert.equal(result.status, 200);
        assert.ok(Array.isArray(result.data.balls));

        let previous = since;

        for (const ball of result.data.balls) {
            assert.equal(ball.seq, previous + 1);
            previous = ball.seq;
        }
    });

    await check("Prediction endpoint", async () => {
        let result;

        for (let attempt = 0; attempt < 3; attempt++) {
            const match = await request("/api/matches/demo");

            const over = Math.floor(match.data.balls / 6) + 1;

            if (
                match.data.status !== "live" ||
                over >= match.data.totalOvers
            ) {
                await new Promise(resolve =>
                    setTimeout(resolve, 6000)
                );
                continue;
            }

            result = await request(
                "/api/matches/demo/predictions",
                "POST",
                {
                    innings: match.data.innings,
                    matchCycle: match.data.matchCycle,
                    over,
                    bucket: "6-10"
                }
            );

            if (result.status !== 409) break;
        }

        assert.ok(result, "No valid prediction window available");
        assert.equal(result.status, 201);
    });

    await check("Leaderboard endpoint", async () => {
        const result = await request(
            "/api/matches/demo/leaderboard"
        );

        assert.equal(result.status, 200);
    });

    await check("Fan chat", async () => {
        const result = await request(
            "/api/matches/demo/chat",
            "POST",
            { text: "Great match!" }
        );

        assert.equal(result.status, 201);
    });

    await check("Abusive chat blocked", async () => {
        const result = await request(
            "/api/matches/demo/chat",
            "POST",
            { text: "You are an idiot." }
        );

        assert.equal(result.status, 422);
    });

    await check("Ask the match", async () => {
        const result = await request(
            "/api/matches/demo/ask",
            "POST",
            { question: "What is the current score?" }
        );

        assert.equal(result.status, 200);
        assert.equal(typeof result.data.answer, "string");
        assert.ok(result.data.answer.trim());
    });

    await check("Fan cannot simulate manually", async () => {
        const result = await request(
            "/api/matches/demo/simulate",
            "POST",
            {}
        );

        assert.equal(result.status, 403);
    });

    console.log("\n========== CONTRACT TEST RESULTS ==========");
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Result: ${failed === 0 ? "PASS" : "FAIL"}`);

    process.exitCode = failed === 0 ? 0 : 1;
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
