import React, { useEffect, useState, useRef, useMemo } from "react";
import {
  addDoc,
  onSnapshot,
  arrayRemove,
  arrayUnion,
  deleteDoc,
  doc,
  updateDoc,
  where,
  orderBy,
  serverTimestamp,
  increment,
  collection,
  query,
  limit,
  startAfter,
  getDocs
} from "firebase/firestore";
import { db } from "../firebase";
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { shadesOfPurple } from 'react-syntax-highlighter/dist/esm/styles/hljs';
import { useNavigate, useParams } from "react-router-dom";
import { imageUpload, getImgUrl, getOrCreateChat } from "./FirebaseOperations";
import {
  Check, Terminal, Trash2, MessageSquare, Loader2, X, CheckCheck,
  Plus
} from "lucide-react";

// Sub-components
import ChatSidebar from "./Chat/ChatSidebar";
import ChatHeader from "./Chat/ChatHeader";
import MessageItem from "./Chat/MessageItem";
import ChatInput from "./Chat/ChatInput";
import ChatInfo from "./Chat/ChatInfo";
import SafeImage from "./SafeImage";

export default function Chat({ users = [], currentUserData }) {
  const userId = currentUserData?.id;
  const [activeChat, setActiveChat] = useState(null);
  const [chats, setChats] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [message, setMessage] = useState("");
  const [showInfo, setShowInfo] = useState(window.innerWidth > 1024);
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedGroupMembers, setSelectedGroupMembers] = useState([]);
  const [replyingTo, setReplyingTo] = useState(null);
  const [showEmojiMenu, setShowEmojiMenu] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [lastVisible, setLastVisible] = useState(null);
  const [isUploadingGroupPhoto, setIsUploadingGroupPhoto] = useState(false);
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [lastSentTime, setLastSentTime] = useState(0);
  const [previewFile, setPreviewFile] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState({});
  const [editingMessage, setEditingMessage] = useState(null);
  const [deletingMessageId, setDeletingMessageId] = useState(null);
  const [fullscreenMedia, setFullscreenMedia] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [initialLastRead, setInitialLastRead] = useState(null);
  const PAGE_SIZE = 30;

  const emojis = ["❤️", "😂", "😮", "😢", "😡", "👍", "🔥", "✨", "🙌", "😊", "👋", "🎉", "🤔", "👀", "🚀", "💯", "😎", "👾", "🎨", "🍕"];

  const messagesEndRef = useRef(null);
  const messageListRef = useRef(null);
  const emojiMenuRef = useRef(null);
  const navigate = useNavigate();
  const { chatId: urlChatId } = useParams();

  const friends = useMemo(() =>
    currentUserData?.friends ? users.filter((u) => currentUserData.friends[u.id] === true) : []
    , [currentUserData, users]);

  const activeChatData = useMemo(() => chats.find(c => c.id === activeChat), [chats, activeChat]);
  const otherParticipantId = useMemo(() => activeChatData?.participants?.find(p => p !== userId), [activeChatData, userId]);
  const otherParticipant = useMemo(() => users.find(u => u.id === otherParticipantId), [users, otherParticipantId]);

  const scrollToBottom = (instant = false) => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: instant ? "auto" : "smooth" });
    }
  };

  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom();
    }
  }, [messages.length]);

  useEffect(() => {
    if (urlChatId && urlChatId !== activeChat) {
      setActiveChat(urlChatId);
      setMessages([]);
      setLastVisible(null);
      setHasMore(true);

      // Get current lastRead for this chat before we clear it
      const chat = chats.find(c => c.id === urlChatId);
      if (chat) {
        setInitialLastRead(chat.lastRead?.[userId] || null);
      }
    } else if (!urlChatId && activeChat) {
      setActiveChat(null);
    }
  }, [urlChatId, activeChat]);

  // Load Chats
  useEffect(() => {
    if (!userId) return;
    const q = query(
      collection(db, "chatList"),
      where("participants", "array-contains", userId)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })).sort((a, b) => (b.lastActivity?.toDate() || 0) - (a.lastActivity?.toDate() || 0));
      setChats(chatData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [userId]);

  // Load Messages & Handle Seen Status
  useEffect(() => {
    if (!activeChat || !userId) {
      setMessages([]);
      return;
    }

    setMessagesLoading(true);
    const messagesRef = collection(db, `chatList/${activeChat}/messages`);
    const q = query(messagesRef, orderBy("timestamp", "desc"), limit(PAGE_SIZE));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgData = snapshot.docs.map(doc => {
        const data = doc.data();
        const m = { id: doc.id, ...data };

        // Mark as seen if not sender
        if (data.senderId !== userId && (!data.seenBy?.includes(userId) || !data.isSeen)) {
          if (activeChatData?.isGroup) {
            updateDoc(doc.ref, { seenBy: arrayUnion(userId) });
          } else {
            updateDoc(doc.ref, { isSeen: true });
          }
        }
        return m;
      }).reverse();

      setMessages(msgData);
      if (snapshot.docs.length > 0) {
        setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
      }
      setHasMore(snapshot.docs.length === PAGE_SIZE);
      setMessagesLoading(false);

      setTimeout(() => scrollToBottom(true), 100);

      updateDoc(doc(db, "chatList", activeChat), {
        [`unreadCount.${userId}`]: 0,
        [`lastRead.${userId}`]: serverTimestamp()
      });
    });

    return () => unsubscribe();
  }, [activeChat, userId, activeChatData?.isGroup]);

  const loadMoreMessages = async () => {
    if (!hasMore || !activeChat || !lastVisible || messagesLoading) return;
    setMessagesLoading(true);
    const messagesRef = collection(db, `chatList/${activeChat}/messages`);
    const q = query(messagesRef, orderBy("timestamp", "desc"), startAfter(lastVisible), limit(PAGE_SIZE));
    try {
      const snapshot = await getDocs(q);
      const olderMessages = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).reverse();
      const scrollHeightBefore = messageListRef.current?.scrollHeight || 0;
      setMessages(prev => [...olderMessages, ...prev]);
      setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
      setHasMore(snapshot.docs.length === PAGE_SIZE);
      setTimeout(() => {
        if (messageListRef.current) {
          const scrollHeightAfter = messageListRef.current.scrollHeight;
          messageListRef.current.scrollTop = scrollHeightAfter - scrollHeightBefore;
        }
      }, 0);
    } catch (err) { console.error(err); } finally { setMessagesLoading(false); }
  };

  const handleScroll = (e) => {
    if (e.target.scrollTop === 0 && hasMore && !messagesLoading) loadMoreMessages();
  };

  const isUserOnline = (u) => {
    if (!u || !u.lastSeen) return false;
    const lastSeen = u.lastSeen.toDate ? u.lastSeen.toDate() : new Date(u.lastSeen);
    return (new Date() - lastSeen) < 180000;
  };

  // Typing Indicator
  useEffect(() => {
    if (!activeChat || !userId) return;
    const updateTyping = async (typing) => {
      await updateDoc(doc(db, "chatList", activeChat), { [`typing.${userId}`]: typing });
    };
    if (message.length > 0 && !isTyping) {
      setIsTyping(true); updateTyping(true);
    } else if (message.length === 0 && isTyping) {
      setIsTyping(false); updateTyping(false);
    }
    const timeout = setTimeout(() => {
      if (isTyping) { setIsTyping(false); updateTyping(false); }
    }, 3000);
    return () => clearTimeout(timeout);
  }, [message, activeChat, userId, isTyping]);

  // Emoji Menu Outside Click Handler
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (emojiMenuRef.current && !emojiMenuRef.current.contains(event.target)) {
        setShowEmojiMenu(false);
      }
    };
    if (showEmojiMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showEmojiMenu]);

  useEffect(() => {
    if (!activeChat) return;
    const unsub = onSnapshot(doc(db, "chatList", activeChat), (doc) => {
      if (doc.exists()) setTypingUsers(doc.data().typing || {});
    });
    return () => unsub();
  }, [activeChat]);

  const sendMessage = async (e) => {
    e?.preventDefault();
    if (honeypot) return;
    const now = Date.now();
    if (now - lastSentTime < 500) return;
    setLastSentTime(now);

    const textToSend = message.trim();
    setMessage("");
    setReplyingTo(null);
    setPreviewFile(null);

    if (!textToSend && !previewFile || !activeChat) return;
    setSending(true);

    if (editingMessage) {
      const msgId = editingMessage.id;
      setEditingMessage(null);
      try {
        await updateDoc(doc(db, `chatList/${activeChat}/messages`, msgId), {
          text: textToSend, isEdited: true, editedAt: serverTimestamp()
        });
        if (messages[messages.length - 1]?.id === msgId) {
          await updateDoc(doc(db, "chatList", activeChat), { lastMessage: textToSend });
        }
        setSending(false); return;
      } catch (err) { console.error(err); setSending(false); return; }
    }

    let fileData = null;
    if (previewFile) {
      const url = await imageUpload(previewFile, "chatFile");
      if (url) fileData = { url, name: previewFile.name, size: previewFile.size, type: previewFile.type };
    }

    const msgData = {
      senderId: userId,
      text: textToSend,
      file: fileData,
      timestamp: serverTimestamp(),
      senderName: currentUserData.name,
      senderPhoto: currentUserData.photo,
      seenBy: [userId],
      isSeen: false,
      replyTo: replyingTo ? { id: replyingTo.id, text: replyingTo.text, senderName: replyingTo.senderName } : null
    };

    try {
      await addDoc(collection(db, `chatList/${activeChat}/messages`), msgData);
      const updates = {
        lastMessage: fileData ? `📄 ${fileData.name}` : message.trim(),
        lastActivity: serverTimestamp(),
        lastSenderId: userId,
        [`typing.${userId}`]: false,
      };
      activeChatData.participants.forEach(pId => {
        if (pId !== userId) updates[`unreadCount.${pId}`] = increment(1);
      });
      await updateDoc(doc(db, "chatList", activeChat), updates);
      setIsTyping(false); scrollToBottom();
    } catch (err) { console.error(err); } finally { setSending(false); }
  };

  const deleteMessage = async (msgId) => {
    if (!activeChat) return;
    try {
      await updateDoc(doc(db, `chatList/${activeChat}/messages`, msgId), {
        text: "🚫 This message was deleted.",
        file: null,
        isDeleted: true,
        deletedAt: serverTimestamp()
      });
      setDeletingMessageId(null);
    } catch (err) { console.error("Neural Erasure Failure:", err); }
  };

  const clearChatHistory = async () => {
    if (!activeChat) return;
    if (!window.confirm("Are you sure you want to clear this chat's history? This cannot be undone.")) return;

    try {
      const messagesRef = collection(db, `chatList/${activeChat}/messages`);
      const snapshot = await getDocs(messagesRef);
      const batch = snapshot.docs.map(d => deleteDoc(d.ref));
      await Promise.all(batch);

      await updateDoc(doc(db, "chatList", activeChat), {
        lastMessage: "Conversation cleared",
        lastActivity: serverTimestamp()
      });

      setMessages([]);
      setShowInfo(false);
    } catch (err) {
      console.error("Total Wipeout Failure:", err);
    }
  };

  const MessageContent = ({ text, file }) => {
    if (file) {
      const isImage = file.type?.startsWith('image/') || file.url?.match(/\.(jpeg|jpg|gif|png|webp)$/i);
      const isVideo = file.type?.startsWith('video/') || file.url?.match(/\.(mp4|webm|ogg)$/i);
      const isAudio = file.type?.startsWith('audio/') || file.url?.match(/\.(mp3|wav|ogg)$/i);

      return (
        <div className="flex flex-col gap-3">
          {isImage && (
            <div className="relative group/media cursor-pointer overflow-hidden rounded-xl border border-white/10" onClick={() => setFullscreenMedia({ url: file.url, type: 'image' })}>
              <SafeImage src={file.url} className="w-full max-h-[350px] object-cover transition-transform duration-500 group-hover/media:scale-105" />
              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/media:opacity-100 transition-opacity flex items-center justify-center">
                <div className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white shadow-2xl scale-75 group-hover/media:scale-100 transition-transform">
                  <Plus size={24} />
                </div>
              </div>
            </div>
          )}
          {isVideo && (
            <div className="relative rounded-xl overflow-hidden bg-black/20 border border-white/10 group/video">
              <video src={file.url} controls className="w-full max-h-[350px] outline-none" />
              <button
                onClick={() => setFullscreenMedia({ url: file.url, type: 'video' })}
                className="absolute top-2 right-2 p-1.5 bg-black/40 backdrop-blur-sm text-white rounded-lg opacity-0 group-hover/video:opacity-100 transition-opacity"
              >
                <Plus size={16} />
              </button>
            </div>
          )}
          {isAudio && (
            <div className="p-1 bg-white/5 dark:bg-black/20 rounded-xl border border-white/10">
              <audio src={file.url} controls className="w-full h-10 invert dark:invert-0 opacity-80" />
            </div>
          )}
          {!isImage && !isVideo && !isAudio && (
            <div className="flex items-center gap-3 p-3 bg-white/10 rounded-xl border border-white/20">
              <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400">
                <Terminal size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold truncate text-white">{file.name}</p>
                <p className="text-[9px] font-medium opacity-60  tracking-widest text-emerald-200">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              <a href={file.url} download={file.name} target="_blank" rel="noreferrer" className="p-2 hover:bg-emerald-500 text-emerald-400 hover:text-white rounded-xl transition-all shadow-sm border border-emerald-500/30">
                <Terminal size={18} />
              </a>
            </div>
          )}
          {text && <p className="leading-relaxed text-sm whitespace-pre-wrap font-medium">{text}</p>}
        </div>
      );
    }
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const parts = typeof text === 'string' ? text.split(urlRegex) : [text];

    const content = parts.map((part, i) => {
      if (part.match(urlRegex)) {
        return (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-400 font-bold underline hover:text-emerald-300 break-all inline-flex items-center gap-1 my-1"
          >
            {part} <Check size={12} className="shrink-0" />
          </a>
        );
      }
      return part;
    });

    const codeMatch = typeof text === 'string' && text.match(/```(\w+)?\n([\s\S]*?)```/);
    if (codeMatch) {
      return (
        <div className="rounded-xl overflow-hidden border border-white/10 my-2">
          <SyntaxHighlighter language={codeMatch[1] || 'js'} style={shadesOfPurple} customStyle={{ margin: 0, fontSize: '0.75rem', padding: '0.75rem' }}>{codeMatch[2]}</SyntaxHighlighter>
        </div>
      );
    }
    return <p className="leading-relaxed whitespace-pre-wrap text-sm font-medium">{content}</p>;
  };

  const formatTime = (ts) => {
    if (!ts) return "";
    const date = ts.toDate ? ts.toDate() : new Date(ts);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  // Group Handlers
  const createGroup = async () => {
    if (!groupName.trim() || selectedGroupMembers.length === 0) return;
    try {
      const participants = [userId, ...selectedGroupMembers].sort();
      const unreadCount = {}; participants.forEach(p => unreadCount[p] = 0);
      const newRef = await addDoc(collection(db, "chatList"), {
        participants, isGroup: true, groupName: groupName.trim(), lastActivity: serverTimestamp(), createdAt: serverTimestamp(), adminId: userId, lastMessage: "Group Created", unreadCount
      });
      setIsCreateGroupOpen(false); setGroupName(""); setSelectedGroupMembers([]); navigate(`/chat/${newRef.id}`);
    } catch (err) { console.error(err); }
  };

  const renameGroup = async () => {
    if (!newGroupName.trim() || !activeChatData?.isGroup || activeChatData.adminId !== userId) return;
    try {
      await updateDoc(doc(db, "chatList", activeChat), { groupName: newGroupName.trim() });
      setIsRenameOpen(false);
    } catch (err) { console.error(err); }
  };

  const addMember = async (targetId) => {
    if (!activeChatData?.isGroup || activeChatData.adminId !== userId) return;
    try {
      await updateDoc(doc(db, "chatList", activeChat), { participants: arrayUnion(targetId), [`unreadCount.${targetId}`]: 0 });
    } catch (err) { console.error(err); }
  };

  const removeMember = async (targetId) => {
    if (!activeChatData?.isGroup || activeChatData.adminId !== userId || targetId === userId) return;
    try {
      await updateDoc(doc(db, "chatList", activeChat), { participants: arrayRemove(targetId) });
    } catch (err) { console.error(err); }
  };

  const deleteGroup = async () => {
    if (!activeChatData?.isGroup || activeChatData.adminId !== userId) return;
    if (!window.confirm("Delete this group?")) return;
    try {
      await deleteDoc(doc(db, "chatList", activeChat)); setActiveChat(null); navigate("/chat");
    } catch (err) { console.error(err); }
  };

  const handleGroupPhotoUpdate = async (e) => {
    const file = e.target.files[0]; if (!file || !activeChatData?.isGroup) return;
    setIsUploadingGroupPhoto(true);
    try {
      const url = await imageUpload(file, "groupPhoto");
      if (url) await updateDoc(doc(db, "chatList", activeChat), { groupPhoto: url });
    } finally { setIsUploadingGroupPhoto(false); }
  };

  // Drag and Drop Handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      setPreviewFile(file);
    }
  };

  return (
    <div
      className="flex h-full bg-gray-50 dark:bg-[#0a0a0c] no-scrollbar overflow-hidden relative"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag Overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-[150] bg-emerald-600/10 backdrop-blur-[2px] border-4 border-dashed border-emerald-500/50 m-4 rounded-[2rem] flex flex-col items-center justify-center animate-pulse pointer-events-none">
          <div className="w-24 h-24 bg-emerald-600 text-white rounded-full flex items-center justify-center shadow-2xl mb-4">
            <Plus size={48} />
          </div>
          <h3 className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">Drop files to share</h3>
          <p className="text-emerald-600/70 font-medium mt-2">Images, videos, and documents are supported</p>
        </div>
      )}

      <ChatSidebar
        chats={chats} activeChat={activeChat} users={users} userId={userId}
        searchTerm={searchTerm} setSearchTerm={setSearchTerm}
        setIsCreateGroupOpen={setIsCreateGroupOpen} navigate={navigate}
        isUserOnline={isUserOnline} formatTime={formatTime}
        friends={friends} startChat={async (f) => {
          const id = await getOrCreateChat(userId, f.id);
          if (id) navigate(`/chat/${id}`);
        }}
        className="bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 text-gray-500 hover:border-gray-300 dark:hover:border-gray-700 shadow-sm"
      />

      <div className={`flex-1 flex overflow-hidden ${!activeChat ? "hidden md:flex" : "flex"}`}>
        {activeChat ? (
          <>
            <div className="flex-1 flex flex-col min-w-0 bg-gray-50 dark:bg-[#0a0a0c]">
              <ChatHeader
                activeChatData={activeChatData} otherParticipant={otherParticipant}
                isUserOnline={isUserOnline} typingUsers={typingUsers}
                userId={userId} users={users} navigate={navigate}
                showInfo={showInfo} setShowInfo={setShowInfo}
              />

              {currentUserData?.email === "guest@hive.com" && (
                <div className="bg-emerald-500/10 border-b border-emerald-500/20 px-6 py-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Demo Mode Active</p>
                  </div>
                  <p className="text-[10px] text-emerald-600/70 font-medium">Messages sent as guest may be visible to other demo users.</p>
                </div>
              )}

              <div className="flex-1 flex overflow-hidden relative">
                <div className="flex-1 flex flex-col min-w-0 relative">
                  {/* Chat Texture Background */}
                  <div className="chat-texture" />
                  <main ref={messageListRef} onScroll={handleScroll} className="flex-1 overflow-y-auto py-6 relative z-10">
                    {messagesLoading && messages.length === 0 && <div className="h-full flex items-center justify-center"><Loader2 size={32} className="animate-spin text-emerald-500/50" /></div>}
                    {hasMore && (
                      <div className="flex justify-center py-2">
                        <button onClick={loadMoreMessages} className="text-[9px] font-bold   tracking-widest text-emerald-600 hover:underline">Load More</button>
                      </div>
                    )}
                    {messages.map((m, index) => {
                      const isNew = initialLastRead && m.timestamp && m.timestamp.toDate() > initialLastRead.toDate() && m.senderId !== userId;
                      const prevMsg = messages[index - 1];
                      const showUnreadSeparator = isNew && (!prevMsg || (prevMsg.timestamp && prevMsg.timestamp.toDate() <= initialLastRead.toDate()));

                      return (
                        <React.Fragment key={m.id}>
                          {showUnreadSeparator && (
                            <div className="flex items-center gap-4 my-6 px-4 animate-fade-in">
                              <div className="flex-1 h-[1px] bg-emerald-500/20" />
                              <span className="text-[10px] font-black   tracking-[0.2em] text-emerald-600 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 shadow-sm">New Messages</span>
                              <div className="flex-1 h-[1px] bg-emerald-500/20" />
                            </div>
                          )}
                          <MessageItem
                            message={m} userId={userId}
                            onReply={setReplyingTo} onEdit={(msg) => { setEditingMessage(msg); setMessage(msg.text); }}
                            onDelete={setDeletingMessageId} formatTime={formatTime}
                            MessageContent={MessageContent} isGroup={activeChatData?.isGroup}
                            participants={users.filter(u => activeChatData?.participants?.includes(u.id))}
                          />
                        </React.Fragment>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </main>

                  <ChatInput
                    message={message} setMessage={setMessage} sendMessage={sendMessage}
                    handleFileUpload={(e) => setPreviewFile(e.target.files[0])}
                    previewFile={previewFile} setPreviewFile={setPreviewFile}
                    showEmojiMenu={showEmojiMenu} setShowEmojiMenu={setShowEmojiMenu}
                    emojis={emojis} replyingTo={replyingTo} setReplyingTo={setReplyingTo}
                    editingMessage={editingMessage} setEditingMessage={setEditingMessage}
                    sending={sending} honeypot={honeypot} setHoneypot={setHoneypot}
                    emojiMenuRef={emojiMenuRef}
                  />
                </div>

              </div>
            </div>
            <ChatInfo
              showInfo={showInfo} setShowInfo={setShowInfo} activeChatData={activeChatData}
              otherParticipant={otherParticipant} userId={userId} isUserOnline={isUserOnline}
              handleGroupPhotoUpdate={handleGroupPhotoUpdate} users={users}
              setIsAddMemberOpen={setIsAddMemberOpen} removeMember={removeMember}
              setNewGroupName={setNewGroupName} setIsRenameOpen={setIsRenameOpen}
              deleteGroup={deleteGroup} clearChatHistory={clearChatHistory}
            />
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
            <div className="w-32 h-32 bg-emerald-500/10 rounded-3xl flex items-center justify-center text-emerald-600 mb-8 shadow-sm relative">
              <MessageSquare size={56} strokeWidth={1.5} />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">Your Messages</h2>
            <p className="text-gray-500 dark:text-gray-400 max-w-sm font-medium leading-relaxed">Select a conversation to start chatting.</p>
          </div>
        )}
      </div>



      {/* Group Modals */}
      {isCreateGroupOpen && (
        <div className="modal-overlay z-[100]" onClick={() => setIsCreateGroupOpen(false)}>
          <div className="modal-content animate-fade-in max-w-md h-[550px] flex flex-col bg-white dark:bg-gray-900 p-8 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">New Group</h3>
            <input type="text" placeholder="Group Name" value={groupName} onChange={e => setGroupName(e.target.value)} className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl py-3 px-4 text-sm font-medium mb-6 outline-none focus:border-emerald-500 transition-all" />
            <p className="text-[10px] font-bold   tracking-widest text-gray-400 mb-4 px-1">Select Friends</p>
            <div className="flex-1 overflow-y-auto px-4 pb-12 space-y-8 mt-2">
              {friends.map(f => (
                <div key={f.id} onClick={() => {
                  if (selectedGroupMembers.includes(f.id)) setSelectedGroupMembers(v => v.filter(id => id !== f.id));
                  else setSelectedGroupMembers(v => [...v, f.id]);
                }} className={`p-3 rounded-xl border-2 cursor-pointer transition-all flex justify-between items-center ${selectedGroupMembers.includes(f.id) ? 'bg-emerald-600 border-emerald-600 text-white shadow-md' : 'bg-gray-50 dark:bg-gray-800/50 border-transparent hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
                  <div className="flex items-center gap-4 text-gray-700 dark:text-gray-200">
                    <p className="text-sm font-bold truncate">{f.name}</p>
                  </div>
                  {selectedGroupMembers.includes(f.id) ? <Check size={20} /> : <div className="w-5 h-5 rounded-full border-2 border-gray-200 dark:border-gray-700" />}
                </div>
              ))}
            </div>
            <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
              <button onClick={() => setIsCreateGroupOpen(false)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={createGroup} className="btn-primary flex-1">Create Group</button>
            </div>
          </div>
        </div>
      )}

      {isRenameOpen && (
        <div className="modal-overlay z-[100]" onClick={() => setIsRenameOpen(false)}>
          <div className="modal-content animate-fade-in max-w-sm bg-white dark:bg-gray-900 p-8 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-center text-gray-900 dark:text-white mb-6">Rename Group</h3>
            <input type="text" value={newGroupName} onChange={e => setNewGroupName(e.target.value)} className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl py-3 pl-12 pr-10 text-sm outline-none focus:border-emerald-500 transition-all font-medium shadow-sm" />
            <div className="flex gap-3">
              <button onClick={() => setIsRenameOpen(false)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={renameGroup} className="btn-primary flex-1">Rename</button>
            </div>
          </div>
        </div>
      )}

      {isAddMemberOpen && (
        <div className="modal-overlay z-[100]" onClick={() => setIsAddMemberOpen(false)}>
          <div className="modal-content animate-fade-in max-w-sm h-[450px] flex flex-col bg-white dark:bg-gray-900 p-8 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Add Member</h3>
            <div className="flex-1 overflow-y-auto no-scrollbar space-y-2">
              {friends.filter(f => !activeChatData.participants.includes(f.id)).map(f => (
                <button key={f.id} onClick={() => { addMember(f.id); setIsAddMemberOpen(false); }} className="w-full flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-800 hover:bg-emerald-600 hover:text-white transition-all text-left shadow-sm">
                  <p className="text-sm font-bold truncate">{f.name}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingMessageId && (
        <div className="modal-overlay z-[100]" onClick={() => setDeletingMessageId(null)}>
          <div className="modal-content animate-fade-in max-w-sm bg-white dark:bg-gray-900 p-8 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center text-red-500 mx-auto mb-6">
              <Trash2 size={32} />
            </div>
            <h3 className="text-xl font-bold text-center text-gray-900 dark:text-white mb-2">Delete Message?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center mb-8 font-medium">This will replace the message with a "deleted" notice.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeletingMessageId(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={() => deleteMessage(deletingMessageId)} className="bg-red-600 text-white font-bold py-3 rounded-xl flex-1 shadow-md">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Media Modal */}
      {fullscreenMedia && (
        <div className="fixed inset-0 z-[200] bg-black/95 flex flex-col items-center justify-center animate-fade-in" onClick={() => setFullscreenMedia(null)}>
          <button className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all z-[210]">
            <X size={32} />
          </button>
          <div className="w-full h-full flex items-center justify-center p-4" onClick={e => e.stopPropagation()}>
            {fullscreenMedia.type === 'image' ? (
              <img src={fullscreenMedia.url} className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" alt="Preview" />
            ) : (
              <video src={fullscreenMedia.url} controls autoPlay className="max-w-full max-h-full rounded-lg shadow-2xl" />
            )}
          </div>
          <div className="absolute bottom-10 flex gap-4">
            <a href={fullscreenMedia.url} download className="px-6 py-3 bg-emerald-600 text-white rounded-xl font-bold flex items-center gap-2 hover:bg-emerald-700 transition-all shadow-xl">
              Download Original
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
