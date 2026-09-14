import React, { useState, useEffect, useMemo } from "react";
import { db } from "../firebase";
import {
  collection, onSnapshot, query, orderBy, limit,
  doc, updateDoc, writeBatch, where, startAfter, getDocs, deleteDoc
} from "firebase/firestore";
import {
  Bell, Heart, MessageSquare, UserPlus, UserCheck,
  Clock, MoreHorizontal, ArrowLeft, Circle, Share2, Trash2, X as CloseIcon,
  ChevronDown, Loader2, CheckCircle, Eye, ShieldCheck
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import SafeImage from "./SafeImage";
import UserProfileIcon from "../images/up.svg";

export default function Notifications({ currentUserData }) {
  const userId = currentUserData?.id;
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastDoc, setLastDoc] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const navigate = useNavigate();

  const PAGE_SIZE = 10;

  useEffect(() => {
    if (!userId) return;

    const q = query(
      collection(db, `userProfileData/${userId}/notifications`),
      orderBy("timestamp", "desc"),
      limit(PAGE_SIZE)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setNotifications(data);
      setLastDoc(snapshot.docs[snapshot.docs.length - 1]);
      setHasMore(snapshot.docs.length === PAGE_SIZE);
      setLoading(false);
    }, (err) => {
      console.error("Signal Broadcast Interrupt:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [userId]);

  const loadMore = async () => {
    if (!lastDoc || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const q = query(
        collection(db, `userProfileData/${userId}/notifications`),
        orderBy("timestamp", "desc"),
        startAfter(lastDoc),
        limit(PAGE_SIZE)
      );
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      setNotifications(prev => [...prev, ...data]);
      setLastDoc(snapshot.docs[snapshot.docs.length - 1]);
      setHasMore(snapshot.docs.length === PAGE_SIZE);
    } catch (err) {
      console.error("Pagination Fault:", err);
    } finally {
      setLoadingMore(false);
    }
  };

  const clearNew = async () => {
    const unread = notifications.filter(n => !n.read);
    if (unread.length === 0) return;

    const batch = writeBatch(db);
    unread.forEach(n => {
      const ref = doc(db, `userProfileData/${userId}/notifications`, n.id);
      batch.update(ref, { read: true });
    });
    await batch.commit();
  };

  const deleteNotification = async (notifId, e) => {
    e.stopPropagation();
    if (!userId) return;
    try {
      await deleteDoc(doc(db, `userProfileData/${userId}/notifications`, notifId));
    } catch (err) {
      console.error("Failed to delete notification", err);
    }
  };

  const clearAllNotifications = async () => {
    if (!userId) return;
    if (!window.confirm("Permanently wipe all activity logs?")) return;
    try {
      const batch = writeBatch(db);
      notifications.forEach(n => {
        const ref = doc(db, `userProfileData/${userId}/notifications`, n.id);
        batch.delete(ref);
      });
      await batch.commit();
    } catch (err) {
      console.error("Failed to clear notifications", err);
    }
  };

  const groupedNotifications = useMemo(() => {
    const groups = [];
    notifications.forEach((notif) => {
      const groupableTypes = ['like', 'comment', 'share', 'comment_like', 'comment_reply', 'friend_request'];
      if (groupableTypes.includes(notif.type)) {
        const key = notif.commentId ? `${notif.type}_${notif.commentId}` : `${notif.type}_${notif.postId || 'no_post'}`;
        const existingGroup = groups.find(g => 
          g.type === notif.type && 
          (g.postId === notif.postId || g.commentId === notif.commentId) && 
          Math.abs((notif.timestamp?.seconds || 0) - (g.timestamp?.seconds || 0)) < 86400
        );

        if (existingGroup && existingGroup.count < 30) {
          existingGroup.count += 1;
          existingGroup.actors.push({ name: notif.fromUserName, photo: notif.fromUserPhoto, id: notif.fromUserId });
          if (notif.timestamp > existingGroup.timestamp) existingGroup.timestamp = notif.timestamp;
          if (!notif.read) existingGroup.hasUnread = true;
          existingGroup.ids.push(notif.id);
        } else {
          groups.push({
            key: notif.id,
            type: notif.type,
            postId: notif.postId,
            commentId: notif.commentId,
            fromUserName: notif.fromUserName,
            fromUserPhoto: notif.fromUserPhoto,
            fromUserId: notif.fromUserId,
            timestamp: notif.timestamp,
            count: 1,
            actors: [{ name: notif.fromUserName, photo: notif.fromUserPhoto, id: notif.fromUserId }],
            read: notif.read,
            hasUnread: !notif.read,
            ids: [notif.id]
          });
        }
      } else {
        groups.push({
          key: notif.id,
          ...notif,
          count: 1,
          actors: [{ name: notif.fromUserName, photo: notif.fromUserPhoto, id: notif.fromUserId }],
          hasUnread: !notif.read,
          ids: [notif.id]
        });
      }
    });
    return groups;
  }, [notifications]);

  const getTimeLabel = (ts) => {
    if (!ts) return "Calibrating...";
    const date = ts.toDate ? ts.toDate() : new Date(ts);
    const diff = Math.floor((new Date() - date) / 1000);
    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
    return `${Math.floor(diff / 86400)}d`;
  };

  const getIcon = (type) => {
    switch (type) {
      case 'like':
      case 'comment_like': 
        return <Heart size={14} fill="currentColor" className="text-red-500" />;
      case 'comment':
      case 'comment_reply':
        return <MessageSquare size={14} className="text-indigo-500" />;
      case 'share': return <Share2 size={14} className="text-emerald-500" />;
      case 'friend_request': return <UserPlus size={14} className="text-amber-500" />;
      case 'friend_accept': return <UserCheck size={14} className="text-indigo-500" />;
      default: return <Bell size={14} className="text-slate-400" />;
    }
  };

  const handleInteraction = async (group) => {
    const batch = writeBatch(db);
    group.ids.forEach(id => {
      batch.update(doc(db, `userProfileData/${userId}/notifications`, id), { read: true });
    });
    await batch.commit();

    if (group.type === 'friend_request') navigate('/friends/requests');
    else if (group.type === 'friend_accept') navigate(`/profile/${group.fromUserId}`);
    else if (group.type === 'game_invite') navigate(`/games/${group.postId}`);
    else if (group.postId) {
      const url = `/post/${group.postId}${group.commentId ? `?commentId=${group.commentId}` : ''}`;
      navigate(url);
    }
    else if (group.fromUserId) navigate(`/profile/${group.fromUserId}`);
  };

  return (
    <div className="max-w-4xl mx-auto py-6 md:py-10 px-4 min-h-screen font-sans">
      <div className="flex flex-col gap-6 mb-10 px-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate(-1)} className="p-2.5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl hover:bg-gray-50 transition-all text-gray-500">
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white tracking-tight leading-none">Notifications</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={clearAllNotifications} 
              className="p-2 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all"
              title="Clear All"
            >
              <Trash2 size={18} />
            </button>
            <button 
              onClick={clearNew} 
              className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-all"
              title="Mark All Read"
            >
              <CheckCircle size={18} />
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {loading ? (
          Array(6).fill(0).map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-6 flex items-center gap-6 animate-pulse">
              <div className="w-14 h-14 bg-slate-200 dark:bg-white/5 rounded-full" />
              <div className="flex-1 space-y-3">
                <div className="h-4 bg-slate-200 dark:bg-white/5 rounded w-1/2" />
                <div className="h-3 bg-slate-200 dark:bg-white/5 rounded w-1/4" />
              </div>
            </div>
          ))
        ) : groupedNotifications.length > 0 ? (
          <>
            {groupedNotifications.map((group) => (
              <div
                key={group.key}
                onClick={() => handleInteraction(group)}
                className={`bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-6 flex items-center gap-6 group cursor-pointer transition-all ${group.hasUnread ? "bg-indigo-50/30 dark:bg-indigo-500/5 border-indigo-500/20" : ""
                  }`}
              >
                <div className="relative flex-shrink-0">
                  <div className="flex -space-x-4">
                    {group.actors.slice(0, 2).map((actor, idx) => (
                      <SafeImage
                        key={idx}
                        src={actor.photo}
                        className={`w-14 h-14 rounded-full object-cover border-4 ${group.hasUnread ? 'border-white dark:border-[#111114]' : 'border-white dark:border-[#0a0a0c]'} ${idx === 1 ? 'scale-90 z-0 opacity-40' : 'z-10'}`}
                        fallback={UserProfileIcon}
                      />
                    ))}
                  </div>
                  <div className={`absolute -bottom-1 -right-1 w-7 h-7 rounded-lg flex items-center justify-center z-20 border-2 border-white dark:border-[#111114] ${group.hasUnread ? 'bg-indigo-600 text-white' : 'bg-slate-200 dark:bg-white/10 text-slate-400'}`}>
                    {getIcon(group.type)}
                  </div>
                </div>

                <div className="flex-1 min-w-0 pr-12">
                  <p className={`text-sm md:text-base leading-snug ${group.hasUnread ? 'text-gray-900 dark:text-white font-bold' : 'text-gray-500 dark:text-gray-400 font-medium'}`}>
                    <span className="text-gray-950 dark:text-white pr-1">
                      {group.actors[0].name}
                    </span>
                    {group.count > 1 && <> and <span className="font-bold">+{group.count - 1} others</span></>}
                    {" "}
                    <span className="opacity-70">
                      {(group.type === 'like' || group.type === 'comment_like') && "liked your post."}
                      {(group.type === 'comment' || group.type === 'comment_reply') && "commented on your post."}
                      {group.type === 'share' && "shared your post."}
                      {group.type === 'friend_request' && "sent you a friend request."}
                      {group.type === 'friend_accept' && "accepted your friend request."}
                      {group.type === 'game_invite' && "invited you to a simulation."}
                    </span>
                  </p>
                  <div className="flex items-center gap-3 mt-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-gray-400">
                      <Clock size={12} /> {getTimeLabel(group.timestamp)}
                    </div>
                    {group.hasUnread && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                  </div>
                </div>

                <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-all">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      group.ids.forEach(id => deleteNotification(id, e));
                    }}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-all"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}

            {hasMore && (
              <div className="flex justify-center pt-10 pb-16">
                <button onClick={loadMore} disabled={loadingMore} className="px-8 py-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 text-sm font-bold text-gray-500 hover:bg-gray-50 transition-all">
                  {loadingMore ? <Loader2 size={18} className="animate-spin" /> : <ChevronDown size={18} />} Load More
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="py-32 flex flex-col items-center text-center px-6 bg-white dark:bg-white/5 rounded-3xl border border-dashed border-slate-200 dark:border-white/10 shadow-inner">
            <div className="w-20 h-20 bg-slate-100 dark:bg-white/10 text-slate-300 dark:text-slate-700 rounded-2xl flex items-center justify-center mb-6">
              <Bell size={40} strokeWidth={1.5} />
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No Notifications</h3>
            <p className="text-gray-500 dark:text-gray-400 max-w-xs font-medium leading-relaxed">You're all caught up! No recent activity detected.</p>
          </div>
        )}
      </div>
    </div>
  );
}
