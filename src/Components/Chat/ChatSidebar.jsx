import React, { useState } from "react";
import { Search, Plus, Users, UserPlus, X, Check, MessageSquare } from "lucide-react";
import SafeImage from "../SafeImage";
import { getImgUrl } from "../FirebaseOperations";
import UserProfileIcon from "../../images/up.svg";

export default function ChatSidebar({
  chats,
  activeChat,
  users,
  userId,
  searchTerm,
  setSearchTerm,
  setIsCreateGroupOpen,
  navigate,
  isUserOnline,
  formatTime,
  friends,
  startChat
}) {
  const [confirmUser, setConfirmUser] = useState(null);

  return (
    <div className={`${activeChat ? "hidden md:flex" : "flex"} w-full md:w-80 lg:w-[380px] xl:w-[420px] flex-col bg-white dark:bg-gray-950 border-r border-gray-100 dark:border-gray-900 transition-all duration-300 relative z-10 shadow-[2px_0_15px_-3px_rgba(0,0,0,0.05)] dark:shadow-none`}>
      <div className="p-6">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Messages</h1>
          <button
            onClick={() => setIsCreateGroupOpen(true)}
            className="w-10 h-10 bg-emerald-600 shadow-md text-white rounded-2xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all"
          >
            <Plus size={20} />
          </button>
        </div>
        <div className="relative group">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-emerald-500 transition-colors" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-900/50 border-none text-sm font-medium focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all dark:text-white"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-12 space-y-8 mt-2">
        <div className="space-y-1">
          <h5 className="px-4 text-[10px] font-bold   tracking-widest text-gray-400 mb-4">Recent Chats</h5>
          {chats.map(chat => {
            const isGroup = chat.isGroup;
            const other = isGroup ? null : users.find(u => u.id === chat.participants.find(p => p !== userId));
            const displayPhoto = isGroup ? chat.groupPhoto : other?.photo;
            const displayName = isGroup ? chat.groupName : (other?.name || "User");
            const unread = chat.unreadCount?.[userId] || 0;
            const online = !isGroup && isUserOnline(other);

            return (
              <div
                key={chat.id}
                onClick={() => navigate(`/chat/${chat.id}`)}
                className={`flex items-center gap-4 p-3 rounded-2xl cursor-pointer transition-all border border-transparent ${activeChat === chat.id
                  ? "bg-emerald-50 dark:bg-emerald-950/20 shadow-sm border-emerald-500/20"
                  : "hover:bg-gray-100 dark:hover:bg-gray-800/50"}`}
              >
                <div className="relative flex-shrink-0">
                  <div className="w-12 h-12 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden border border-gray-100 dark:border-gray-700">
                    <SafeImage src={displayPhoto} className="w-full h-full object-cover" fallback={isGroup ? Users : UserProfileIcon} />
                  </div>
                  {online && (
                    <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-white dark:border-gray-950 shadow-sm animate-pulse" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-0.5">
                    <h4 className={`font-bold text-sm truncate ${unread > 0 ? "text-gray-900 dark:text-white" : "text-gray-700 dark:text-gray-200"}`}>{displayName}</h4>
                    <span className={`text-[10px] font-medium ${unread > 0 ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-gray-400"}`}>{formatTime(chat.lastActivity)}</span>
                  </div>
                  <div className="flex justify-between items-center gap-2">
                    <p className={`text-xs truncate font-medium ${unread > 0 ? 'text-gray-800 dark:text-gray-200 font-bold' : 'text-gray-500'}`}>
                      {chat.lastSenderId === userId && "You: "}{chat.lastMessage || "Start chatting..."}
                    </p>
                    {unread > 0 && <div className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-emerald-600 text-[10px] font-black tracking-tighter text-white flex items-center justify-center shadow-sm">{unread > 99 ? '99+' : unread}</div>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-1">
          <h5 className="px-4 text-[10px] font-bold   tracking-widest text-gray-400 mb-4">Start New Chat</h5>
          {friends.filter(f => !chats.some(c => !c.isGroup && c.participants.includes(f.id))).slice(0, 5).map(f => (
            <div key={f.id} onClick={() => setConfirmUser(f)} className="flex items-center gap-3 p-3 rounded-2xl hover:bg-gray-100 dark:hover:bg-gray-800/50 cursor-pointer transition-all group">
              <SafeImage src={getImgUrl(f.photo)} className="w-10 h-10 rounded-full object-cover" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 truncate">{f.name}</p>
              </div>
              <UserPlus size={16} className="text-gray-400 group-hover:text-emerald-600 transition-colors" />
            </div>
          ))}
        </div>
      </div>

      {/* Start Chat Confirmation Modal */}
      {confirmUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] p-8 w-full max-w-sm shadow-2xl border border-gray-100 dark:border-gray-800 animate-scale-in text-center">
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-emerald-500/20 mx-auto mb-6 shadow-xl">
              <SafeImage src={getImgUrl(confirmUser.photo)} className="w-full h-full object-cover" fallback={UserProfileIcon} />
            </div>
            <h3 className="text-xl font-black text-gray-900 dark:text-white mb-2">Chat with {confirmUser.name}?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 font-medium">This will create a new private conversation.</p>

            <div className="flex flex-col gap-3">
              <button
                onClick={() => {
                  startChat(confirmUser);
                  setConfirmUser(null);
                }}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl transition-all shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-2 active:scale-95"
              >
                <MessageSquare size={18} /> Yes, Start Chat
              </button>
              <button
                onClick={() => setConfirmUser(null)}
                className="w-full py-4 bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 font-bold rounded-2xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-all active:scale-95"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
