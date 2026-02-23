'use client';

interface NumberPadProps {
    maxNumber: number; // 4, 6, or 9
    onNumberSelect?: (num: number) => void;
}

export default function NumberPad({ maxNumber, onNumberSelect }: NumberPadProps) {
    return (
        <div className="flex flex-wrap items-center justify-center gap-2 px-1 w-full select-none mt-4">
            {Array.from({ length: maxNumber }).map((_, i) => {
                const num = i + 1;

                let widthClass = "w-20";
                if (maxNumber === 9) widthClass = "w-[18%] min-w-[44px] max-w-16"; // up to 5 per row
                if (maxNumber === 6) widthClass = "w-[28%] min-w-[44px] max-w-24"; // 3 per row
                if (maxNumber === 4) widthClass = "w-[22%] min-w-[44px] max-w-24"; // 4 per row

                const handleClick = () => {
                    if (typeof navigator !== 'undefined' && navigator.vibrate) {
                        navigator.vibrate(10);
                    }
                    onNumberSelect?.(num);
                };

                return (
                    <button
                        key={num}
                        onClick={handleClick}
                        className={`flex items-center justify-center leading-none bg-indigo-50 dark:bg-gray-800 text-indigo-700 dark:text-indigo-400 font-extrabold text-3xl h-16 sm:h-20 min-h-[44px] min-w-[44px] rounded-2xl border border-indigo-200 dark:border-gray-700 outline-none
              shadow-[0_4px_0_0_rgb(199,210,254)] dark:shadow-[0_4px_0_0_rgb(55,65,81)]
              active:translate-y-[4px] active:shadow-none active:bg-indigo-600 dark:active:bg-indigo-600 active:text-white dark:active:text-white active:border-indigo-600 dark:active:border-indigo-500
              hover:bg-indigo-100 dark:hover:bg-gray-700 hover:shadow-[0_4px_0_0_rgb(165,180,252)] dark:hover:shadow-[0_4px_0_0_rgb(75,85,99)]
              transition-all duration-100 ${widthClass}`}
                    >
                        {num}
                    </button>
                );
            })}
        </div>
    );
}
