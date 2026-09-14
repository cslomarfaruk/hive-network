import {
  collection, query, where, orderBy, limit, startAfter, getDocs, doc, updateDoc, onSnapshot
} from "firebase/firestore";
import { db } from "../firebase";
import {
  UserPlus, UserCheck, UserX, Eye, Users, Bell, Clock, Search,
  ShieldCheck, MessageCircle, Heart, Loader2, ChevronDown
} from "lucide-react";
import { getImgUrl, createNotification, removeNotification, getOrCreateChat, isUserTrulyOnline, unfriend } from "./FirebaseOperations";
import SafeImage from "./SafeImage";
import { useNavigate } from "react-router-dom";
import UserProfileIcon from "../images/up.svg";
import React, { useMemo, useState } from "react";

export default function Friends({ userId, users = [], initialTab = "discover" }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [allUsers, setAllUsers] = useState(users);
  const [currentUser, setCurrentUser] = useState(null);
  const [lastDoc, setLastDoc] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(users.length === 0);
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  React.useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  React.useEffect(() => {
    if (users.length > 0) {
      setAllUsers(users);
      setLoading(false);
    }
  }, [users]);

  // Listen to current user for real-time status updates
  React.useEffect(() => {
    if (!userId) return;
    return onSnapshot(doc(db, "userProfileData", userId), (doc) => {
      setCurrentUser({ ...doc.data(), id: doc.id });
    });
  }, [userId]);

  const fetchUsers = async (isNew = false) => {
    setLoading(true);
    try {
      let q = query(
        collection(db, "userProfileData"),
        orderBy("name"),
        limit(12)
      );

      if (!isNew && lastDoc) {
        q = query(q, startAfter(lastDoc));
      }

      if (searchTerm) {
        q = query(
          collection(db, "userProfileData"),
          where("name", ">=", searchTerm),
          where("name", "<=", searchTerm + "\uf8ff"),
          limit(12)
        );
      }

      const snap = await getDocs(q);
      const docs = snap.docs.map(d => ({ ...d.data(), id: d.id }));

      if (isNew) {
        setAllUsers(docs);
      } else {
        setAllUsers(prev => [...prev, ...docs]);
      }

      setLastDoc(snap.docs[snap.docs.length - 1]);
      setHasMore(snap.docs.length === 12);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchUsers(true);
  }, [searchTerm]);

  const filteredList = useMemo(() => {
    if (!currentUser) return [];

    switch (activeTab) {
      case 'friends':
        return allUsers.filter(u => currentUser.friends?.[u.id] === true);
      case 'requests':
        return allUsers.filter(u => currentUser.friendRequest?.[u.id] === true);
      case 'sent':
        return allUsers.filter(u => currentUser.requested?.[u.id] === true);
      case 'discover':
      default:
        return allUsers.filter(u =>
          u.id !== userId &&
          !currentUser.friends?.[u.id] &&
          !currentUser.friendRequest?.[u.id] &&
          !currentUser.requested?.[u.id]
        );
    }
  }, [allUsers, currentUser, activeTab, userId]);

  const handleAdd = async (targetId, targetName, targetPhoto) => {
    try {
      await updateDoc(doc(db, "userProfileData", targetId), { [`friendRequest.${userId}`]: true });
      await updateDoc(doc(db, "userProfileData", userId), { [`requested.${targetId}`]: true });
      await createNotification(targetId, "friend_request", userId, currentUser.name, currentUser.photo);
    } catch (err) { console.error(err); }
  };

  const handleAccept = async (targetId, targetName, targetPhoto) => {
    try {
      await updateDoc(doc(db, "userProfileData", userId), { [`friends.${targetId}`]: true, [`friendRequest.${targetId}`]: false });
      await updateDoc(doc(db, "userProfileData", targetId), { [`requested.${userId}`]: false, [`friends.${userId}`]: true });
      await createNotification(targetId, "friend_accept", userId, currentUser.name, currentUser.photo);
      
      // Cleanup the request notification for the current user
      await removeNotification(userId, "friend_request", targetId);
    } catch (err) { console.error(err); }
  };

  const handleRevoke = async (targetId) => {
    try {
      await updateDoc(doc(db, "userProfileData", userId), { [`requested.${targetId}`]: false });
      await updateDoc(doc(db, "userProfileData", targetId), { [`friendRequest.${userId}`]: false });
      
      // Remove notification from target user
      await removeNotification(targetId, "friend_request", userId);
    } catch (err) { console.error(err); }
  };

  const tabs = [
    { key: "discover", label: "Discover", icon: Users },
    { key: "friends", label: "My Friends", icon: Heart, count: Object.keys(currentUser?.friends || {}).filter(k => currentUser.friends[k] === true).length },
    { key: "requests", label: "Pending", icon: Bell, count: Object.keys(currentUser?.friendRequest || {}).filter(k => currentUser.friendRequest[k] === true).length },
    { key: "sent", label: "Outgoing", icon: Clock, count: Object.keys(currentUser?.requested || {}).filter(k => currentUser.requested[k] === true).length },
  ];

  return (
    <div className="max-w-6xl mx-auto py-10 px-4">
      <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-950 dark:text-white tracking-tight">People</h1>
          <p className="text-gray-500 dark:text-gray-400 font-medium text-sm mt-1">Manage your hive connections</p>
        </div>
        <div className="relative max-w-sm w-full group">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-emerald-500 transition-colors" />
          <input
            type="text"
            placeholder="Search by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl py-3 pl-12 pr-10 text-sm outline-none focus:border-emerald-500 transition-all font-medium shadow-sm"
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm("")} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full text-gray-400">
              <UserX size={14} />
            </button>
          )}
        </div>
      </header>

      {/* Tabs */}
      <div className="flex gap-3 mb-10 overflow-x-auto no-scrollbar pb-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2.5 px-6 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap border ${activeTab === tab.key
              ? "bg-emerald-600 text-white border-emerald-600 shadow-md"
              : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-500 hover:border-gray-300 dark:hover:border-gray-700 shadow-sm"
              }`}
          >
            <tab.icon size={16} />
            {tab.label}
            {tab.count > 0 && (
              <span className={`ml-1 px-1.5 py-0.5 rounded-md text-[10px] ${activeTab === tab.key ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-500'}`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredList.map(u => (
          <UserCard
            key={u.id}
            user={u}
            activeTab={activeTab}
            onAction={async () => {
              if (activeTab === 'discover') await handleAdd(u.id, u.name, u.photo);
              else if (activeTab === 'requests') await handleAccept(u.id, u.name, u.photo);
              else if (activeTab === 'sent') await handleRevoke(u.id);
              else if (activeTab === 'friends') {
                const chatId = await getOrCreateChat(userId, u.id);
                if (chatId) navigate(`/chat/${chatId}`);
              }
            }}
            onUnfriend={async () => {
              if (window.confirm(`Unfriend ${u.name}?`)) {
                await unfriend(userId, u.id);
              }
            }}
            actionIcon={activeTab === 'discover' ? UserPlus : activeTab === 'requests' ? UserCheck : activeTab === 'sent' ? UserX : MessageCircle}
            actionLabel={activeTab === 'discover' ? "Add Friend" : activeTab === 'requests' ? "Confirm" : activeTab === 'sent' ? "Cancel" : "Message"}
            variant={activeTab === 'requests' || activeTab === 'friends' ? "emerald" : activeTab === 'sent' ? "red" : "slate"}
            navigate={navigate}
          />
        ))}

        {filteredList.length === 0 && !loading && (
          <EmptyState icon={tabs.find(t => t.key === activeTab).icon} label={`No ${activeTab} to show.`} />
        )}
      </div>

      {hasMore && (
        <div className="mt-12 flex justify-center">
          <button
            onClick={() => fetchUsers()}
            disabled={loading}
            className="group flex items-center gap-3 px-8 py-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl text-xs font-black   tracking-widest text-gray-500 hover:text-emerald-600 hover:border-emerald-500/30 transition-all shadow-sm"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : (
              <>
                <ChevronDown size={16} className="group-hover:translate-y-1 transition-transform" />
                Load More Connections
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

function UserCard({ user, onAction, onUnfriend, actionIcon: Icon, actionLabel, variant = "slate", navigate, activeTab }) {
  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl hover:shadow-lg transition-all duration-300 overflow-hidden group">
      <div className="p-6 flex flex-col h-full gap-4">
        <div className="flex items-center gap-4 cursor-pointer" onClick={() => navigate(`/profile/${user.id}`)}>
          <div className="relative shrink-0">
            <div className="w-16 h-16 rounded-full bg-gray-50 dark:bg-gray-800 p-0.5 border border-gray-100 dark:border-gray-800 shadow-sm">
              <SafeImage
                src={getImgUrl(user.photo)}
                className="w-full h-full rounded-full object-cover transition-transform duration-500 group-hover:scale-105"
                fallback={UserProfileIcon}
              />
            </div>
            {isUserTrulyOnline(user) && (
              <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 rounded-full border-2 border-white dark:border-gray-900 shadow-sm z-10" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 font-bold text-gray-900 dark:text-white text-lg tracking-tight">
              <span>{user.name}</span>
              {user.isVerified && <ShieldCheck size={16} className="text-emerald-500 shrink-0" />}
            </div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-0.5">
              {user.nickname ? `@${user.nickname}` : "Member"}
            </p>
          </div>
        </div>

        <div className="mt-auto pt-4 border-t border-gray-100 dark:border-gray-800 flex gap-2">
          {activeTab === 'friends' && (
            <button
              onClick={(e) => { e.stopPropagation(); onUnfriend(); }}
              className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-sm"
              title="Unfriend"
            >
              <UserX size={18} />
            </button>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); onAction(); }}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold transition-all active:scale-95 shadow-sm ${variant === 'red' ? 'bg-red-50 text-red-500 hover:bg-red-500 hover:text-white' :
              variant === 'emerald' ? 'bg-emerald-600 text-white shadow-emerald-soft hover:bg-emerald-700' :
                'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-emerald-600 hover:text-white'
              }`}
          >
            <Icon size={18} />
            <span>{actionLabel}</span>
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); navigate(`/profile/${user.id}`); }}
            className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-800 text-gray-400 hover:text-emerald-600 hover:border-emerald-500/30 transition-all active:scale-95 shadow-sm"
            title="View Profile"
          >
            <Eye size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon, label }) {
  return (
    <div className="col-span-full py-20 text-center space-y-4 bg-gray-50/50 dark:bg-gray-900/50 rounded-3xl border border-dashed border-gray-200 dark:border-gray-800">
      <div className="w-16 h-16 bg-white dark:bg-gray-800 text-gray-300 dark:text-gray-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
        <Icon size={32} />
      </div>
      <p className="text-sm font-semibold text-gray-400 max-w-xs mx-auto">{label}</p>
    </div>
  );
}
