import React from 'react';
import { Bookmark, Search, Filter } from 'lucide-react';

const Saved = () => {
  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white flex items-center gap-3">
            <Bookmark size={32} className="text-pink-500" />
            Saved Posts
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 mt-2">All your bookmarked items in one place</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost p-2 rounded-xl">
            <Search size={20} className="text-zinc-400" />
          </button>
          <button className="btn-ghost p-2 rounded-xl">
            <Filter size={20} className="text-zinc-400" />
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center py-20 card-surface border-dashed border-2 border-zinc-200 dark:border-zinc-800">
        <div className="w-20 h-20 bg-pink-500/10 rounded-full flex items-center justify-center mb-6">
          <Bookmark size={40} className="text-pink-500 opacity-50" />
        </div>
        <h2 className="text-xl font-bold text-zinc-900 dark:text-white mb-2">No saved items yet</h2>
        <p className="text-zinc-500 dark:text-zinc-400 text-center max-w-xs">
          Items you save will appear here. Click the save icon on any post to keep it for later.
        </p>
        <button className="mt-8 px-6 py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-xl font-semibold hover:opacity-90 transition-all">
          Explore Feed
        </button>
      </div>

      {/* Categories Mock */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-12">
        {['Videos', 'Articles', 'Posts'].map((cat) => (
          <div key={cat} className="card-surface p-4 cursor-pointer hover:border-pink-500/30 transition-all group">
            <h3 className="font-bold text-zinc-900 dark:text-white mb-1 group-hover:text-pink-500 transition-colors">{cat}</h3>
            <p className="text-xs text-zinc-500">0 items</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Saved;
