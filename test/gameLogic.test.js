'use strict';

const GameLogic = require('../src/gameLogic');

/** Deterministic RNG that replays a fixed sequence (looping). */
function seededRng(values) {
    let i = 0;
    return function () {
        const v = values[i % values.length];
        i++;
        return v;
    };
}

describe('Tic-Tac-Toe', () => {
    const { calculateTicTacToeWinner, isTicTacToeBoardFull, getTicTacToeStatus,
        getNextPlayer, createEmptyTicTacToeBoard } = GameLogic;

    test('createEmptyTicTacToeBoard returns nine blank cells', () => {
        const board = createEmptyTicTacToeBoard();
        expect(board).toHaveLength(9);
        expect(board.every((c) => c === '')).toBe(true);
    });

    test('getNextPlayer alternates between X and O', () => {
        expect(getNextPlayer('X')).toBe('O');
        expect(getNextPlayer('O')).toBe('X');
    });

    test('detects a row win', () => {
        const board = ['X', 'X', 'X', '', '', '', '', '', ''];
        expect(calculateTicTacToeWinner(board)).toBe('X');
    });

    test('detects a column win', () => {
        const board = ['O', '', '', 'O', '', '', 'O', '', ''];
        expect(calculateTicTacToeWinner(board)).toBe('O');
    });

    test('detects both diagonal wins', () => {
        expect(calculateTicTacToeWinner(['X', '', '', '', 'X', '', '', '', 'X'])).toBe('X');
        expect(calculateTicTacToeWinner(['', '', 'O', '', 'O', '', 'O', '', ''])).toBe('O');
    });

    test('returns null when there is no winner', () => {
        expect(calculateTicTacToeWinner(createEmptyTicTacToeBoard())).toBeNull();
        expect(calculateTicTacToeWinner(['X', 'O', 'X', '', '', '', '', '', ''])).toBeNull();
    });

    test('isTicTacToeBoardFull reflects remaining moves', () => {
        expect(isTicTacToeBoardFull(['X', 'O', 'X', 'O', 'X', 'O', 'O', 'X', 'O'])).toBe(true);
        expect(isTicTacToeBoardFull(['X', 'O', 'X', 'O', 'X', 'O', 'O', 'X', ''])).toBe(false);
    });

    test('getTicTacToeStatus reports winner, draw, and in-progress', () => {
        expect(getTicTacToeStatus(['X', 'X', 'X', '', '', '', '', '', '']))
            .toEqual({ winner: 'X', draw: false, over: true });
        expect(getTicTacToeStatus(['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X']))
            .toEqual({ winner: null, draw: true, over: true });
        expect(getTicTacToeStatus(createEmptyTicTacToeBoard()))
            .toEqual({ winner: null, draw: false, over: false });
    });

    test('a win takes precedence over a full board', () => {
        // Full board that also contains a winning line.
        const board = ['X', 'X', 'X', 'O', 'O', 'X', 'X', 'O', 'O'];
        const status = getTicTacToeStatus(board);
        expect(status.winner).toBe('X');
        expect(status.draw).toBe(false);
    });
});

