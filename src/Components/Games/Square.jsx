import React from "react";

export default function Square({ value, onSquarClick, won }) {
  return (
    <button
      className={`w-full aspect-square min-h-[60px] min-w-[60px] rounded-xl text-2xl font-bold flex items-center justify-center transition-all duration-200
        ${value
          ? value === "X"
            ? "bg-cyan-500/10 text-cyan-500 dark:bg-cyan-400/10 dark:text-cyan-400 border border-cyan-500/20"
            : "bg-amber-500/10 text-amber-500 dark:bg-amber-400/10 dark:text-amber-400 border border-amber-500/20"
          : "bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 hover:border-cyan-500/30 cursor-pointer"
        }
        ${won ? "cursor-default" : "active:scale-95"}
      `}
      onClick={onSquarClick}
    >
      {value}
    </button>
  );
}
