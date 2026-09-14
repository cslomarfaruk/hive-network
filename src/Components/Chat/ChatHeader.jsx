import React from "react";
import { ArrowLeft, Phone, Video, Info, Users } from "lucide-react";
import SafeImage from "../SafeImage";
import UserProfileIcon from "../../images/up.svg";

export default function ChatHeader({
  activeChatData,
  otherParticipant,
  isUserOnline,
  typingUsers,
  userId,
  users,
  navigate,
  showInfo,
  setShowInfo
}) {
  return (
    <header className="px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between z-40 bg-white/90 dark:bg-gray-950/90 backdrop-blur-md min-h-[85px]">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/chat')} className="md:hidden p-2 text-gray-400"><ArrowLeft size={20} /></button>
        <div className="relative cursor-pointer" onClick={() => setShowInfo(!showInfo)}>
          <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 overflow-hidden">
            <SafeImage src={activeChatData?.isGroup ? activeChatData.groupPhoto : otherParticipant?.photo} className="w-full h-full object-cover" fallback={activeChatData?.isGroup ? Users : UserProfileIcon} />
          </div>
          {!activeChatData?.isGroup && isUserOnline(otherParticipant) && (
            <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-white dark:border-gray-900 shadow-sm" />
          )}
        </div>
        <div className="min-w-0">
          <h3 className="text-base font-bold text-gray-900 dark:text-white truncate">{activeChatData?.isGroup ? activeChatData.groupName : otherParticipant?.name}</h3>
          <div className="flex items-center gap-2">
            {(() => {
              const typingOthers = Object.entries(typingUsers)
                .filter(([id, typing]) => id !== userId && typing)
                .map(([id]) => users.find(u => u.id === id)?.name || "Someone");

              if (typingOthers.length > 0) {
                return (
                  <div className="flex items-center gap-2 text-[10px] font-bold   tracking-wider text-emerald-500 animate-fade-in">
                    <div className="flex gap-1 items-center bg-emerald-500/10 px-2 py-1 rounded-full">
                      <div className="flex gap-0.5">
                        <div className="w-1 h-1 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <div className="w-1 h-1 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <div className="w-1 h-1 bg-emerald-500 rounded-full animate-bounce" />
                      </div>
                      <span>{activeChatData?.isGroup ? `${typingOthers[0]} is typing...` : 'Typing...'}</span>
                    </div>
                  </div>
                );
              }

              if (activeChatData?.isGroup) {
                const onlineCount = activeChatData.participants?.filter(pId => {
                  const u = users.find(u => u.id === pId);
                  return isUserOnline(u);
                }).length || 0;
                return (
                  <div className={`flex items-center gap-1.5 text-[10px] font-bold   tracking-wider ${onlineCount > 0 ? 'text-green-500' : 'text-gray-400'}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${onlineCount > 0 ? 'bg-green-500' : 'bg-gray-300'}`} />
                    {onlineCount > 0 ? `${onlineCount} Online` : 'Offline'}
                  </div>
                );
              }

              return (
                <div className={`flex items-center gap-1.5 text-[10px] font-bold   tracking-wider ${isUserOnline(otherParticipant) ? 'text-green-500' : 'text-gray-400'}`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${isUserOnline(otherParticipant) ? 'bg-green-500' : 'bg-gray-300'}`} />
                  {isUserOnline(otherParticipant) ? 'Online' : 'Offline'}
                </div>
              );
            })()}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <button 
          onClick={() => window.startHiveCall?.(otherParticipant?.id, 'audio')}
          className="btn-ghost p-2.5 text-gray-500 hover:text-emerald-600 flex"
        >
          <Phone size={18} />
        </button>
        <button 
          onClick={() => window.startHiveCall?.(otherParticipant?.id, 'video')}
          className="btn-ghost p-2.5 text-gray-500 hover:text-emerald-600 flex"
        >
          <Video size={18} />
        </button>
        <button onClick={() => setShowInfo(!showInfo)} className={`p-2.5 rounded-xl transition-all ${showInfo ? 'bg-emerald-600 text-white' : 'btn-ghost text-gray-500 hover:text-emerald-600'}`}><Info size={22} /></button>
      </div>
    </header>
  );
}
