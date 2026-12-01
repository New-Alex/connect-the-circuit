(function () {
  'use strict';
  const SIZE = 4;
  const directions = [[-1, 0], [0, 1], [1, 0], [0, -1]];
  const training = { paths: [[4, 5, 1, 2], [4, 5, 6, 7]], turns: { 5: 1 } };
  const rounds = [
    { paths: [[4, 5, 1, 2, 3], [4, 5, 6, 10, 11]], turns: { 5: 1, 6: 3 } },
    { paths: [[8, 9, 5, 1, 0], [8, 9, 10, 14, 15]], turns: { 9: 2, 1: 1, 10: 1 } },
    { paths: [[7, 6, 2, 1, 0], [7, 6, 10, 9, 13, 12]], turns: { 6: 1, 9: 3, 13: 2 } },
    { paths: [[11, 10, 6, 2, 3], [11, 10, 9, 5, 4]], turns: { 10: 3, 6: 1, 5: 2, 9: 1 } },
    { paths: [[13, 9, 5, 1, 2, 3], [13, 9, 10, 14, 15]], turns: { 9: 1, 1: 2, 10: 3, 14: 1 } },
  ];

  function neighbor(index, direction) {
    const [dy, dx] = directions[direction];
    const y = Math.floor(index / SIZE) + dy;
    const x = index % SIZE + dx;
    return y >= 0 && y < SIZE && x >= 0 && x < SIZE ? y * SIZE + x : -1;
  }

  function rotate(mask) {
    return ((mask << 1) & 15) | (mask >> 3);
  }

  function makeBoard(level, solved = false) {
    const source = level.paths[0][0];
    const terminals = level.paths.map(path => path.at(-1));
    const masks = Array(SIZE * SIZE).fill(0);
    for (const path of level.paths) {
      for (let i = 1; i < path.length; i += 1) {
        const from = path[i - 1];
        const to = path[i];
        const direction = directions.findIndex((_, cardinal) => neighbor(from, cardinal) === to);
        if (direction < 0) throw new Error('Board path crosses a grid boundary');
        masks[from] |= 1 << direction;
        masks[to] |= 1 << ((direction + 2) % 4);
      }
    }
    if (!solved) {
      for (const [index, turns] of Object.entries(level.turns)) {
        for (let i = 0; i < turns; i += 1) masks[index] = rotate(masks[index]);
      }
    }
    return { source, terminals, masks };
  }

  function powered(board) {
    const seen = new Set([board.source]);
    const queue = [board.source];
    for (const cell of queue) {
      for (let side = 0; side < directions.length; side += 1) {
        if (!(board.masks[cell] & (1 << side))) continue;
        const next = neighbor(cell, side);
        if (next < 0 || seen.has(next) || !(board.masks[next] & (1 << ((side + 2) % 4)))) continue;
        seen.add(next);
        queue.push(next);
      }
    }
    return seen;
  }

  function terminalCount(board) {
    const connected = powered(board);
    return board.terminals.filter(index => connected.has(index)).length;
  }

  function discount(score) {
    return Math.min(10, Math.max(0, Math.floor(score / 10)));
  }

  function secondsLeft(deadline, now) {
    return Math.max(0, Math.ceil((deadline - now) / 1000));
  }

  const api = { SIZE, training, rounds, makeBoard, rotate, powered, terminalCount, discount, secondsLeft };
  if (typeof module !== 'undefined') module.exports = api;
  else globalThis.CircuitPuzzle = api;
}());
