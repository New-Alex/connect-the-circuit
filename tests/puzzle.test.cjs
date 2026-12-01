const { test } = require('node:test');
const assert = require('node:assert/strict');
const { training, rounds, makeBoard, rotate, powered, terminalCount, discount, secondsLeft } = require('../puzzle.js');

test('every circuit starts incomplete and both terminals can be powered', () => {
  assert.equal(rounds.length, 5);
  const sources = new Set(rounds.map(level => makeBoard(level).source));
  assert.equal(sources.size, 5);
  for (const level of [training, ...rounds]) {
    assert.ok(terminalCount(makeBoard(level)) < 2);
    const board = makeBoard(level, true);
    assert.equal(terminalCount(board), 2);
    assert.equal(powered(board).size, new Set(level.paths.flat()).size);
  }
});

test('a terminal requires connections in both directions', () => {
  const board = makeBoard(training, true);
  board.masks[6] = rotate(board.masks[6]);
  assert.equal(terminalCount(board), 1);
  assert.equal(powered(board).has(7), false);
});

test('a trace cannot wrap over the side of the board', () => {
  const masks = Array(16).fill(0);
  masks[3] = 2;
  masks[4] = 8;
  assert.deepEqual([...powered({ masks, source: 3 })], [3]);
});

test('four clockwise rotations restore every tile', () => {
  for (let mask = 0; mask < 16; mask += 1) {
    assert.equal(rotate(rotate(rotate(rotate(mask)))), mask);
  }
});

test('points map to discounts capped at ten percent', () => {
  for (let count = 0; count <= 10; count += 1) assert.equal(discount(count * 10), count);
  assert.equal(discount(150), 10);
  assert.equal(discount(-10), 0);
});

test('the timer rounds up and never goes below zero', () => {
  assert.equal(secondsLeft(90_000, 1), 90);
  assert.equal(secondsLeft(90_000, 89_999), 1);
  assert.equal(secondsLeft(90_000, 90_000), 0);
  assert.equal(secondsLeft(90_000, 150_000), 0);
});
