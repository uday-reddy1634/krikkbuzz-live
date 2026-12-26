const test = require("node:test");
const assert = require("node:assert/strict");

const {
    getCategory,
    getPoints
} = require("../services/predictionService");

test("Runs from 0 to 5 belong to the 0-5 bucket", () => {
    assert.equal(getCategory(0), "0-5");
    assert.equal(getCategory(5), "0-5");
});

test("Runs from 6 to 10 belong to the 6-10 bucket", () => {
    assert.equal(getCategory(6), "6-10");
    assert.equal(getCategory(10), "6-10");
});

test("Runs greater than 10 belong to the 11+ bucket", () => {
    assert.equal(getCategory(11), "11+");
    assert.equal(getCategory(25), "11+");
});

test("Exact predictions receive 10 points", () => {
    assert.equal(getPoints("0-5", "0-5"), 10);
    assert.equal(getPoints("6-10", "6-10"), 10);
    assert.equal(getPoints("11+", "11+"), 10);
});

test("Adjacent predictions receive 3 points", () => {
    assert.equal(getPoints("0-5", "6-10"), 3);
    assert.equal(getPoints("6-10", "0-5"), 3);
    assert.equal(getPoints("6-10", "11+"), 3);
    assert.equal(getPoints("11+", "6-10"), 3);
});

test("Non-adjacent predictions receive zero points", () => {
    assert.equal(getPoints("0-5", "11+"), 0);
    assert.equal(getPoints("11+", "0-5"), 0);
});

test("Invalid prediction categories receive zero points", () => {
    assert.equal(getPoints("invalid", "0-5"), 0);
    assert.equal(getPoints("0-5", "invalid"), 0);
});
