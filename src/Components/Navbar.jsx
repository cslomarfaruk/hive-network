import React, { useState, useEffect, useMemo } from "react";
import { db } from "../firebase";
import { collection, onSnapshot, query, orderBy, limit, doc, writeBatch, where, updateDoc } from "firebase/firestore";
import {
  Sun, Moon, Monitor, Home, Gamepad2, Users,
  Zap, ChevronRight, Clock, Bookmark, HelpCircle, Settings, Trash2, X as CloseIcon, UserPlus,
  Search,
  MessageSquare,
  Bell,
  User,
  LogOut,
  Code,
  TrendingUp,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import SafeImage from "./SafeImage";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { logout } from "./FirebaseOperations";

import UserProfileIcon from "../images/up.svg";
// Using direct public paths for logos to avoid Vite bundling issues
const logoHive = "/hicon.png";
const logoFallback = "/title-logo.png";

import { deleteDoc, getDocs } from "firebase/firestore";

export default function Navbar({
  users = [],
  email = "",
  setIsLoggedIn = () => { },
  unreadTotal = 0,
  notificationCount = 0
}) {
  const { theme, changeTheme } = useTheme();
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [challengeCount, setChallengeCount] = useState(0);

  // Search States
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState({ people: [], posts: [] });
  const [showSearchResults, setShowSearchResults] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const currentUserData = useMemo(() => {
    if (!email || !users.length) return null;
    return users.find((u) => u.email === email) || null;
  }, [users, email]);

  useEffect(() => {
    if (!currentUserData?.id) return;

    // Challenges Listener
    const qChallenge = query(
      collection(db, "games"),
      where("players", "array-contains", currentUserData.id),
      where("status", "==", "invited")
    );
    const unsubChallenge = onSnapshot(qChallenge, (snapshot) => {
      const count = snapshot.docs.filter(d => d.data().players[1] === currentUserData.id).length;
      setChallengeCount(count);
    });

    // Notifications Listener
    const qNotif = query(
      collection(db, `userProfileData/${currentUserData.id}/notifications`),
      orderBy("timestamp", "desc"),
      limit(50)
    );
    const unsubNotif = onSnapshot(qNotif, (snapshot) => {
      setNotifications(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubChallenge();
      unsubNotif();
    };
  }, [currentUserData?.id]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults({ people: [], posts: [] });
      setShowSearchResults(false);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      // Search People (Local filter from users prop)
      const people = users.filter(u =>
        u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.nickname?.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 5);

      // Search Posts (Firestore query)
      const postsQuery = query(
        collection(db, "postContainer"),
        orderBy("uploadTime", "desc"),
        limit(20)
      );
      const postSnap = await getDocs(postsQuery);
      const posts = postSnap.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(p => p.postText?.toLowerCase().includes(searchQuery.toLowerCase()))
        .slice(0, 5);

      setSearchResults({ people, posts });
      setShowSearchResults(true);
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery, users]);

  const deleteNotification = async (notifId, e) => {
    e.stopPropagation();
    if (!currentUserData?.id) return;
    try {
      await deleteDoc(doc(db, `userProfileData/${currentUserData.id}/notifications`, notifId));
    } catch (err) {
      console.error("Failed to delete notification", err);
    }
  };

  const clearAllNotifications = async () => {
    if (!currentUserData?.id) return;
    try {
      const batch = writeBatch(db);
      notifications.forEach(n => {
        const ref = doc(db, `userProfileData/${currentUserData.id}/notifications`, n.id);
        batch.delete(ref);
      });
      await batch.commit();
      setShowNotifMenu(false);
    } catch (err) {
      console.error("Failed to clear notifications", err);
    }
  };

  const markAllAsRead = async () => {
    if (!currentUserData?.id) return;
    const batch = writeBatch(db);
    notifications.forEach(notif => {
      if (!notif.read) {
        const ref = doc(db, `userProfileData/${currentUserData.id}/notifications`, notif.id);
        batch.update(ref, { read: true });
      }
    });
    await batch.commit();
  };

  const handleLogout = () => {
    console.log("Navbar: Initiating logout...");
    logout(setIsLoggedIn, navigate);
  };

  const themeOptions = [
    { key: "light", icon: Sun, label: "Light" },
    { key: "dark", icon: Moon, label: "Dark" },
    { key: "system", icon: Monitor, label: "System" },
  ];

  const isActive = (path) => location.pathname === path;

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

        if (existingGroup && existingGroup.count < 30) { // Increased limit for grouping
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

  const localUnreadCount = useMemo(() => {
    return groupedNotifications.filter(g => g.hasUnread).length;
  }, [groupedNotifications]);

  const friendRequestCount = useMemo(() => {
    return notifications.filter(n => n.type === 'friend_request' && !n.read).length;
  }, [notifications]);

  // Shared classes to enforce synchronized style
  const navItemClass = (active) =>
    `w-9 h-9 md:w-11 md:h-11 flex items-center justify-center rounded-xl transition-all focus:outline-none ${active
      ? "bg-white dark:bg-gray-700 text-emerald-600 dark:text-emerald-400 shadow-sm"
      : "text-gray-500 hover:text-gray-900 dark:hover:text-emerald-50 hover:bg-white/50 dark:hover:bg-gray-700/50"
    }`;

  return (
    <>
      {/* Top Navbar */}
      <div className="sticky top-0 z-50 pt-4 pb-4 px-4 md:px-8 glass shadow-sm transition-all duration-300">
        <nav className="max-w-[1800px] mx-auto flex items-center justify-between gap-4">

          {/* Left Side: Logo & Search */}
          <div className="flex items-center gap-4 md:gap-8 flex-1 min-w-0">
            <Link to="/" className="flex items-center gap-2 md:gap-3 shrink-0 group focus:outline-none rounded-xl">
              <div className="w-10 h-10 flex items-center border border-emerald-700 rounded-xl justify-center group-hover:scale-105 transition-transform active:scale-95 overflow-hidden">
                <SafeImage src={logoHive} fallback={logoFallback} alt="Hive" className="w-full h-full object-contain drop-shadow-sm" />
              </div>
              <span className="text-3xl font-bold text-emerald-600 tracking-tight hidden sm:block">Hive</span>
            </Link>

            <Link to="/search" className="md:hidden flex items-center justify-center w-full h-12 rounded-2xl bg-gray-50 dark:bg-gray-800/50 text-emerald-600 hover:text-emerald-700 transition-all active:scale-95 shadow-sm border border-gray-100 dark:border-gray-800">
              <Search size={24} strokeWidth={2.5} />
              <span>Search</span>
            </Link>

            <div className="hidden md:flex items-center max-w-sm w-full relative group">
              <Search size={18} className="absolute left-4 text-gray-400 group-focus-within:text-emerald-500 transition-colors" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchQuery.trim() && setShowSearchResults(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    navigate(`/search?q=${searchQuery}`);
                    setShowSearchResults(false);
                  }
                }}
                placeholder="Search Hive..."
                className="w-full bg-gray-100 dark:bg-gray-800/50 border border-transparent focus:border-emerald-500/30 rounded-xl py-4 pl-11 pr-4 text-sm transition-all outline-none dark:text-white placeholder-gray-400 dark:placeholder-gray-500 font-medium"
              />

              {/* Search Results Dropdown */}
              {showSearchResults && (
                <>
                  <div className="fixed inset-0 z-0" onClick={() => setShowSearchResults(false)} />
                  <div className="absolute top-full right-0 mt-4 w-80 bg-white dark:bg-[#111114] rounded-xl shadow-2xl border border-gray-100 dark:border-white/5 z-50 overflow-hidden animate-in fade-in slide-in-from-top-4 duration-300">
                    <div className="max-h-[450px] overflow-y-auto p-2">
                      {searchResults.people.length > 0 && (
                        <div className="mb-4">
                          <h3 className="text-xs font-semibold text-gray-400 px-3 py-2">People</h3>
                          {searchResults.people.map(person => (
                            <button
                              key={person.id}
                              onClick={() => { navigate(`/profile/${person.id}`); setShowSearchResults(false); setSearchQuery(""); }}
                              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-all text-left group"
                            >
                              <SafeImage src={person.photo} className="w-10 h-10 rounded-full object-cover shadow-sm" fallback={UserProfileIcon} />
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{person.name}</p>
                                <p className="text-[10px] font-semibold text-gray-400 truncate">@{person.nickname || "user"}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.posts.length > 0 && (
                        <div>
                          <h3 className="text-xs font-semibold text-gray-400 px-3 py-2 border-t border-gray-50 dark:border-gray-800 mt-2">Posts</h3>
                          {searchResults.posts.map(post => (
                            <button
                              key={post.id}
                              onClick={() => { navigate(`/post/${post.id}`); setShowSearchResults(false); setSearchQuery(""); }}
                              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-all text-left group"
                            >
                              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 shrink-0">
                                <Zap size={20} />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{post.postText || "View post..."}</p>
                                <p className="text-[10px] font-semibold text-gray-400 truncate">by {post.user_name}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.people.length === 0 && searchResults.posts.length === 0 && (
                        <div className="py-8 text-center">
                          <p className="text-sm font-bold text-gray-400">No results found for "{searchQuery}"</p>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Center: Main Nav (Desktop only) */}
          <div className="hidden md:flex items-center justify-center">
            <div className="flex items-center space-x-2 p-1 bg-gray-50/50 dark:bg-gray-800/40 rounded-2xl border border-gray-100 dark:border-gray-800">
              <Link to="/" aria-label="Home" className={navItemClass(isActive("/"))}>
                <Home size={22} className={isActive("/") ? "fill-emerald-600/10 dark:fill-emerald-400/10" : ""} />
              </Link>
              <Link to="/friends" aria-label="Friends" className={navItemClass(isActive("/friends")) + " relative"}>
                <Users size={22} className={isActive("/friends") ? "fill-emerald-600/10 dark:fill-emerald-400/10" : ""} />
                {friendRequestCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-white dark:border-gray-800 shadow-sm">
                    {friendRequestCount > 9 ? '9+' : friendRequestCount}
                  </span>
                )}
              </Link>
              <Link to="/chat" aria-label="Chat" className={navItemClass(isActive("/chat")) + " relative"}>
                <MessageSquare size={22} className={isActive("/chat") ? "fill-emerald-600/10 dark:fill-emerald-400/10" : ""} />
                {unreadTotal > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-white dark:border-gray-800 shadow-sm">
                    {unreadTotal > 9 ? '9+' : unreadTotal}
                  </span>
                )}
              </Link>
              <Link to="/games" aria-label="Games" className={navItemClass(isActive("/games")) + " relative"}>
                <Gamepad2 size={22} className={isActive("/games") ? "fill-emerald-600/10 dark:fill-emerald-400/10" : ""} />
                {challengeCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-white dark:border-gray-800 shadow-sm animate-bounce">
                    {challengeCount}
                  </span>
                )}
              </Link>
            </div>
          </div>

          {/* Right Side: Actions & User */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center space-x-2 p-1 bg-gray-50/50 dark:bg-gray-800/40 rounded-2xl border border-gray-100 dark:border-gray-800">

              {/* Notifications */}
              <div className="relative">
                <button
                  aria-label="Notifications"
                  aria-expanded={showNotifMenu}
                  onClick={() => { setShowNotifMenu(!showNotifMenu); setShowThemeMenu(false); setShowUserMenu(false); }}
                  className={navItemClass(showNotifMenu) + " relative"}
                >
                  <Bell className={`${showNotifMenu ? "fill-emerald-600/10 dark:fill-emerald-400/10" : ""} w-5 h-5 md:w-[22px] md:h-[22px]`} />
                  {localUnreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-white dark:border-gray-800 shadow-sm">
                      {localUnreadCount > 9 ? '9+' : localUnreadCount}
                    </span>
                  )}
                </button>

                {showNotifMenu && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowNotifMenu(false)} aria-hidden="true" />
                    <div className="fixed md:absolute left-4 right-4 md:left-auto md:right-0 top-[70px] md:top-full mt-3 md:w-[22rem] bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-800 z-20 overflow-hidden flex flex-col animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gray-50 dark:bg-gray-800/50">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Notifications</span>
                          {notifications.filter(n => !n.read).length > 0 && <span className="bg-emerald-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">{notifications.filter(n => !n.read).length}</span>}
                        </div>
                        <div className="flex gap-4">
                          <button onClick={clearAllNotifications} className="text-xs font-semibold text-red-500 hover:text-red-600 transition-colors flex items-center gap-1">
                            <Trash2 size={12} /> Clear all
                          </button>
                          <button onClick={() => { markAllAsRead(); setShowNotifMenu(false); }} className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors">Mark all read</button>
                        </div>
                      </div>
                      <div className="max-h-[350px] overflow-y-auto overflow-x-hidden">
                        {groupedNotifications.length > 0 ? (
                          groupedNotifications.map(n => (
                            <button
                              key={n.key}
                              onClick={() => {
                                setShowNotifMenu(false);
                                if (n.hasUnread) {
                                  const batch = writeBatch(db);
                                  n.ids.forEach(id => {
                                    batch.update(doc(db, `userProfileData/${currentUserData.id}/notifications`, id), { read: true });
                                  });
                                  batch.commit();
                                }
                                if (n.type === 'game_invite') navigate('/games');
                                else if (n.type === 'friend_request') navigate('/friends/requests');
                                else if (n.type === 'friend_accept') navigate(`/profile/${n.fromUserId}`);
                                else if (n.postId) navigate(`/post/${n.postId}${n.commentId ? `?commentId=${n.commentId}` : ''}`);
                                else if (n.fromUserId) navigate(`/profile/${n.fromUserId}`);
                                else navigate('/notifications');
                              }}
                              className={`w-full text-left p-4 flex items-start gap-4 border-b border-gray-50 dark:border-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all relative group ${!n.read ? 'bg-emerald-500/5 dark:bg-emerald-500/10' : ''}`}
                            >
                              <div className="relative shrink-0">
                                <div className="flex -space-x-4">
                                  {n.actors.slice(0, 2).map((actor, idx) => (
                                    <SafeImage
                                      key={idx}
                                      src={actor.photo}
                                      className={`w-10 h-10 rounded-full object-cover border-2 ${n.hasUnread ? 'border-emerald-500/20' : 'border-white dark:border-gray-900'} ${idx === 1 ? 'scale-90 z-0 opacity-40' : 'z-10'}`}
                                      fallback={UserProfileIcon}
                                    />
                                  ))}
                                </div>
                                {n.hasUnread && <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white dark:border-gray-900 shadow-sm z-20" />}
                              </div>
                              <div className="flex-1 min-w-0 pr-4">
                                <p className="text-sm text-gray-800 dark:text-gray-200 line-clamp-2 leading-snug">
                                  <span className="font-bold mr-1 text-gray-900 dark:text-white">
                                    {n.actors[0].name}
                                    {n.count > 1 && <span className="text-gray-500 dark:text-gray-400 font-medium ml-1">and {n.count - 1} others</span>}
                                  </span>
                                  <span className="font-medium text-gray-500 dark:text-gray-400">
                                    {n.type === 'like' ? 'liked your post' :
                                      n.type === 'comment' ? 'commented on your post' :
                                        n.type === 'comment_reply' ? 'replied to your comment' :
                                          n.type === 'share' ? 'shared your post' :
                                            n.type === 'game_invite' ? 'invited you to play' :
                                              n.type === 'friend_request' ? 'sent you a friend request' :
                                                n.type === 'friend_accept' ? 'accepted your friend request' :
                                                  'interacted with you'}
                                  </span>
                                </p>
                                <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 mt-1.5 block uppercase tracking-tighter">
                                  {n.timestamp?.seconds ? new Date(n.timestamp.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Just now"}
                                </span>
                              </div>

                              <button
                                onClick={(e) => deleteNotification(n.id, e)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-gray-50 dark:bg-gray-800 opacity-0 group-hover:opacity-100 transition-all hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                                title="Delete"
                              >
                                <CloseIcon size={14} />
                              </button>
                            </button>
                          ))
                        ) : (
                          <div className="py-12 flex flex-col items-center justify-center text-center">
                            <div className="w-10 h-10 bg-gray-50 dark:bg-gray-800/50 rounded-full flex items-center justify-center mb-3">
                              <Bell size={24} className="text-gray-300 dark:text-gray-600" />
                            </div>
                            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">All caught up</p>
                          </div>
                        )}
                      </div>
                      <Link to="/notifications" onClick={() => setShowNotifMenu(false)} className="p-3 text-center text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors border-t border-gray-100 dark:border-gray-800 block">
                        View all notifications
                      </Link>
                    </div>
                  </>
                )}
              </div>

              {/* Theme Settings */}
              <div className="relative">
                <button
                  aria-label="Theme Settings"
                  aria-expanded={showThemeMenu}
                  onClick={() => { setShowThemeMenu(!showThemeMenu); setShowNotifMenu(false); setShowUserMenu(false); }}
                  className={navItemClass(showThemeMenu)}
                >
                  {theme === "dark" ? <Moon className={`${showThemeMenu ? "fill-emerald-400/10" : ""} w-5 h-5 md:w-[22px] md:h-[22px]`} /> : <Sun className={`${showThemeMenu ? "fill-emerald-600/10" : ""} w-5 h-5 md:w-[22px] md:h-[22px]`} />}
                </button>

                {showThemeMenu && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowThemeMenu(false)} aria-hidden="true" />
                    <div className="absolute right-0 top-full mt-3 w-48 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-800 z-20 p-2 flex flex-col gap-1 animate-in fade-in slide-in-from-top-2 duration-200">
                      {themeOptions.map(opt => (
                        <button
                          key={opt.key}
                          onClick={() => { changeTheme(opt.key); setShowThemeMenu(false); }}
                          className={`flex items-center justify-between px-3 py-3 rounded-xl text-sm font-medium transition-all ${theme === opt.key
                            ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/70 hover:text-gray-900 dark:hover:text-white"
                            }`}
                        >
                          <span className="flex items-center gap-3"><opt.icon size={18} className={theme === opt.key ? "text-emerald-600 dark:text-emerald-400" : "text-gray-400"} /> {opt.label}</span>
                          {theme === opt.key && <div className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="h-8 w-px bg-gray-200 dark:bg-gray-800 mx-1 hidden md:block" />

            {/* User Profile Menu */}
            <div className="relative shrink-0 ml-1">
              <button
                aria-label="User Profile"
                aria-expanded={showUserMenu}
                onClick={() => {
                  setShowUserMenu(!showUserMenu);
                  if (showUserMenu) setShowMoreMenu(false);
                  setShowNotifMenu(false);
                  setShowThemeMenu(false);
                }}
                className={`flex items-center justify-center rounded-full transition-all focus:outline-none ${showUserMenu ? "bg-emerald-50 dark:bg-emerald-500/10" : "hover:bg-gray-50 dark:hover:bg-gray-800"}`}
              >
                <div className={`w-12 h-12 rounded-full overflow-hidden border-2 transition-all ${showUserMenu ? "border-emerald-500" : "border-transparent"}`}>
                  <SafeImage src={currentUserData?.photo} className="w-full h-full object-cover" fallback={UserProfileIcon} />
                </div>
              </button>

              {showUserMenu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowUserMenu(false)} aria-hidden="true" />
                  <div className="absolute right-0 top-full mt-4 w-72 max-h-[85vh] flex flex-col bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-800 z-20 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">

                    {/* Header */}
                    <div className="p-5 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 shrink-0">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-emerald-500/20 shadow-sm shrink-0">
                          <SafeImage src={currentUserData?.photo} className="w-full h-full object-cover" fallback={UserProfileIcon} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-base font-bold text-gray-900 dark:text-white truncate">{currentUserData?.name || "Member"}</p>
                          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 truncate">@{currentUserData?.nickname || "username"}</p>
                        </div>
                      </div>
                    </div>

                    {/* Menu Items */}
                    <div className="p-2.5 space-y-1 overflow-y-auto no-scrollbar">
                      <Link
                        to={`/developer`}
                        onClick={() => { setShowUserMenu(false); setShowMoreMenu(false); }}
                        className="flex items-center justify-between p-3 rounded-2xl bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 hover:from-emerald-500/20 hover:to-cyan-500/20 text-emerald-700 dark:text-emerald-300 transition-all border border-emerald-500/20 group mb-2"
                      >
                        <div className="flex items-center gap-3.5">
                          <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
                            <Code size={18} />
                          </div>
                          <span className="text-sm font-bold">Developer Info</span>
                        </div>
                        <span className="text-[9px] font-black uppercase bg-emerald-500 text-white px-2 py-0.5 rounded-full animate-pulse">New</span>
                      </Link>

                      {[
                        { to: `/profile/${currentUserData?.id}`, icon: User, label: "My Profile" },
                        { to: "/memories", icon: Clock, label: "Memories" },
                        { to: "/saved", icon: Bookmark, label: "Saved Posts" },
                        { to: "/settings", icon: Settings, label: "Settings" },
                        { to: "/help", icon: HelpCircle, label: "Help & Support" },
                      ].map((item) => (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => { setShowUserMenu(false); setShowMoreMenu(false); }}
                          className="flex items-center justify-between p-3 rounded-2xl hover:bg-gray-50 dark:hover:bg-gray-800/70 text-gray-700 dark:text-gray-300 transition-all group"
                        >
                          <div className="flex items-center gap-3.5">
                            <div className="p-1.5 rounded-lg bg-gray-100/50 dark:bg-gray-800 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-50 dark:group-hover:bg-emerald-500/10 transition-colors">
                              <item.icon size={18} />
                            </div>
                            <span className="text-sm font-semibold">{item.label}</span>
                          </div>
                          <ChevronRight size={16} className="text-gray-300 dark:text-gray-600 group-hover:text-gray-500 dark:group-hover:text-gray-400 group-hover:translate-x-0.5 transition-all" />
                        </Link>
                      ))}

                      {/* Expandable Sidebar Options */}
                      <div className="pt-2 mt-2 border-t border-gray-100 dark:border-gray-800">
                        <button
                          onClick={() => setShowMoreMenu(!showMoreMenu)}
                          className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-gray-50 dark:hover:bg-gray-800/70 text-gray-700 dark:text-gray-300 transition-all group"
                        >
                          <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">All Menu Options</span>
                          <div className="p-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500">
                            {showMoreMenu ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </div>
                        </button>

                        {showMoreMenu && (
                          <div className="pl-2 space-y-1 mt-1 animate-in slide-in-from-top-2 duration-200">
                            {[
                              { to: "/", icon: Home, label: "Activity Feed" },
                              { to: "/friends", icon: Users, label: "Connection List", badge: friendRequestCount },
                              { to: "/chat", icon: MessageSquare, label: "Direct Messages", badge: unreadTotal },
                              { to: "/games", icon: Gamepad2, label: "Entertainment", badge: challengeCount },
                              { to: "/explore", icon: TrendingUp, label: "Trending Feed" },
                            ].map((item) => (
                              <Link
                                key={item.to}
                                to={item.to}
                                onClick={() => { setShowUserMenu(false); setShowMoreMenu(false); }}
                                className="flex items-center justify-between p-2.5 rounded-2xl hover:bg-gray-50 dark:hover:bg-gray-800/70 text-gray-600 dark:text-gray-400 transition-all group"
                              >
                                <div className="flex items-center gap-3.5">
                                  <div className="p-1 rounded-md text-emerald-500/70 dark:text-emerald-400/70 group-hover:text-emerald-600 transition-colors">
                                    <item.icon size={16} />
                                  </div>
                                  <span className="text-sm font-medium">{item.label}</span>
                                </div>
                                {item.badge !== undefined && item.badge > 0 && (
                                  <span className="bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                                    {item.badge}
                                  </span>
                                )}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="p-2.5 mt-1 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 shrink-0">
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          setShowLogoutConfirm(true);
                        }}
                        className="w-full flex items-center gap-3.5 p-3 rounded-2xl hover:bg-red-50 dark:hover:bg-red-500/10 text-red-600 dark:text-red-400 transition-all group"
                      >
                        <div className="p-1.5 rounded-lg bg-red-100/50 dark:bg-red-500/10 group-hover:bg-red-100 dark:group-hover:bg-red-500/20 transition-colors">
                          <LogOut size={18} />
                        </div>
                        <span className="text-sm font-semibold">Logout</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </nav>
      </div>

      {/* Mobile Bottom Navigation - Enhanced Premium Design */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-gray-900/95 backdrop-blur-2xl border-t border-gray-100 dark:border-gray-800 px-4 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgb(0,0,0,0.05)] dark:shadow-none">
        <div className="flex items-center justify-around h-20 max-w-lg mx-auto">
          {[
            { to: "/", icon: Home, label: "Feed" },
            { to: "/friends", icon: Users, label: "Friends", badge: friendRequestCount },
            { to: "/games", icon: Gamepad2, label: "Play", badge: challengeCount },
            { to: "/chat", icon: MessageSquare, label: "Messages", badge: unreadTotal },
            { to: "/profile", icon: User, label: "Profile" },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`relative flex flex-col items-center justify-center min-w-[64px] h-full gap-1.5 transition-all focus:outline-none ${isActive(item.to) ? "text-emerald-600 dark:text-emerald-400" : "text-gray-400 dark:text-gray-500 hover:text-gray-600"
                }`}
            >
              <div className={`p-2 rounded-2xl transition-all ${isActive(item.to) ? "bg-emerald-500/10 scale-110 shadow-inner" : ""}`}>
                <item.icon size={22} strokeWidth={isActive(item.to) ? 2.5 : 2} className={isActive(item.to) ? "fill-emerald-600/10" : ""} />
              </div>
              <span className={`text-[9px] font-black uppercase tracking-[0.1em] transition-all ${isActive(item.to) ? "opacity-100 scale-105" : "opacity-60"}`}>{item.label}</span>

              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute top-3 right-2 w-4 h-4 bg-red-500 text-white text-[9px] font-black flex items-center justify-center rounded-full border-2 border-white dark:border-gray-900 shadow-lg animate-pulse">
                  {item.badge > 9 ? '9' : item.badge}
                </span>
              )}

              {isActive(item.to) && (
                <motion.div layoutId="mobileNavTab" className="absolute -top-[1px] left-1/2 -translate-x-1/2 w-8 h-[3px] bg-emerald-500 rounded-b-full shadow-[0_1px_8px_rgba(16,185,129,0.5)]" />
              )}
            </Link>
          ))}
        </div>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/40 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setShowLogoutConfirm(false)}>
          <div className="bg-white dark:bg-gray-900 rounded-[2rem] p-8 max-w-sm w-full shadow-2xl border border-gray-100 dark:border-gray-800 animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            <div className="w-16 h-16 rounded-2xl bg-red-50 dark:bg-red-500/10 text-red-500 flex items-center justify-center mx-auto mb-6 border border-red-100/50 dark:border-red-500/10 shadow-sm">
              <LogOut size={28} />
            </div>
            <h3 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-2 tracking-tight">Log out?</h3>
            <p className="text-center text-gray-500 dark:text-gray-400 font-medium mb-8 text-sm">Are you sure you want to log out of your session?</p>
            <div className="flex flex-col gap-3">
              <button
                onClick={handleLogout}
                className="w-full py-3.5 rounded-xl bg-red-500 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700 text-white font-bold text-sm transition-all focus:outline-none active:scale-95 shadow-lg shadow-red-500/20"
              >
                Log Out
              </button>
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="w-full py-3.5 rounded-xl bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-bold text-sm transition-all focus:outline-none active:scale-95 border border-gray-200 dark:border-gray-700"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
