import React from "react";
import { X, Camera, Users, UserMinus, Edit2, Trash2, ExternalLink } from "lucide-react";
import SafeImage from "../SafeImage";
import UserProfileIcon from "../../images/up.svg";
import { Link } from "react-router-dom";

export default function ChatInfo({
  showInfo,
  setShowInfo,
  activeChatData,
  otherParticipant,
  userId,
  isUserOnline,
  handleGroupPhotoUpdate,
  users,
  setIsAddMemberOpen,
  removeMember,
  setNewGroupName,
  setIsRenameOpen,
  deleteGroup,
  clearChatHistory
}) {
  if (!showInfo || !activeChatData) return null;

  return (
    <aside className={`absolute inset-y-0 right-0 w-full sm:w-80 lg:w-[350px] bg-white dark:bg-gray-900 border-l border-gray-100 dark:border-gray-800 z-[60] flex flex-col shadow-[-10px_0_30px_-10px_rgba(0,0,0,0.1)] dark:shadow-none transition-transform duration-300 md:relative md:inset-auto md:z-10 md:shadow-none ${showInfo ? 'translate-x-0' : 'translate-x-full md:hidden'}`}>
      <header className="px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between min-h-[85px] bg-gray-50/50 dark:bg-gray-900/50">
        <h4 className="text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">Information</h4>
        <button onClick={() => setShowInfo(false)} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"><X size={18} /></button>
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar">
        <div className="p-8 flex flex-col items-center text-center bg-gray-50/30 dark:bg-gray-900/30 border-b border-gray-100 dark:border-gray-800">
          <div className="relative mb-5 group">
            <div className="h-28 w-28 rounded-full p-1.5 shadow-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20">
              <SafeImage src={activeChatData?.isGroup ? activeChatData.groupPhoto : otherParticipant?.photo} className="w-full h-full object-cover rounded-full border-2 border-white dark:border-gray-900" fallback={activeChatData?.isGroup ? Users : UserProfileIcon} />
              {activeChatData?.isGroup && activeChatData.adminId === userId && (
                <label className="absolute inset-1.5 flex items-center justify-center bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                  <Camera size={24} />
                  <input type="file" className="hidden" accept="image/*" onChange={handleGroupPhotoUpdate} />
                </label>
              )}
            </div>
            {!activeChatData?.isGroup && isUserOnline(otherParticipant) && (
              <div className="absolute bottom-1 right-2 w-5 h-5 bg-green-500 rounded-full border-4 border-white dark:border-gray-950 shadow-sm" />
            )}
          </div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-xl font-black text-gray-900 dark:text-white truncate max-w-[200px]">{activeChatData?.isGroup ? activeChatData.groupName : otherParticipant?.name}</h3>
            {!activeChatData?.isGroup && (
              <Link to={`/profile/${otherParticipant?.id}`} className="p-1 rounded-md text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors">
                <ExternalLink size={14} />
              </Link>
            )}
          </div>
          <p className="text-[10px] font-bold tracking-widest text-emerald-600/70 uppercase">{activeChatData?.isGroup ? "Connect Group" : "Direct Message"}</p>
        </div>

        <div className="p-6 space-y-6">
          <div className="flex justify-between items-center px-1">
            <h5 className="text-[10px] font-bold   tracking-widest text-gray-400">Participants</h5>
            {activeChatData?.isGroup && activeChatData.adminId === userId && (
              <button onClick={() => setIsAddMemberOpen(true)} className="text-[10px] font-bold   text-emerald-600 hover:underline">Add Person</button>
            )}
          </div>
          <div className="space-y-3">
            {activeChatData?.participants.map(pId => {
              const u = users.find(x => x.id === pId);
              return (
                <div key={pId} className="flex items-center justify-between group/u p-2.5 rounded-2xl hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-all border border-transparent hover:border-gray-100 dark:hover:border-gray-800">
                  <Link to={`/profile/${pId}`} className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="h-10 w-10 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden shadow-sm flex-shrink-0">
                      <SafeImage src={u?.photo} className="w-full h-full object-cover" fallback={UserProfileIcon} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-900 dark:text-white truncate group-hover/u:text-emerald-600 transition-colors">{u?.name || "Member"}</p>
                      <p className="text-[9px] font-black   tracking-tighter text-gray-400">{pId === activeChatData.adminId ? "Creator & Admin" : "Community Member"}</p>
                    </div>
                  </Link>
                  {activeChatData.isGroup && activeChatData.adminId === userId && pId !== userId && (
                    <button onClick={() => removeMember(pId)} className="p-2 text-red-500 opacity-0 group-hover/u:opacity-100 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-all" title="Remove Member"><UserMinus size={16} /></button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {activeChatData?.isGroup && activeChatData.adminId === userId && (
          <div className="pt-8 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <button onClick={() => { setNewGroupName(activeChatData.groupName); setIsRenameOpen(true); }} className="w-full py-4 rounded-2xl bg-gray-50 dark:bg-gray-900 text-xs font-black   tracking-wider text-gray-500 flex items-center justify-center gap-3 hover:bg-emerald-500 hover:text-white transition-all shadow-sm"><Edit2 size={16} /> Rename Group</button>
            <button onClick={deleteGroup} className="w-full py-4 rounded-2xl bg-red-50 dark:bg-red-500/5 text-xs font-black   tracking-wider text-red-500 flex items-center justify-center gap-3 hover:bg-red-600 hover:text-white transition-all shadow-sm"><Trash2 size={16} /> Terminate Group</button>
          </div>
        )}

        {!activeChatData?.isGroup && (
          <div className="px-6 pb-8 space-y-3">
            <button onClick={clearChatHistory} className="w-full py-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/50 text-xs font-bold tracking-wider text-gray-500 flex items-center justify-center gap-2 hover:bg-red-500 hover:text-white transition-all shadow-sm border border-gray-100 dark:border-gray-800"><Trash2 size={14} /> Clear History</button>
          </div>
        )}
      </div>
    </aside>
  );
}
