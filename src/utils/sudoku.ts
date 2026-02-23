export type GridSize = 4 | 6 | 9;

// Get the dimension of the subgrids based on the board size (e.g. 9 => 3x3)
function getSubgridSize(size: GridSize): { rows: number; cols: number } {
    if (size === 4) return { rows: 2, cols: 2 };
    if (size === 6) return { rows: 2, cols: 3 };
    return { rows: 3, cols: 3 };
}

// Check if a number can be placed at board[row][col] safely
export function isValidMove(board: number[][], row: number, col: number, num: number, size: GridSize): boolean {
    // Check row
    for (let c = 0; c < size; c++) {
        if (board[row][c] === num) return false;
    }

    // Check column
    for (let r = 0; r < size; r++) {
        if (board[r][col] === num) return false;
    }

    // Check subgrid
    const subgrid = getSubgridSize(size);
    const startRow = Math.floor(row / subgrid.rows) * subgrid.rows;
    const startCol = Math.floor(col / subgrid.cols) * subgrid.cols;

    for (let r = 0; r < subgrid.rows; r++) {
        for (let c = 0; c < subgrid.cols; c++) {
            if (board[startRow + r][startCol + c] === num) {
                return false;
            }
        }
    }

    return true;
}

// Function to shuffle an array (Fisher-Yates)
function shuffleArray<T>(array: T[]): T[] {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}

// Backtracking solver to fill the board completely
function solveAndFillBoard(board: number[][], size: GridSize): boolean {
    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            if (board[r][c] === 0) {
                // Try numbers 1..size in random order for random generation
                const numbers = shuffleArray(Array.from({ length: size }, (_, i) => i + 1));

                for (const num of numbers) {
                    if (isValidMove(board, r, c, num, size)) {
                        board[r][c] = num;

                        // Recurse
                        if (solveAndFillBoard(board, size)) {
                            return true;
                        }

                        // Backtrack
                        board[r][c] = 0;
                    }
                }
                return false; // No valid number found, backtrack further
            }
        }
    }
    return true; // Board is full
}

// Copies a 2D array
export function deeplyCopyBoard(board: number[][]): number[][] {
    return board.map(row => [...row]);
}

// Define difficulties and how many empty cells they should have roughly
type Difficulty = 'Beginner' | 'Normal' | 'Hard' | 'Expert';

function getCellsToRemove(size: GridSize, difficulty: Difficulty): number {
    const totalCells = size * size;

    // Approximate fractions of empty cells
    let removeFraction = 0.5; // default 50%

    if (difficulty === 'Beginner') removeFraction = 0.5;
    else if (difficulty === 'Normal') removeFraction = 0.6;
    else if (difficulty === 'Hard') removeFraction = 0.7;
    else if (difficulty === 'Expert') removeFraction = 0.75; // More than 75% empty = less than 25% remaining

    return Math.floor(totalCells * removeFraction);
}

// Randomly remove cells from the filled board
// Very basic removal prioritizing the difficulty. A robust algorithm would also ensure unique solutions
function removeCells(board: number[][], size: GridSize, difficulty: Difficulty) {
    let cellsToRemove = getCellsToRemove(size, difficulty);

    while (cellsToRemove > 0) {
        const r = Math.floor(Math.random() * size);
        const c = Math.floor(Math.random() * size);

        if (board[r][c] !== 0) {
            board[r][c] = 0;
            cellsToRemove--;
        }
    }
}

// Generates a new Sudoku Puzzle returning the puzzle and the fully solved solution
export function generateSudoku(size: GridSize, difficulty: Difficulty): { puzzle: number[][], solution: number[][] } {
    // Initialize empty board
    const solution = Array.from({ length: size }, () => Array(size).fill(0));

    // Fill the board
    solveAndFillBoard(solution, size);

    // Create the puzzle by poking holes
    const puzzle = deeplyCopyBoard(solution);
    removeCells(puzzle, size, difficulty);

    return { puzzle, solution };
}

// Validate the current board against Sudoku rules, without comparing to the final solution
// Returns a 2D boolean array where true indicates an invalid cell
export function getInvalidCells(board: number[][], size: GridSize): boolean[][] {
    const invalid = Array.from({ length: size }, () => Array(size).fill(false));

    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            const num = board[r][c];
            if (num === 0) continue;

            // Temporarily clear the cell to check if it can be placed here cleanly
            board[r][c] = 0;
            if (!isValidMove(board, r, c, num, size)) {
                invalid[r][c] = true;
            }
            board[r][c] = num; // Restore
        }
    }

    return invalid;
}
