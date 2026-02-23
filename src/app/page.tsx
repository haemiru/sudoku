'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSettings } from '@/context/SettingsContext';

type GridSize = '4x4' | '6x6' | '9x9';
type Difficulty = 'Beginner' | 'Normal' | 'Hard' | 'Expert';

export default function Home() {
  const router = useRouter();
  const [size, setSize] = useState<GridSize>('9x9');
  const [difficulty, setDifficulty] = useState<Difficulty>('Normal');

  const { settings, updateSettings } = useSettings();

  const [hasSavedGame, setHasSavedGame] = useState(false);
  const [bestTimes, setBestTimes] = useState<Record<string, number>>({});
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('sudoku_saved_game');
    if (saved) {
      setHasSavedGame(true);
    }
    const records = localStorage.getItem('sudoku_best_records');
    if (records) {
      try {
        setBestTimes(JSON.parse(records));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const handleStart = () => {
    localStorage.removeItem('sudoku_saved_game');
    router.push(`/game?size=${size}&diff=${difficulty}`);
  };

  const handleContinue = () => {
    router.push(`/game?continue=true`);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <main className="flex-1 flex flex-col items-center justify-center p-6 space-y-10 relative">

      {/* Settings Button */}
      <button
        onClick={() => setShowSettings(true)}
        className="absolute top-6 right-6 p-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors"
        aria-label="Settings"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
      </button>

      <div className="text-center space-y-3">
        <h1 className="text-5xl font-extrabold tracking-tight text-blue-600 dark:text-blue-400 drop-shadow-sm">Sudoku</h1>
        <p className="text-gray-500 dark:text-gray-400 font-medium text-lg">Brain Puzzle Challenge</p>
      </div>

      <div className="w-full space-y-8">
        <div className="space-y-4">
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 ml-1">Grid Size</label>
          <div className="grid grid-cols-3 gap-3">
            {(['4x4', '6x6', '9x9'] as GridSize[]).map((s) => (
              <button
                key={s}
                onClick={() => setSize(s)}
                className={`py-3.5 rounded-2xl font-bold transition-all duration-200 text-lg ${size === s
                  ? 'bg-blue-600 text-white shadow-md transform scale-105 ring-2 ring-blue-300 dark:ring-blue-800 ring-offset-1 dark:ring-offset-gray-900'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 ml-1">Difficulty</label>
          <div className="grid grid-cols-2 gap-3">
            {(['Beginner', 'Normal', 'Hard', 'Expert'] as Difficulty[]).map((d) => {
              const recordKey = `${size}-${d}`;
              const bestTime = bestTimes[recordKey];
              return (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={`py-3 flex items-center justify-center rounded-2xl transition-all duration-200 border-b-4 relative ${difficulty === d
                    ? 'bg-blue-600 text-white border-blue-800 shadow-md transform translate-y-[-2px]'
                    : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                >
                  <div className="flex flex-col items-center justify-center -space-y-0.5">
                    <span className="text-xl">
                      {d === 'Beginner' ? '🌱' : d === 'Normal' ? '⭐' : d === 'Hard' ? '🔥' : '👑'}
                    </span>
                    <span className="font-bold text-base">{d}</span>
                  </div>
                  {bestTime && (
                    <span className={`absolute bottom-1 text-[10px] font-semibold ${difficulty === d ? 'text-blue-200' : 'text-gray-400 dark:text-gray-500'}`}>
                      🏆 {formatTime(bestTime)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="w-full pt-4 space-y-3">
        {hasSavedGame && (
          <button
            onClick={handleContinue}
            className="w-full py-4 bg-emerald-500 text-white font-bold text-lg rounded-2xl shadow-lg hover:bg-emerald-600 hover:scale-[1.02] transition-all duration-200 active:scale-95"
          >
            Continue
          </button>
        )}
        <button
          onClick={handleStart}
          className="w-full py-4.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold text-xl rounded-2xl shadow-xl hover:shadow-2xl hover:scale-[1.02] transition-all duration-200 active:scale-95"
        >
          {hasSavedGame ? 'New Game' : 'Start Game'}
        </button>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-6">
          <div className="bg-white dark:bg-gray-800 w-full max-w-sm rounded-3xl p-6 shadow-2xl flex flex-col space-y-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h2>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-gray-700 dark:text-gray-300 font-medium">Dark Mode</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" checked={settings.darkMode} onChange={(e) => updateSettings({ darkMode: e.target.checked })} />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-gray-700 dark:text-gray-300 font-medium">3 Mistakes Limit</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" checked={settings.mistakeLimit} onChange={(e) => updateSettings({ mistakeLimit: e.target.checked })} />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                </label>
              </div>
            </div>

            <button
              onClick={() => setShowSettings(false)}
              className="mt-8 w-full py-3 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-white font-bold rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Banner Ad Placeholder */}
      <div className="absolute bottom-0 left-0 w-full h-[50px] sm:h-[60px] bg-gray-200 dark:bg-gray-800 flex items-center justify-center text-xs text-gray-500 dark:text-gray-400 font-medium">
        Ad Banner Placeholder (320x50)
      </div>
    </main>
  );
}
