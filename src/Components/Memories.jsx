import React from 'react';
import { Clock, Calendar, Sparkles } from 'lucide-react';

const Memories = () => {
  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <div className="relative overflow-hidden rounded-3xl mb-8 p-8 bg-gradient-to-br from-amber-500 to-orange-600 shadow-xl shadow-amber-500/20">
        <div className="relative z-10">
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Clock size={32} />
            Memories
          </h1>
          <p className="text-amber-50/80 mt-2 max-w-md">
            Look back at your favorite moments from this day in previous years.
          </p>
        </div>
        <Sparkles className="absolute top-4 right-4 text-white/20 w-24 h-24 rotate-12" />
        <Calendar className="absolute -bottom-4 -right-4 text-white/10 w-48 h-48 -rotate-12" />
      </div>

      <div className="space-y-8">
        <div className="flex items-center gap-4">
          <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
          <span className="text-sm font-bold text-zinc-400   tracking-widest">Today's Highlights</span>
          <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
        </div>

        <div className="flex flex-col items-center justify-center py-20 card-surface">
          <div className="w-16 h-16 bg-zinc-100 dark:bg-zinc-800 rounded-2xl flex items-center justify-center mb-6 rotate-3">
            <Clock size={32} className="text-zinc-400" />
          </div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-white mb-2">No memories for today</h2>
          <p className="text-zinc-500 dark:text-zinc-400 text-center max-w-xs">
            We couldn't find any posts from this day in the past. Keep sharing to build your history!
          </p>
        </div>
      </div>
    </div>
  );
};

export default Memories;
