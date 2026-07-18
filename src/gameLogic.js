/**
 * Pure, DOM-free game and business logic for MR GAME.
 *
 * These functions were extracted from the inline <script> in the main HTML page
 * so that they can be unit tested and reused. The module works both in the
 * browser (attaches to `window.GameLogic`) and in Node/Jest (`module.exports`).
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.GameLogic = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // ----- Tic-Tac-Toe (XO) -----

    var TIC_TAC_TOE_WINS = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ];

    /**
     * Return the winning mark ('X' or 'O') for a board, or null if none.
     * @param {Array<string>} board length-9 array of '', 'X' or 'O'
     */
    function calculateTicTacToeWinner(board) {
        for (var i = 0; i < TIC_TAC_TOE_WINS.length; i++) {
            var w = TIC_TAC_TOE_WINS[i];
            if (board[w[0]] && board[w[0]] === board[w[1]] && board[w[1]] === board[w[2]]) {
                return board[w[0]];
            }
        }
        return null;
    }

    /** True when every cell is filled. */
    function isTicTacToeBoardFull(board) {
        return board.every(function (x) { return x; });
    }

    /**
     * Summarise the state of a board.
     * @returns {{winner: (string|null), draw: boolean, over: boolean}}
     */
    function getTicTacToeStatus(board) {
        var winner = calculateTicTacToeWinner(board);
        if (winner) {
            return { winner: winner, draw: false, over: true };
        }
        if (isTicTacToeBoardFull(board)) {
            return { winner: null, draw: true, over: true };
        }
        return { winner: null, draw: false, over: false };
    }

    /** Alternate the active player. */
    function getNextPlayer(current) {
        return current === 'X' ? 'O' : 'X';
    }

    function createEmptyTicTacToeBoard() {
        return Array(9).fill('');
    }

    // ----- Snake -----

    var SNAKE_MAX_X = 20; // valid cells are 0..20 inclusive
    var SNAKE_MAX_Y = 15; // valid cells are 0..15 inclusive

    /**
     * Whether moving to `head` ends the game (wall or self collision).
     * @param {Array<Array<number>>} snake current body, head first
     * @param {Array<number>} head candidate new head [x, y]
     */
    function isSnakeCollision(snake, head) {
        if (head[0] < 0 || head[0] > SNAKE_MAX_X || head[1] < 0 || head[1] > SNAKE_MAX_Y) {
            return true;
        }
        return snake.some(function (s) { return s[0] === head[0] && s[1] === head[1]; });
    }

    /**
     * Advance the snake one step.
     * @param {{snake:Array, dir:Array<number>, food:Array<number>, score:number, dead:boolean}} state
     * @param {function():number} [rng] returns [0,1); used to place new food
     * @returns a new state object (input is not mutated)
     */
    function nextSnakeState(state, rng) {
        rng = rng || Math.random;
        if (state.dead) {
            return {
                snake: state.snake.map(function (s) { return s.slice(); }),
                dir: state.dir.slice(),
                food: state.food.slice(),
                score: state.score,
                dead: true,
                ate: false
            };
        }

        var head = [state.snake[0][0] + state.dir[0], state.snake[0][1] + state.dir[1]];

        if (isSnakeCollision(state.snake, head)) {
            return {
                snake: state.snake.map(function (s) { return s.slice(); }),
                dir: state.dir.slice(),
                food: state.food.slice(),
                score: state.score,
                dead: true,
                ate: false
            };
        }

        var newSnake = state.snake.map(function (s) { return s.slice(); });
        newSnake.unshift(head);

        var ate = head[0] === state.food[0] && head[1] === state.food[1];
        var newScore = state.score;
        var newFood = state.food.slice();
        if (ate) {
            newScore++;
            newFood = [
                Math.floor(rng() * (SNAKE_MAX_X + 1)),
                Math.floor(rng() * (SNAKE_MAX_Y + 1))
            ];
        } else {
            newSnake.pop();
        }

        return {
            snake: newSnake,
            dir: state.dir.slice(),
            food: newFood,
            score: newScore,
            dead: false,
            ate: ate
        };
    }

    /**
     * Resolve a requested direction change, ignoring 180-degree reversals.
     * Mirrors the arrow-key handler in the page.
     * @returns the new direction (or the current one if the change is illegal)
     */
    function getNextSnakeDirection(currentDir, key) {
        if (key === 'ArrowUp' && currentDir[1] !== 1) return [0, -1];
        if (key === 'ArrowDown' && currentDir[1] !== -1) return [0, 1];
        if (key === 'ArrowLeft' && currentDir[0] !== 1) return [-1, 0];
        if (key === 'ArrowRight' && currentDir[0] !== -1) return [1, 0];
        return currentDir.slice();
    }

    function createInitialSnakeState(rng) {
        rng = rng || Math.random;
        return {
            snake: [[10, 7]],
            dir: [1, 0],
            food: [
                Math.floor(rng() * (SNAKE_MAX_X + 1)),
                Math.floor(rng() * (SNAKE_MAX_Y + 1))
            ],
            score: 0,
            dead: false,
            ate: false
        };
    }

    // ----- Memory -----

    var MEMORY_VALUES = ['🍎', '🍌', '🍒', '🍇', '🍉', '🍋'];

    /**
     * Build a shuffled deck of paired cards.
     * @param {Array<string>} [values] the distinct card faces
     * @param {function():number} [rng] returns [0,1)
     */
    function createMemoryDeck(values, rng) {
        values = values || MEMORY_VALUES;
        rng = rng || Math.random;
        var deck = values.concat(values);
        // Fisher-Yates shuffle for a deterministic, testable result.
        for (var i = deck.length - 1; i > 0; i--) {
            var j = Math.floor(rng() * (i + 1));
            var tmp = deck[i];
            deck[i] = deck[j];
            deck[j] = tmp;
        }
        return deck;
    }

    /** True once every card has been matched. */
    function isMemoryComplete(matched) {
        return matched.length > 0 && matched.every(Boolean);
    }

    /** Whether the two flipped indices point at identical faces. */
    function isMemoryMatch(cards, a, b) {
        return a !== b && cards[a] === cards[b];
    }

    // ----- Downloads / subscription -----

    /**
     * Whether a game may be saved. Unpaid visitors get one free download.
     * @param {Array<string>} games already-downloaded game names
     * @param {boolean} paid whether the visitor has an active subscription
     */
    function canSaveGame(games, paid) {
        return paid || games.length < 1;
    }

    /**
     * Return a new list with `game` appended if it is not already present.
     * @returns {Array<string>}
     */
    function addDownloadedGame(games, game) {
        if (games.indexOf(game) !== -1) {
            return games.slice();
        }
        return games.concat([game]);
    }

    /**
     * Whether the external download link should be opened.
     * Paid users always may; unpaid users may while at or below their free quota.
     */
    function shouldOpenDownloadLink(games, paid) {
        return paid || games.length <= 1;
    }

    return {
        TIC_TAC_TOE_WINS: TIC_TAC_TOE_WINS,
        calculateTicTacToeWinner: calculateTicTacToeWinner,
        isTicTacToeBoardFull: isTicTacToeBoardFull,
        getTicTacToeStatus: getTicTacToeStatus,
        getNextPlayer: getNextPlayer,
        createEmptyTicTacToeBoard: createEmptyTicTacToeBoard,

        SNAKE_MAX_X: SNAKE_MAX_X,
        SNAKE_MAX_Y: SNAKE_MAX_Y,
        isSnakeCollision: isSnakeCollision,
        nextSnakeState: nextSnakeState,
        getNextSnakeDirection: getNextSnakeDirection,
        createInitialSnakeState: createInitialSnakeState,

        MEMORY_VALUES: MEMORY_VALUES,
        createMemoryDeck: createMemoryDeck,
        isMemoryComplete: isMemoryComplete,
        isMemoryMatch: isMemoryMatch,

        canSaveGame: canSaveGame,
        addDownloadedGame: addDownloadedGame,
        shouldOpenDownloadLink: shouldOpenDownloadLink
    };
}));