describe('Snake', () => {
    const { isSnakeCollision, nextSnakeState, getNextSnakeDirection,
        createInitialSnakeState, SNAKE_MAX_X, SNAKE_MAX_Y } = GameLogic;

    test('createInitialSnakeState places snake and food on the grid', () => {
        const state = createInitialSnakeState(seededRng([0, 0]));
        expect(state.snake).toEqual([[10, 7]]);
        expect(state.dir).toEqual([1, 0]);
        expect(state.score).toBe(0);
        expect(state.dead).toBe(false);
        expect(state.food[0]).toBeGreaterThanOrEqual(0);
        expect(state.food[0]).toBeLessThanOrEqual(SNAKE_MAX_X);
        expect(state.food[1]).toBeLessThanOrEqual(SNAKE_MAX_Y);
    });

    test('isSnakeCollision detects walls on every edge', () => {
        expect(isSnakeCollision([], [-1, 5])).toBe(true);
        expect(isSnakeCollision([], [SNAKE_MAX_X + 1, 5])).toBe(true);
        expect(isSnakeCollision([], [5, -1])).toBe(true);
        expect(isSnakeCollision([], [5, SNAKE_MAX_Y + 1])).toBe(true);
    });

    test('isSnakeCollision detects self-collision but allows free cells', () => {
        const snake = [[5, 5], [5, 6], [5, 7]];
        expect(isSnakeCollision(snake, [5, 6])).toBe(true);
        expect(isSnakeCollision(snake, [6, 5])).toBe(false);
    });

    test('moving into empty space advances without growing', () => {
        const state = { snake: [[10, 7], [9, 7]], dir: [1, 0], food: [0, 0], score: 3, dead: false };
        const next = nextSnakeState(state);
        expect(next.snake).toEqual([[11, 7], [10, 7]]);
        expect(next.score).toBe(3);
        expect(next.ate).toBe(false);
        expect(next.dead).toBe(false);
    });

    test('does not mutate the input state', () => {
        const state = { snake: [[10, 7]], dir: [1, 0], food: [0, 0], score: 0, dead: false };
        nextSnakeState(state);
        expect(state.snake).toEqual([[10, 7]]);
        expect(state.score).toBe(0);
    });

    test('eating food grows the snake, increments score, and relocates food', () => {
        const state = { snake: [[10, 7]], dir: [1, 0], food: [11, 7], score: 0, dead: false };
        const next = nextSnakeState(state, seededRng([0.5, 0.5]));
        expect(next.ate).toBe(true);
        expect(next.score).toBe(1);
        expect(next.snake).toEqual([[11, 7], [10, 7]]);
        expect(next.food).not.toEqual([11, 7]);
        expect(next.food).toEqual([Math.floor(0.5 * 21), Math.floor(0.5 * 16)]);
    });

    test('running into a wall kills the snake', () => {
        const state = { snake: [[SNAKE_MAX_X, 7]], dir: [1, 0], food: [0, 0], score: 2, dead: false };
        const next = nextSnakeState(state);
        expect(next.dead).toBe(true);
        expect(next.score).toBe(2);
    });

    test('a dead snake stays dead', () => {
        const state = { snake: [[10, 7]], dir: [1, 0], food: [0, 0], score: 5, dead: true };
        const next = nextSnakeState(state);
        expect(next.dead).toBe(true);
        expect(next.snake).toEqual([[10, 7]]);
    });

    test('getNextSnakeDirection maps arrow keys and blocks reversal', () => {
        expect(getNextSnakeDirection([1, 0], 'ArrowUp')).toEqual([0, -1]);
        expect(getNextSnakeDirection([1, 0], 'ArrowDown')).toEqual([0, 1]);
        expect(getNextSnakeDirection([0, 1], 'ArrowLeft')).toEqual([-1, 0]);
        expect(getNextSnakeDirection([0, 1], 'ArrowRight')).toEqual([1, 0]);
        // Reversal is ignored (moving right cannot immediately turn left).
        expect(getNextSnakeDirection([1, 0], 'ArrowLeft')).toEqual([1, 0]);
        expect(getNextSnakeDirection([0, 1], 'ArrowUp')).toEqual([0, 1]);
        // Unknown key keeps direction.
        expect(getNextSnakeDirection([1, 0], 'Enter')).toEqual([1, 0]);
    });
});

describe('Memory', () => {
    const { createMemoryDeck, isMemoryComplete, isMemoryMatch, MEMORY_VALUES } = GameLogic;

    test('deck contains each value exactly twice', () => {
        const deck = createMemoryDeck(MEMORY_VALUES, seededRng([0]));
        expect(deck).toHaveLength(MEMORY_VALUES.length * 2);
        MEMORY_VALUES.forEach((v) => {
            expect(deck.filter((c) => c === v)).toHaveLength(2);
        });
    });

    test('deck shuffle is deterministic for a fixed rng', () => {
        const a = createMemoryDeck(['a', 'b', 'c'], seededRng([0.1, 0.9, 0.4, 0.7, 0.2]));
        const b = createMemoryDeck(['a', 'b', 'c'], seededRng([0.1, 0.9, 0.4, 0.7, 0.2]));
        expect(a).toEqual(b);
    });

    test('isMemoryMatch compares faces at distinct indices', () => {
        const cards = ['🍎', '🍌', '🍎'];
        expect(isMemoryMatch(cards, 0, 2)).toBe(true);
        expect(isMemoryMatch(cards, 0, 1)).toBe(false);
        expect(isMemoryMatch(cards, 0, 0)).toBe(false);
    });

    test('isMemoryComplete only when every card is matched', () => {
        expect(isMemoryComplete([true, true, true])).toBe(true);
        expect(isMemoryComplete([true, false, true])).toBe(false);
        expect(isMemoryComplete([])).toBe(false);
    });
});

describe('Downloads / subscription', () => {
    const { canSaveGame, addDownloadedGame, shouldOpenDownloadLink } = GameLogic;

    test('unpaid visitor gets one free download', () => {
        expect(canSaveGame([], false)).toBe(true);
        expect(canSaveGame(['A'], false)).toBe(false);
    });

    test('paid visitor can always save', () => {
        expect(canSaveGame([], true)).toBe(true);
        expect(canSaveGame(['A', 'B', 'C'], true)).toBe(true);
    });

    test('addDownloadedGame appends new games without mutating input', () => {
        const games = ['A'];
        const updated = addDownloadedGame(games, 'B');
        expect(updated).toEqual(['A', 'B']);
        expect(games).toEqual(['A']);
    });

    test('addDownloadedGame ignores duplicates', () => {
        const games = ['A', 'B'];
        const updated = addDownloadedGame(games, 'A');
        expect(updated).toEqual(['A', 'B']);
    });

    test('shouldOpenDownloadLink respects the free quota and paid state', () => {
        expect(shouldOpenDownloadLink([], false)).toBe(true);
        expect(shouldOpenDownloadLink(['A'], false)).toBe(true);
        expect(shouldOpenDownloadLink(['A', 'B'], false)).toBe(false);
        expect(shouldOpenDownloadLink(['A', 'B', 'C'], true)).toBe(true);
    });
});
