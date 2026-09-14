import React, { useState } from "react";
import { Reply, Edit2, Trash2, Check, CheckCheck, User, ExternalLink } from "lucide-react";
import SafeImage from "../SafeImage";
import { getImgUrl } from "../FirebaseOperations";
import UserProfileIcon from "../../images/up.svg";
import { useNavigate } from "react-router-dom";

export default function MessageItem({
  message: m,
  userId,
  onReply,
  onEdit,
  onDelete,
  formatTime,
  MessageContent,
  isGroup,
  participants = []
}) {
  const [showStatusNames, setShowStatusNames] = useState(false);
  const [showSenderCard, setShowSenderCard] = useState(false);
  const isOwn = m.senderId === userId;
  const navigate = useNavigate();

  const renderStatus = () => {
    if (!isOwn) return null;
    if (m.isDeleted) return null;

    // Status logic:
    // Sent: 1 check (gray)
    // Seen: 2 checks (emerald)
    const isSeen = isGroup ? (m.seenBy?.filter(id => id !== m.senderId).length > 0) : m.isSeen;

    return (
      <div className="flex items-center ml-1" title={isSeen ? "Seen" : "Sent"}>
        {isSeen ? (
          <CheckCheck size={12} className="text-emerald-400" />
        ) : (
          <Check size={12} className="text-gray-400" />
        )}
      </div>
    );
  };

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} group items-end gap-2 mb-4 px-3 sm:px-4`}>
      {!isOwn && (
        <div className="relative">
          <div
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden border-2 border-white dark:border-gray-900 shadow-sm mb-1 cursor-pointer hover:ring-2 hover:ring-emerald-500 transition-all"
            onClick={() => setShowSenderCard(!showSenderCard)}
          >
            <SafeImage
              src={getImgUrl(m.senderPhoto)}
              className="w-full h-full object-cover"
              fallback={UserProfileIcon}
            />
          </div>

          {showSenderCard && (
            <div className="absolute bottom-full left-0 mb-2 w-48 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 p-4 z-[50] animate-fade-in">
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-emerald-500 mb-2">
                  <SafeImage src={getImgUrl(m.senderPhoto)} className="w-full h-full object-cover" fallback={UserProfileIcon} />
                </div>
                <h5 className="text-sm font-bold text-gray-900 dark:text-white mb-1">{m.senderName}</h5>
                <button
                  onClick={() => navigate(`/profile/${m.senderId}`)}
                  className="w-full py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all"
                >
                  <User size={14} /> View Profile
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[85%] sm:max-w-[70%] relative group/msg`}>
        {/* Reply Preview */}
        {m.replyTo && (
          <div className={`mb-[-12px] z-0 flex items-center gap-2 px-3 pt-2 pb-4 rounded-t-2xl bg-gray-100/80 dark:bg-gray-800/50 text-[10px] font-bold text-gray-500 border-l-4 border-emerald-500/50 max-w-full truncate cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors shadow-inner`}
            onClick={() => {
              const target = document.getElementById(`msg-${m.replyTo.id}`);
              target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              target?.classList.add('ring-2', 'ring-emerald-500', 'ring-offset-2');
              setTimeout(() => target?.classList.remove('ring-2', 'ring-emerald-500', 'ring-offset-2'), 2000);
            }}
          >
            <Reply size={10} className="shrink-0 text-emerald-500" />
            <span className="opacity-80 truncate">{m.replyTo.senderName}: {m.replyTo.text}</span>
          </div>
        )}

        {/* Message Bubble */}
        <div
          id={`msg-${m.id}`}
          onClick={() => {
            if (m.isDeleted) return;
            setShowStatusNames(!showStatusNames);
          }}
          className={`relative z-10 px-4 py-2.5 transition-all shadow-sm cursor-pointer active:scale-[0.98] ${m.isDeleted
            ? 'bg-gray-100 dark:bg-gray-900 text-gray-400 italic rounded-2xl'
            : isOwn
              ? 'chat-bubble-sender'
              : 'chat-bubble-receiver'
            }`}
        >
          {/* Bubble Tail */}
          {!m.isDeleted && (
            <div className={isOwn ? 'chat-bubble-tail-sender' : 'chat-bubble-tail-receiver'} />
          )}

          {!isOwn && isGroup && !m.isDeleted && (
            <p className="text-[10px] font-black text-emerald-500 mb-1   tracking-tighter opacity-80">{m.senderName}</p>
          )}
          <MessageContent text={m.text} file={m.file} />

          <div className="flex items-center justify-end gap-1 mt-1 opacity-60">
            {m.isEdited && !m.isDeleted && <span className="text-[8px] font-black   tracking-tighter mr-1">Edited</span>}
            <span className="text-[9px] font-bold   tracking-wider">{formatTime(m.timestamp)}</span>
            {renderStatus()}
          </div>
        </div>

        {/* Action Buttons - Desktop (Hover) */}
        {!m.isDeleted && (
          <div className={`absolute ${isOwn ? 'right-full mr-2' : 'left-full ml-2'} top-1/2 -translate-y-1/2 hidden md:flex items-center gap-1 opacity-0 group-hover/msg:opacity-100 transition-all duration-200 z-20 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md p-1.5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl`}>
            <button onClick={(e) => { e.stopPropagation(); onReply(m); }} className="p-2 text-gray-500 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-xl transition-all" title="Reply"><Reply size={16} /></button>
            {isOwn && (
              <>
                <button onClick={(e) => { e.stopPropagation(); onEdit(m); }} className="p-2 text-gray-500 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-xl transition-all" title="Edit"><Edit2 size={16} /></button>
                <button onClick={(e) => { e.stopPropagation(); onDelete(m.id); }} className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-all" title="Delete"><Trash2 size={16} /></button>
              </>
            )}
          </div>
        )}

        {/* Seen Status List & Mobile Actions */}
        {showStatusNames && !m.isDeleted && (
          <div className="mt-2 flex flex-col gap-2 w-full animate-fade-in max-w-[200px]">
            {/* Mobile Action Buttons */}
            <div className={`flex md:hidden items-center gap-1 z-20 bg-white dark:bg-gray-900 p-1.5 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm ${isOwn ? 'justify-end' : 'justify-start'}`}>
              <button onClick={(e) => { e.stopPropagation(); onReply(m); }} className="p-2 text-gray-500 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-lg transition-all" title="Reply"><Reply size={16} /></button>
              {isOwn && (
                <>
                  <button onClick={(e) => { e.stopPropagation(); onEdit(m); }} className="p-2 text-gray-500 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg transition-all" title="Edit"><Edit2 size={16} /></button>
                  <button onClick={(e) => { e.stopPropagation(); onDelete(m.id); }} className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-all" title="Delete"><Trash2 size={16} /></button>
                </>
              )}
            </div>

            <div className={`flex items-center gap-2 px-2 py-1 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-100 dark:border-gray-800 ${isOwn ? 'self-end' : 'self-start'}`}>
              <span className="text-[9px] font-bold text-gray-400 tracking-widest">Message Status</span>
            </div>
            {isGroup ? (
              <div className="flex flex-wrap gap-1 px-1">
                {m.seenBy?.length > 1 ? (
                  m.seenBy.filter(id => id !== m.senderId).map(uid => {
                    const u = participants.find(p => p.id === uid);
                    return u ? (
                      <span key={uid} className="text-[9px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCheck size={10} /> {u.name}
                      </span>
                    ) : null;
                  })
                ) : (
                  <span className="text-[9px] font-bold text-gray-400 px-2 italic">No one seen yet</span>
                )}
              </div>
            ) : (
              <div className="px-2">
                <span className={`text-[9px] font-bold ${m.isSeen ? 'text-emerald-500' : 'text-gray-400'} flex items-center gap-1`}>
                  {m.isSeen ? <CheckCheck size={10} /> : <Check size={10} />}
                  {m.isSeen ? 'Seen by recipient' : 'Sent (Not seen yet)'}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
