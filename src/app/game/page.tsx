'use client';

import { Suspense, useState, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import NumberPad from '@/components/NumberPad';
import { generateSudoku, getInvalidCells, deeplyCopyBoard, GridSize } from '@/utils/sudoku';
import { useSettings } from '@/context/SettingsContext';

type GameState = { board: number[][]; notes: Record<string, number[]> };

function GameBoard() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { settings } = useSettings();

    const sizeParam = searchParams.get('size') || '9x9';
    const difficultyParam = searchParams.get('diff') || 'Normal';
    const isContinue = searchParams.get('continue') === 'true';

    const n = parseInt(sizeParam.split('x')[0], 10) as GridSize; // 4, 6, or 9
    const difficulty = difficultyParam as 'Beginner' | 'Normal' | 'Hard' | 'Expert';

    // Game States
    const [initialBoard, setInitialBoard] = useState<number[][]>([]);
    const [board, setBoard] = useState<number[][]>([]);
    const [solution, setSolution] = useState<number[][]>([]);
    const [invalidCells, setInvalidCells] = useState<boolean[][]>([]);

    const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
    const [mistakes, setMistakes] = useState(0);
    const MAX_MISTAKES = settings.mistakeLimit ? 3 : Infinity;

    // Convenience Features States
    const [time, setTime] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [isGameOver, setIsGameOver] = useState(false);
    const [isVictory, setIsVictory] = useState(false);

    const [history, setHistory] = useState<GameState[]>([]);
    const [redoHistory, setRedoHistory] = useState<GameState[]>([]);

    const [isNoteMode, setIsNoteMode] = useState(false);
    const [notes, setNotes] = useState<Record<string, number[]>>({});

    const isInitialized = useRef(false);

    // Initialize game on mount
    useEffect(() => {
        if (isInitialized.current) return;

        let loaded = false;
        if (isContinue) {
            const savedStateStr = localStorage.getItem('sudoku_saved_game');
            if (savedStateStr) {
                try {
                    const savedState = JSON.parse(savedStateStr);
                    setInitialBoard(savedState.initialBoard);
                    setBoard(savedState.board);
                    setSolution(savedState.solution);
                    setInvalidCells(savedState.invalidCells || getInvalidCells(savedState.board, savedState.size));
                    setMistakes(savedState.mistakes || 0);
                    setTime(savedState.time || 0);
                    setHistory(savedState.history || []);
                    setRedoHistory(savedState.redoHistory || []);
                    setNotes(savedState.notes || {});
                    loaded = true;
                } catch (e) {
                    console.error("Failed to load saved game:", e);
                }
            }
        }

        if (!loaded) {
            const validSize = [4, 6, 9].includes(n) ? n as GridSize : 9;
            const { puzzle, solution: solved } = generateSudoku(validSize, difficulty);
            setInitialBoard(deeplyCopyBoard(puzzle));
            setBoard(deeplyCopyBoard(puzzle));
            setSolution(solved);
            setInvalidCells(Array.from({ length: validSize }, () => Array(validSize).fill(false)));
        }

        isInitialized.current = true;
    }, [n, difficulty, isContinue]);

    // Timer Effect
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (!isPaused && !isGameOver && !isVictory && board.length > 0) {
            interval = setInterval(() => {
                setTime((prevTime) => prevTime + 1);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isPaused, isGameOver, isVictory, board.length]);

    // Save state effect
    useEffect(() => {
        if (!isInitialized.current || board.length === 0 || isGameOver || isVictory) return;

        const gameState = {
            size: n,
            difficulty,
            initialBoard,
            board,
            solution,
            invalidCells,
            mistakes,
            time,
            history,
            redoHistory,
            notes
        };
        localStorage.setItem('sudoku_saved_game', JSON.stringify(gameState));
    }, [board, notes, time, mistakes, history, redoHistory]);

    // Victory Check Effect
    useEffect(() => {
        if (board.length === 0) return;

        // Check if board is full
        let isFull = true;
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                if (board[r][c] === 0) {
                    isFull = false;
                    break;
                }
            }
            if (!isFull) break;
        }

        if (isFull) {
            // Check if there are any invalid cells
            let hasError = false;
            for (let r = 0; r < n; r++) {
                for (let c = 0; c < n; c++) {
                    if (invalidCells[r][c]) {
                        hasError = true;
                        break;
                    }
                }
                if (hasError) break;
            }

            if (!hasError && !isVictory) {
                handleVictory();
            }
        }
    }, [board, invalidCells]);

    const handleVictory = () => {
        setIsVictory(true);
        localStorage.removeItem('sudoku_saved_game'); // Clear save on win

        // Save best time logic
        const recordsStr = localStorage.getItem('sudoku_best_records');
        const records = recordsStr ? JSON.parse(recordsStr) : {};
        const recordKey = `${n}x${n}-${difficulty}`;

        if (!records[recordKey] || time < records[recordKey]) {
            records[recordKey] = time;
            localStorage.setItem('sudoku_best_records', JSON.stringify(records));
        }
    };

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    const pushToHistory = (currentBoard: number[][], currentNotes: Record<string, number[]>) => {
        setHistory(prev => [...prev, {
            board: deeplyCopyBoard(currentBoard),
            notes: JSON.parse(JSON.stringify(currentNotes))
        }]);
        setRedoHistory([]);
    };

    const handleUndo = () => {
        if (history.length === 0 || isGameOver || isVictory) return;

        setRedoHistory(prev => [...prev, {
            board: deeplyCopyBoard(board),
            notes: JSON.parse(JSON.stringify(notes))
        }]);

        const newHistory = [...history];
        const previousState = newHistory.pop()!;
        setHistory(newHistory);

        setBoard(previousState.board);
        setNotes(previousState.notes);
        setInvalidCells(getInvalidCells(previousState.board, n));
    };

    const handleRedo = () => {
        if (redoHistory.length === 0 || isGameOver || isVictory) return;

        setHistory(prev => [...prev, {
            board: deeplyCopyBoard(board),
            notes: JSON.parse(JSON.stringify(notes))
        }]);

        const newRedoHistory = [...redoHistory];
        const nextState = newRedoHistory.pop()!;
        setRedoHistory(newRedoHistory);

        setBoard(nextState.board);
        setNotes(nextState.notes);
        setInvalidCells(getInvalidCells(nextState.board, n));
    };

    const handleHint = () => {
        if (isGameOver || isVictory) return;

        let targetRow = -1;
        let targetCol = -1;

        if (selectedCell && board[selectedCell[0]][selectedCell[1]] === 0 && initialBoard[selectedCell[0]][selectedCell[1]] === 0) {
            targetRow = selectedCell[0];
            targetCol = selectedCell[1];
        } else {
            const emptyCells: [number, number][] = [];
            for (let r = 0; r < n; r++) {
                for (let c = 0; c < n; c++) {
                    if (board[r][c] === 0) emptyCells.push([r, c]);
                }
            }
            if (emptyCells.length === 0) return;

            const randomIndex = Math.floor(Math.random() * emptyCells.length);
            [targetRow, targetCol] = emptyCells[randomIndex];
        }

        pushToHistory(board, notes);
        const newBoard = deeplyCopyBoard(board);
        newBoard[targetRow][targetCol] = solution[targetRow][targetCol];
        setBoard(newBoard);
        setInvalidCells(getInvalidCells(newBoard, n));
        setSelectedCell([targetRow, targetCol]);

        setTime(prev => prev + 30);
    };

    const toggleNoteMode = () => {
        setIsNoteMode(!isNoteMode);
    };

    const handleNumberSelect = (num: number) => {
        if (!selectedCell || isGameOver || isVictory) return;

        const [r, c] = selectedCell;

        if (initialBoard[r][c] !== 0) return;

        if (isNoteMode) {
            if (board[r][c] !== 0) return;

            const cellKey = `${r}-${c}`;
            setNotes(prev => {
                const currentNotes = prev[cellKey] || [];
                if (currentNotes.includes(num)) {
                    return { ...prev, [cellKey]: currentNotes.filter(n => n !== num) };
                } else {
                    return { ...prev, [cellKey]: [...currentNotes, num].sort((a, b) => a - b) };
                }
            });
            return;
        }

        pushToHistory(board, notes);
        const newBoard = deeplyCopyBoard(board);
        newBoard[r][c] = num;
        setBoard(newBoard);

        // Smart Memo
        const subgridSize = n === 9 ? { rows: 3, cols: 3 } : n === 6 ? { rows: 2, cols: 3 } : { rows: 2, cols: 2 };
        const startRow = Math.floor(r / subgridSize.rows) * subgridSize.rows;
        const startCol = Math.floor(c / subgridSize.cols) * subgridSize.cols;

        setNotes(prevNotes => {
            const newNotes = { ...prevNotes };
            let notesChanged = false;

            for (let i = 0; i < n; i++) {
                const rowKey = `${r}-${i}`;
                if (newNotes[rowKey]?.includes(num)) {
                    newNotes[rowKey] = newNotes[rowKey].filter(n => n !== num);
                    if (newNotes[rowKey].length === 0) delete newNotes[rowKey];
                    notesChanged = true;
                }
                const colKey = `${i}-${c}`;
                if (newNotes[colKey]?.includes(num)) {
                    newNotes[colKey] = newNotes[colKey].filter(n => n !== num);
                    if (newNotes[colKey].length === 0) delete newNotes[colKey];
                    notesChanged = true;
                }
            }

            for (let sr = 0; sr < subgridSize.rows; sr++) {
                for (let sc = 0; sc < subgridSize.cols; sc++) {
                    const gridKey = `${startRow + sr}-${startCol + sc}`;
                    if (newNotes[gridKey]?.includes(num)) {
                        newNotes[gridKey] = newNotes[gridKey].filter(n => n !== num);
                        if (newNotes[gridKey].length === 0) delete newNotes[gridKey];
                        notesChanged = true;
                    }
                }
            }

            return notesChanged ? newNotes : prevNotes;
        });

        const newInvalidCells = getInvalidCells(newBoard, n);
        setInvalidCells(newInvalidCells);

        if (newInvalidCells[r][c]) {
            setMistakes(prev => {
                const newMistakes = prev + 1;
                if (settings.mistakeLimit && newMistakes >= MAX_MISTAKES) {
                    setIsGameOver(true);
                    localStorage.removeItem('sudoku_saved_game');
                }
                return newMistakes;
            });
        }
    };

    const handleErase = () => {
        if (!selectedCell || isGameOver || isVictory) return;
        const [r, c] = selectedCell;

        if (initialBoard[r][c] !== 0) return;

        if (board[r][c] !== 0) {
            pushToHistory(board, notes);
            const newBoard = deeplyCopyBoard(board);
            newBoard[r][c] = 0;
            setBoard(newBoard);
            setInvalidCells(getInvalidCells(newBoard, n));
        } else {
            const cellKey = `${r}-${c}`;
            if (notes[cellKey]?.length > 0) {
                setNotes(prev => {
                    const newNotes = { ...prev };
                    delete newNotes[cellKey];
                    return newNotes;
                });
            }
        }
    };

    const getSubgridBorders = (r: number, c: number, size: GridSize) => {
        let classes = "";
        if (size === 9) {
            if (r % 3 === 2 && r !== 8) classes += " border-b-2 border-b-blue-700 dark:border-b-blue-600";
            if (c % 3 === 2 && c !== 8) classes += " border-r-2 border-r-blue-700 dark:border-r-blue-600";
        } else if (size === 6) {
            if (r % 2 === 1 && r !== 5) classes += " border-b-2 border-b-blue-700 dark:border-b-blue-600";
            if (c % 3 === 2 && c !== 5) classes += " border-r-2 border-r-blue-700 dark:border-r-blue-600";
        } else if (size === 4) {
            if (r % 2 === 1 && r !== 3) classes += " border-b-2 border-b-blue-700 dark:border-b-blue-600";
            if (c % 2 === 1 && c !== 3) classes += " border-r-2 border-r-blue-700 dark:border-r-blue-600";
        }
        return classes;
    }

    const renderNotes = (cellNotes: number[]) => {
        if (!cellNotes || cellNotes.length === 0) return null;

        return (
            <div className={`grid w-full h-full p-0.5 ${n === 9 ? 'grid-cols-3' : n === 6 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                {Array.from({ length: n }).map((_, i) => {
                    const num = i + 1;
                    return (
                        <div key={num} className="flex items-center justify-center text-[8px] sm:text-[10px] leading-none text-gray-500 dark:text-gray-400 font-semibold">
                            {cellNotes.includes(num) ? num : ''}
                        </div>
                    )
                })}
            </div>
        )
    }

    const handleAdWatch = () => {
        // Mock function for ad-watch to continue or get hints
        alert("Ad watched! Hint granted.");
        if (isGameOver) {
            // Give them a second chance for demo purposes
            setIsGameOver(false);
            setMistakes(Math.max(0, mistakes - 1));
        }
    }

    return (
        <main className="flex-1 flex flex-col w-full h-screen overflow-hidden bg-gray-50 dark:bg-gray-950 transition-colors duration-200">
            {/* Top Status Bar */}
            <header className="flex items-center justify-between p-4 sm:p-5 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 shadow-sm z-10 sticky top-0 transition-colors duration-200 flex-shrink-0">
                <div className="flex flex-col">
                    <span className="text-[11px] uppercase tracking-wider text-gray-500 dark:text-gray-400 font-bold mb-0.5">{sizeParam} • {difficultyParam}</span>
                    <span className="text-sm font-bold text-rose-500 dark:text-rose-400">
                        Mistakes: {mistakes}{settings.mistakeLimit ? `/${MAX_MISTAKES}` : ''}
                    </span>
                </div>

                <div className="absolute left-[50%] translate-x-[-50%] text-xl font-mono font-bold text-gray-800 dark:text-gray-200 tracking-widest bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-lg transition-colors duration-200">
                    {formatTime(time)}
                </div>

                <button
                    onClick={() => setIsPaused(!isPaused)}
                    className="text-gray-400 dark:text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors duration-200 min-w-[44px] min-h-[44px] flex items-center justify-center"
                    aria-label="Pause or Resume"
                >
                    {isPaused ? (
                        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                    ) : (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    )}
                </button>
            </header>

            {/* Center Board Area */}
            <div className="flex-1 flex items-center justify-center p-3 relative min-h-0">
                {(isPaused || isGameOver || isVictory) && (
                    <div className="absolute inset-0 bg-white/80 dark:bg-gray-950/80 backdrop-blur-sm z-20 flex flex-col items-center justify-center transition-colors duration-200">
                        <h2 className={`text-4xl font-extrabold mb-2 ${isVictory ? 'text-emerald-500' : isGameOver ? 'text-rose-500' : 'text-gray-800 dark:text-gray-200'}`}>
                            {isVictory ? 'Victory!' : isGameOver ? 'Game Over' : 'Paused'}
                        </h2>
                        {isVictory && (
                            <p className="text-lg font-bold text-gray-600 dark:text-gray-300 mb-6">Time Elapsed: {formatTime(time)}</p>
                        )}
                        <div className="flex flex-col items-center space-y-4 w-full px-6 max-w-xs mt-4">
                            {(isGameOver || isVictory) && (
                                <button onClick={handleAdWatch} className="w-full py-3 bg-gradient-to-r from-yellow-400 to-yellow-500 text-yellow-900 font-bold rounded-xl shadow-lg hover:from-yellow-500 hover:to-yellow-600 transition flex justify-center items-center gap-2">
                                    <span>🎥 Watch Ad for Hint</span>
                                </button>
                            )}
                            <div className="flex space-x-4 w-full">
                                {(!isGameOver && !isVictory) && (
                                    <button onClick={() => setIsPaused(false)} className="flex-1 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-lg hover:bg-blue-700 transition">Continue</button>
                                )}
                                <button onClick={() => router.push('/')} className="flex-1 py-3 bg-gray-200 dark:bg-gray-800 text-gray-800 dark:text-gray-200 font-bold rounded-xl shadow hover:bg-gray-300 dark:hover:bg-gray-700 transition">Home</button>
                            </div>
                        </div>
                    </div>
                )}

                <div className={`w-full max-w-lg aspect-square bg-gray-800 dark:bg-gray-300 shadow-xl rounded-lg p-1 flex items-center justify-center ${isPaused ? 'opacity-20' : ''} transition-colors duration-200`}>
                    {board.length > 0 ? (
                        <div
                            className="grid w-full h-full gap-[1px] bg-blue-700 border-2 border-blue-700 dark:bg-blue-600 dark:border-blue-600 transition-colors duration-200"
                            style={{
                                gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`,
                                gridTemplateRows: `repeat(${n}, minmax(0, 1fr))`
                            }}
                        >
                            {board.map((row, r) =>
                                row.map((cellValue, c) => {
                                    const isSelected = selectedCell?.[0] === r && selectedCell?.[1] === c;
                                    const isGiven = initialBoard[r][c] !== 0;
                                    const isInvalid = invalidCells[r][c];

                                    const subgridSize = n === 9 ? { rows: 3, cols: 3 } : n === 6 ? { rows: 2, cols: 3 } : { rows: 2, cols: 2 };

                                    // Checkered pattern logic
                                    const subgridRow = Math.floor(r / subgridSize.rows);
                                    const subgridCol = Math.floor(c / subgridSize.cols);
                                    const isAlternateSubgrid = (subgridRow + subgridCol) % 2 !== 0;

                                    let baseBg = isAlternateSubgrid
                                        ? 'bg-sky-200 dark:bg-slate-700'
                                        : 'bg-slate-100 dark:bg-slate-800';
                                    let cellBg = baseBg;
                                    let textStyle = isGiven ? 'text-slate-900 dark:text-slate-100' : 'text-blue-700 dark:text-blue-300';

                                    if (selectedCell) {
                                        const [sr, sc] = selectedCell;
                                        const isSameRow = sr === r;
                                        const isSameCol = sc === c;
                                        const isSameSubgrid = Math.floor(sr / subgridSize.rows) === Math.floor(r / subgridSize.rows) &&
                                            Math.floor(sc / subgridSize.cols) === Math.floor(c / subgridSize.cols);
                                        const isSameValue = board[sr][sc] === cellValue && cellValue !== 0;

                                        if (isSelected) {
                                            cellBg = 'bg-blue-500 dark:bg-blue-600 text-white dark:text-white';
                                        } else if (isSameValue) {
                                            cellBg = 'bg-blue-300 dark:bg-blue-800';
                                        } else if (isSameRow || isSameCol || isSameSubgrid) {
                                            cellBg = isAlternateSubgrid ? 'bg-sky-300 dark:bg-slate-600' : 'bg-slate-200 dark:bg-slate-700';
                                        }
                                    }

                                    if (isInvalid) {
                                        cellBg = 'bg-red-100 dark:bg-red-900/40';
                                        textStyle = 'text-red-600 dark:text-red-400';
                                    }

                                    const cellKey = `${r}-${c}`;
                                    const cellNotes = notes[cellKey];

                                    return (
                                        <div
                                            key={cellKey}
                                            onClick={() => !isPaused && !isGameOver && !isVictory && setSelectedCell([r, c])}
                                            className={`flex items-center justify-center text-xl sm:text-3xl font-bold cursor-pointer transition-colors duration-200 select-none
                                                ${cellBg} ${textStyle} ${getSubgridBorders(r, c, n)}`}
                                        >
                                            {cellValue !== 0 ? cellValue : renderNotes(cellNotes)}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    ) : (
                        <div className="text-white dark:text-gray-800 font-bold animate-pulse">Generating puzzle...</div>
                    )}
                </div>
            </div>

            {/* Bottom Controls / Number Pad */}
            <div className="p-4 pb-2 bg-white dark:bg-gray-900 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.1)] dark:shadow-[0_-5px_40px_-15px_rgba(30,30,40,0.8)] z-10 relative transition-colors duration-200 flex-shrink-0">
                <div className="flex justify-between px-1 sm:px-4 pb-2">
                    <div className="flex space-x-1 sm:space-x-2">
                        <button
                            onClick={handleUndo}
                            disabled={history.length === 0 || isGameOver || isVictory}
                            className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] group transition-colors px-1 sm:px-2 ${history.length === 0 ? 'text-gray-300 dark:text-gray-700 cursor-not-allowed' : 'text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400'}`}
                        >
                            <div className={`p-2 rounded-full mb-1 transition-colors ${history.length === 0 ? 'bg-gray-50 dark:bg-gray-800/50' : 'bg-gray-100 dark:bg-gray-800 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-900/50'}`}>
                                <span className="text-xl leading-none block">↺</span>
                            </div>
                            <span className="text-[10px] font-bold tracking-wide">Undo</span>
                        </button>

                        <button
                            onClick={handleRedo}
                            disabled={redoHistory.length === 0 || isGameOver || isVictory}
                            className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] group transition-colors px-1 sm:px-2 ${redoHistory.length === 0 ? 'text-gray-300 dark:text-gray-700 cursor-not-allowed' : 'text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400'}`}
                        >
                            <div className={`p-2 rounded-full mb-1 transition-colors ${redoHistory.length === 0 ? 'bg-gray-50 dark:bg-gray-800/50' : 'bg-gray-100 dark:bg-gray-800 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-900/50'}`}>
                                <span className="text-xl leading-none scale-x-[-1] inline-block">↺</span>
                            </div>
                            <span className="text-[10px] font-bold tracking-wide">Redo</span>
                        </button>
                    </div>

                    <button
                        onClick={handleErase}
                        disabled={isGameOver || isVictory}
                        className={`text-gray-600 dark:text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 flex flex-col items-center justify-center min-w-[44px] min-h-[44px] group transition-colors px-1 sm:px-2 ${(isGameOver || isVictory) ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        <div className="p-2 bg-gray-100 dark:bg-gray-800 group-hover:bg-rose-50 dark:group-hover:bg-rose-900/50 rounded-full mb-1 transition-colors">
                            <span className="text-xl leading-none block transform translate-y-[2px]">✖</span>
                        </div>
                        <span className="text-[10px] font-bold tracking-wide">Erase</span>
                    </button>

                    <button
                        onClick={toggleNoteMode}
                        className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] group transition-colors px-1 sm:px-2 ${isNoteMode ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400'} ${(isGameOver || isVictory) ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        <div className={`p-2 rounded-full mb-1 transition-colors ${isNoteMode ? 'bg-indigo-100 dark:bg-indigo-900/80 ring-2 ring-indigo-300 dark:ring-indigo-600' : 'bg-gray-100 dark:bg-gray-800 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-900/50'}`}>
                            <span className="text-xl leading-none block transform translate-y-[-2px]">✎</span>
                        </div>
                        <span className="text-[10px] font-bold tracking-wide">
                            Note {isNoteMode ? 'ON' : 'OFF'}
                        </span>
                    </button>

                    <button
                        onClick={handleHint}
                        disabled={isGameOver || isVictory}
                        className={`text-yellow-600 dark:text-yellow-500 hover:text-yellow-700 dark:hover:text-yellow-400 flex flex-col items-center justify-center min-w-[44px] min-h-[44px] group transition-colors px-1 sm:px-2 ${(isGameOver || isVictory) ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        <div className="p-2 bg-yellow-50 dark:bg-yellow-900/30 group-hover:bg-yellow-100 dark:group-hover:bg-yellow-900/50 rounded-full mb-1 transition-colors">
                            <span className="text-lg leading-none block">💡</span>
                        </div>
                        <span className="text-[10px] font-bold tracking-wide">Hint</span>
                    </button>
                </div>

                <NumberPad maxNumber={n} onNumberSelect={handleNumberSelect} />
            </div>

            {/* Banner Ad Placeholder */}
            <div className="h-[50px] sm:h-[60px] w-full bg-gray-200 dark:bg-gray-800 flex items-center justify-center text-xs text-gray-500 dark:text-gray-400 font-medium flex-shrink-0">
                Ad Banner Placeholder (320x50)
            </div>
        </main>
    );
}

export default function GamePage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center h-screen w-full bg-gray-50 dark:bg-gray-950 text-gray-500 font-bold transition-colors">Loading...</div>}>
            <GameBoard />
            {/* 
              Tailwind v4 Safelist Hack: 
              Since Tailwind v4 aggressively purges dynamic or conditional classes 
              that it can't statically analyze easily when building for production,
              we explicitly render a hidden div containing all the exact class names 
              we rely on in the logic above.
            */}
            <div className="hidden bg-sky-200 dark:bg-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-blue-700 dark:text-blue-300 bg-blue-500 dark:bg-blue-600 dark:text-white bg-blue-300 dark:bg-blue-800 bg-sky-300 dark:bg-slate-600 bg-slate-200" aria-hidden="true" />
        </Suspense>
    );
}
