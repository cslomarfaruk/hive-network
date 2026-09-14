import React, { useState } from "react";
import { Users, MessageCircle, MoreHorizontal, UserMinus, Loader2, X } from "lucide-react";
import { getImgUrl, unfriend, isUserTrulyOnline } from "./FirebaseOperations";
import SafeImage from "./SafeImage";
import { useNavigate } from "react-router-dom";
import UserProfileIcon from "../images/up.svg";

const Contacts = ({ users = [], userId, currentUserId }) => {
  const navigate = useNavigate();
  const [unfriendConfirm, setUnfriendConfirm] = useState(null);

  const currentUser = users.find(u => u.id === userId);
  const friendList = currentUser?.friends
    ? users.filter(u => currentUser.friends[u.id] === true)
    : [];

  const isOwner = userId === currentUserId;

  return (
    <div className="w-full h-full py-6 px-4 flex flex-col no-scrollbar overflow-y-auto relative">
      {/* Header */}
      <div className="mb-6 flex justify-between items-center px-1">
        <div>
          <h3 className="text-[10px] font-bold   tracking-widest text-gray-400">Social Connections</h3>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-gray-950 dark:text-white   transition-colors">Contacts</span>
            {friendList.length > 0 && (
              <span className="bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-lg">{friendList.length}</span>
            )}
          </div>
        </div>
        <button className="btn-ghost p-1.5 text-gray-400"><MoreHorizontal size={16} /></button>
      </div>

      <div className="flex-1 space-y-1">
        {friendList.length > 0 ? (
          friendList.map((friend) => (
            <div
              key={friend.id}
              onClick={() => navigate(`/profile/${friend.id}`)}
              className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800/50 cursor-pointer transition-all group"
            >
              <div className="relative flex-shrink-0">
                <SafeImage
                  src={getImgUrl(friend.photo)}
                  className="w-10 h-10 rounded-full object-cover shadow-sm bg-gray-200 dark:bg-gray-800 border border-gray-100 dark:border-gray-800"
                  fallback={UserProfileIcon}
                />
                <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white dark:border-gray-900 ${isUserTrulyOnline(friend) ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-gray-300 dark:bg-gray-700'}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-gray-900 dark:text-white truncate">
                  {friend.name}
                </p>
                <p className="text-[10px] text-gray-400 font-bold   tracking-widest truncate">
                  {isUserTrulyOnline(friend) ? 'Active Now' : 'Away'}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {isOwner && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setUnfriendConfirm(friend);
                    }}
                    className="opacity-0 group-hover:opacity-100 transition-all p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                    title="Unfriend"
                  >
                    <UserMinus size={16} />
                  </button>
                )}
                <button
                  onClick={async (e) => {
                    e.stopPropagation();
                    const { getOrCreateChat } = await import("./FirebaseOperations");
                    const chatId = await getOrCreateChat(currentUserId || userId, friend.id);
                    if (chatId) navigate(`/chat/${chatId}`);
                  }}
                  className="opacity-0 group-hover:opacity-100 transition-all p-2 rounded-lg text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                  title="Message"
                >
                  <MessageCircle size={16} />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="py-20 text-center space-y-4 px-4 bg-gray-50/50 dark:bg-gray-900/50 rounded-2xl border border-dashed border-gray-200 dark:border-gray-800">
            <Users size={32} className="mx-auto text-gray-300 dark:text-gray-700" />
            <p className="text-[10px] font-bold   tracking-widest text-gray-400">Start adding friends to see them here.</p>
            <button onClick={() => navigate('/friends')} className="text-xs font-bold text-emerald-600 hover:underline">Find Friends</button>
          </div>
        )}
      </div>

      {/* Unfriend Confirmation Modal */}
      {unfriendConfirm && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in" onClick={() => setUnfriendConfirm(null)}>
          <div className="bg-white dark:bg-gray-900 rounded-[2rem] p-6 w-full max-w-xs shadow-2xl border border-gray-100 dark:border-gray-800 animate-scale-in text-center" onClick={e => e.stopPropagation()}>
            <div className="w-16 h-16 bg-red-100 dark:bg-red-500/20 text-red-600 flex items-center justify-center mx-auto mb-4 rounded-2xl">
              <UserMinus size={28} />
            </div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white mb-1">Unfriend {unfriendConfirm.name}?</h3>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 mb-6 font-medium">This will remove them from your friends list.</p>

            <div className="flex flex-col gap-2">
              <button
                onClick={async () => {
                  await unfriend(currentUserId, unfriendConfirm.id);
                  setUnfriendConfirm(null);
                }}
                className="w-full py-3 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-red-500/20 active:scale-95"
              >
                Yes, Unfriend
              </button>
              <button
                onClick={() => setUnfriendConfirm(null)}
                className="w-full py-3 bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 text-xs font-bold rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="mt-6 p-4 rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 flex flex-col items-center gap-1">
        <p className="text-[8px] font-bold text-gray-400 dark:text-gray-600   tracking-widest">© 2026 DEV.CSL</p>
        <div className="flex gap-2 mt-1">
          <div className="w-1.5 h-1.5 rounded-full bg-gray-200 dark:bg-gray-800" />
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-sm" />
          <div className="w-1.5 h-1.5 rounded-full bg-gray-200 dark:bg-gray-800" />
        </div>
      </div>
    </div>
  );
};

export default Contacts;
