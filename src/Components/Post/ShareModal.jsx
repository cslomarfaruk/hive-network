import React, { useState, useMemo } from "react";
import {
  X, Copy, Check, Repeat2, Send, MessageCircle,
  Search, Link as LinkIcon, Globe, ShieldCheck,
  ChevronRight, Users, Share2
} from "lucide-react";
import SafeImage from "../SafeImage";
import UserProfileIcon from "../../images/up.svg";
import { getImgUrl, getOrCreateChat } from "../FirebaseOperations";
import { db } from "../../firebase";
import { addDoc, collection, serverTimestamp, doc, updateDoc, increment } from "firebase/firestore";

const ShareModal = ({ isOpen, onClose, post, currentUserData, users, onShareToFeed }) => {
  const [activeTab, setActiveTab] = useState("options"); // options, friends
  const [searchTerm, setSearchTerm] = useState("");
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(null); // id of user sending to

  const friends = useMemo(() => {
    if (!currentUserData?.friends) return [];
    return users.filter(u => currentUserData.friends[u.id] === true);
  }, [currentUserData, users]);

  const filteredFriends = friends.filter(f =>
    f.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.nickname?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCopyLink = () => {
    const link = `${window.location.origin}/post/${post.post_ID}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendToChat = async (friend) => {
    if (sending) return;
    setSending(friend.id);
    try {
      const chatId = await getOrCreateChat(currentUserData.id, friend.id);
      if (chatId) {
        const postLink = `${window.location.origin}/post/${post.post_ID}`;
        const msgData = {
          senderId: currentUserData.id,
          senderName: currentUserData.name,
          senderPhoto: currentUserData.photo,
          text: `Shared a post with you:\n${postLink}`,
          timestamp: serverTimestamp(),
          isSeen: false,
          seenBy: [currentUserData.id]
        };
        await addDoc(collection(db, `chatList/${chatId}/messages`), msgData);
        await updateDoc(doc(db, "chatList", chatId), {
          lastMessage: "Shared a post",
          lastActivity: serverTimestamp(),
          lastSenderId: currentUserData.id,
          [`unreadCount.${friend.id}`]: increment(1)
        });
      }
      setSending("done");
      setTimeout(() => {
        setSending(null);
        onClose();
      }, 1000);
    } catch (err) {
      console.error("Share to chat error:", err);
      setSending(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md shadow-2xl border border-gray-100 dark:border-gray-800 animate-scale-in overflow-hidden flex flex-col max-h-[90vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-gray-50 dark:border-gray-800 flex items-center justify-between bg-gray-50/50 dark:bg-gray-800/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <Share2 size={20} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white tracking-tight">Share Post</h3>
              <p className="text-[10px] font-bold text-gray-400 tracking-wider uppercase">Spread the buzz</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all text-gray-400 active:scale-90">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === "options" ? (
            <div className="space-y-4">
              {/* Copy Link */}
              <button
                onClick={handleCopyLink}
                className="w-full p-4 rounded-3xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 flex items-center justify-between group hover:border-emerald-500/30 transition-all"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-white dark:bg-gray-900 shadow-sm flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
                    {copied ? <Check size={24} /> : <LinkIcon size={24} />}
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-gray-900 dark:text-white">{copied ? "Link Copied!" : "Copy Link"}</p>
                    <p className="text-[10px] text-gray-400 font-medium tracking-tight">Share this post anywhere</p>
                  </div>
                </div>
                <ChevronRight size={18} className="text-gray-300" />
              </button>

              {/* Share to Timeline */}
              <button
                onClick={() => { onShareToFeed(post); onClose(); }}
                className="w-full p-4 rounded-3xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 flex items-center justify-between group hover:border-emerald-500/30 transition-all"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-white dark:bg-gray-900 shadow-sm flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
                    <Repeat2 size={24} />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-gray-900 dark:text-white">Share to Profile</p>
                    <p className="text-[10px] text-gray-400 font-medium tracking-tight">Repost to your timeline</p>
                  </div>
                </div>
                <ChevronRight size={18} className="text-gray-300" />
              </button>

              {/* Send to Friend */}
              <button
                onClick={() => setActiveTab("friends")}
                className="w-full p-4 rounded-3xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 flex items-center justify-between group hover:border-emerald-500/30 transition-all"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-white dark:bg-gray-900 shadow-sm flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
                    <MessageCircle size={24} />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-gray-900 dark:text-white">Send to Friends</p>
                    <p className="text-[10px] text-gray-400 font-medium tracking-tight">Direct message a friend</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-2">
                    {friends.slice(0, 3).map(f => (
                      <div key={f.id} className="w-6 h-6 rounded-full border-2 border-white dark:border-gray-800 overflow-hidden shadow-sm">
                        <SafeImage src={f.photo} className="w-full h-full object-cover" fallback={UserProfileIcon} />
                      </div>
                    ))}
                  </div>
                  <ChevronRight size={18} className="text-gray-300" />
                </div>
              </button>
            </div>
          ) : (
            <div className="space-y-4 h-full flex flex-col">
              <div className="flex items-center gap-3 mb-2">
                <button onClick={() => setActiveTab("options")} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all text-gray-400"><Users size={18} /></button>
                <div className="flex-1 relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Find a friend..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-xl py-2 pl-9 pr-4 text-xs focus:ring-2 focus:ring-emerald-500/20 transition-all dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-2 flex-1 overflow-y-auto min-h-[300px]">
                {filteredFriends.length > 0 ? (
                  filteredFriends.map(friend => (
                    <div
                      key={friend.id}
                      className="flex items-center justify-between p-3 rounded-2xl hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-all border border-transparent hover:border-gray-100 dark:hover:border-gray-800 group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white dark:border-gray-800 shadow-sm">
                          <SafeImage src={friend.photo} className="w-full h-full object-cover" fallback={UserProfileIcon} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-gray-900 dark:text-white truncate">{friend.name}</p>
                          <p className="text-[10px] text-gray-400 font-medium truncate">@{friend.nickname || "member"}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleSendToChat(friend)}
                        disabled={sending === friend.id}
                        className={`px-4 py-2 rounded-xl text-[10px] font-bold tracking-wider transition-all active:scale-95 flex items-center gap-2 ${sending === friend.id ? 'bg-emerald-500 text-white' : sending === 'done' && sending !== friend.id ? 'bg-gray-100 text-gray-400 opacity-50' : 'bg-gray-100 dark:bg-gray-800 text-emerald-600 hover:bg-emerald-600 hover:text-white shadow-sm'}`}
                      >
                        {sending === friend.id ? (
                          <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : sending === 'done' ? <Check size={14} /> : <Send size={14} />}
                        <span>{sending === friend.id ? "Sending..." : sending === 'done' ? "Sent" : "Send"}</span>
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center py-10 text-center opacity-50">
                    <Users size={40} className="text-gray-300 mb-3" />
                    <p className="text-xs font-bold text-gray-400">No connections found</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-50 dark:border-gray-800 bg-gray-50/30 dark:bg-gray-900/20 flex items-center justify-center gap-6">
          <div className="flex flex-col items-center gap-1.5 opacity-50 grayscale hover:grayscale-0 hover:opacity-100 transition-all cursor-not-allowed">
            <div className="w-10 h-10 rounded-2xl bg-white dark:bg-gray-800 shadow-sm flex items-center justify-center text-blue-500">
              <Globe size={20} />
            </div>
            <span className="text-[8px] font-bold uppercase tracking-widest text-gray-400">Facebook</span>
          </div>
          <div className="flex flex-col items-center gap-1.5 opacity-50 grayscale hover:grayscale-0 hover:opacity-100 transition-all cursor-not-allowed">
            <div className="w-10 h-10 rounded-2xl bg-white dark:bg-gray-800 shadow-sm flex items-center justify-center text-sky-400">
              <Globe size={20} />
            </div>
            <span className="text-[8px] font-bold uppercase tracking-widest text-gray-400">Twitter</span>
          </div>
          <div className="flex flex-col items-center gap-1.5 opacity-50 grayscale hover:grayscale-0 hover:opacity-100 transition-all cursor-not-allowed">
            <div className="w-10 h-10 rounded-2xl bg-white dark:bg-gray-800 shadow-sm flex items-center justify-center text-emerald-500">
              <ShieldCheck size={20} />
            </div>
            <span className="text-[8px] font-bold uppercase tracking-widest text-gray-400">WhatsApp</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;
