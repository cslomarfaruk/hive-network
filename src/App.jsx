import React, { useState, useEffect, useMemo } from "react";
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Zap, Home, Gamepad2, Users, MessageSquare,
  Bell, User, Search, Sun, Moon, Monitor,
  LogOut, Settings, HelpCircle, Clock, Bookmark
} from "lucide-react";
import Navbar from "./Components/Navbar";
import Sidebar from "./Components/Sidebar";
import Contacts from "./Components/Contacts";
import HomeComp from "./Components/Home";
import Friends from "./Components/Friends";
import Games from "./Components/Games/GamesHub"; // Fixed import path
import UserProfile from "./Components/UserProfile";
import Chat from "./Components/Chat";
import Notifications from "./Components/Notifications";
import PostView from "./Components/Post/PostView";
import SearchPage from "./Components/SearchPage";
import Login from "./Components/Login";
import Signup from "./Components/SignUp"; // Fixed casing
import SettingsComp from "./Components/Settings"; // Added missing import
import Help from "./Components/Help"; // Added missing import
import Memories from "./Components/Memories"; // Added missing import
import Saved from "./Components/Saved"; // Added missing import
import Developer from "./Components/Developer"; // Added missing import
import { auth, db } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";
import { collection, onSnapshot, query, where, doc, updateDoc, orderBy, limit } from "firebase/firestore";
import "./index.css";

import CallInterface from "./Components/Chat/CallInterface";

const AuthenticatedApp = ({ user, users, setIsLoggedIn }) => {
  const location = useLocation();
  const path = location.pathname;

  const email = user?.email;
  const isGuest = email === "guest@hive.com";
  const currentUserData = useMemo(() => {
    if (!email || users.length === 0) return null;
    return users.find((u) => u.email === email) || null;
  }, [users, email]);

  // Presence Logic
  useEffect(() => {
    if (!currentUserData?.id) return;
    const userRef = doc(db, "userProfileData", currentUserData.id);
    const updatePresence = () => updateDoc(userRef, { lastSeen: new Date(), isOnline: true });
    updatePresence();
    const interval = setInterval(updatePresence, 30000);
    return () => {
      clearInterval(interval);
      if (currentUserData?.id) updateDoc(userRef, { isOnline: false });
    };
  }, [currentUserData?.id]);

  // Global Notification & Unread Counters
  const [unreadTotal, setUnreadTotal] = useState(0);
  const [notificationCount, setNotificationCount] = useState(0);

  useEffect(() => {
    if (!currentUserData?.id) return;
    const unsubNotif = onSnapshot(
      query(collection(db, `userProfileData/${currentUserData.id}/notifications`), where("read", "==", false)),
      (snap) => setNotificationCount(snap.size)
    );
    return () => unsubNotif();
  }, [currentUserData?.id]);

  useEffect(() => {
    if (!currentUserData?.id) return;
    const unsubChat = onSnapshot(
      query(collection(db, "chatList"), where("participants", "array-contains", currentUserData.id)),
      (snap) => {
        let total = 0;
        snap.docs.forEach(doc => {
          const data = doc.data();
          const unread = data.unreadCount?.[currentUserData.id] || 0;
          total += unread;
        });
        setUnreadTotal(total);
      }
    );
    return () => unsubChat();
  }, [currentUserData?.id]);

  // Enhanced Layout Logic
  const hideSidebars = ["/notifications", "/chat", "/settings", "/help"].some(p => path.startsWith(p));
  const isProfile = path.startsWith("/profile");
  const forceFullWidth = hideSidebars || isProfile;

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-slate-50 dark:bg-[#0a0a0c] transition-colors duration-500">
      <Navbar
        users={users}
        email={email}
        setIsLoggedIn={setIsLoggedIn}
        unreadTotal={unreadTotal}
        notificationCount={notificationCount}
      />

      <main className="flex-1 flex overflow-hidden relative min-h-0">
        <div className={`flex w-full h-full min-h-0 ${forceFullWidth ? "max-w-full" : "max-w-full"}`}>

          {/* Left Sidebar */}
          {!forceFullWidth && (
            <aside className="hidden xl:flex flex-col w-[280px] 2xl:w-[320px] flex-shrink-0 h-full min-h-0 overflow-y-auto no-scrollbar border-r border-gray-100 dark:border-gray-800">
              <Sidebar currentUserData={currentUserData} setIsLoggedIn={setIsLoggedIn} />
            </aside>
          )}

          {/* Middle Content */}
          <section className={`flex-1 min-h-0 h-full overflow-y-auto overflow-x-hidden no-scrollbar relative
            ${path.startsWith("/chat") ? "pb-[64px] md:pb-0" : "pb-28 md:pb-4"}
            ${forceFullWidth
              ? (isProfile || path.startsWith("/chat")) ? "px-0 pt-0" : "px-4 sm:px-6 md:px-8 lg:px-12"
              : "px-2 md:px-4 lg:px-6"
            }
          `}>
            <Routes>
              <Route path="/" element={<HomeComp currentUserData={currentUserData} users={users} />} />
              <Route path="/explore" element={<HomeComp currentUserData={currentUserData} users={users} />} />
              <Route path="/friends" element={<Friends users={users} userId={currentUserData?.id} />} />
              <Route path="/friends/requests" element={<Friends users={users} userId={currentUserData?.id} initialTab="requests" />} />
              <Route path="/games" element={<Games users={users} currentUserData={currentUserData} />} />
              <Route path="/games/:gameId" element={<Games users={users} currentUserData={currentUserData} />} />
              <Route path="/profile" element={<UserProfile users={users} currentUserData={currentUserData} profileUserData={currentUserData} setIsLoggedIn={setIsLoggedIn} />} />
              <Route path="/profile/:id" element={<ProfileWrapper users={users} currentUserData={currentUserData} />} />
              <Route path="/chat" element={<Chat currentUserData={currentUserData} users={users} />} />
              <Route path="/chat/:chatId" element={<Chat currentUserData={currentUserData} users={users} />} />
              <Route path="/notifications" element={<Notifications currentUserData={currentUserData} />} />
              <Route path="/search" element={<SearchPage users={users} currentUserData={currentUserData} />} />
              <Route path="/settings" element={<SettingsComp currentUserData={currentUserData} />} />
              <Route path="/help" element={<Help />} />
              <Route path="/memories" element={<Memories userId={currentUserData?.id} />} />
              <Route path="/saved" element={<Saved userId={currentUserData?.id} />} />
              <Route path="/developer" element={<Developer />} />
              <Route path="/post/:postId" element={<PostView currentUserData={currentUserData} users={users} />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </section>

          {/* Right Sidebar */}
          {!forceFullWidth && (
            <aside className="hidden lg:flex flex-col w-[260px] xl:w-[280px] 2xl:w-[320px] flex-shrink-0 h-full min-h-0 overflow-y-auto no-scrollbar border-l border-gray-100 dark:border-gray-800">
              <Contacts users={users} userId={currentUserData?.id} />
            </aside>
          )}
        </div>
      </main>
      <CallInterface currentUserId={currentUserData?.id} users={users} />
    </div>
  );
};

const ProfileWrapper = ({ users, currentUserData }) => {
  const location = useLocation();
  const id = location.pathname.split("/").pop();
  const profileUserData = users.find(u => u.id === id);
  return <UserProfile users={users} currentUserData={currentUserData} profileUserData={profileUserData} />;
};

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);

  useEffect(() => {
    let authResolved = false;
    let dataResolved = false;
    let postsResolved = false;
    let isAuthed = false;
    let unsubPosts = () => {};

    const checkReady = () => {
      if (authResolved && dataResolved && (!isAuthed || postsResolved)) {
        setLoading(false);
      }
    };

    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsLoggedIn(!!u);
      isAuthed = !!u;
      authResolved = true;
      
      if (u) {
        const qPosts = query(collection(db, "postContainer"), orderBy("timestamp", "desc"), limit(10));
        unsubPosts = onSnapshot(qPosts, () => {
          postsResolved = true;
          checkReady();
        });
      } else {
        checkReady();
      }
    });

    const unsubData = onSnapshot(collection(db, "userProfileData"), (snapshot) => {
      setUsers(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      dataResolved = true;
      checkReady();
    });

    const steps = ["Counting honeycombs...", "Waking up the queen...", "Sharpening stingers...", "Cleaning the wings...", "Ready to buzz!"];
    const interval = setInterval(() => {
      setLoadingStep(prev => (prev + 1) % steps.length);
    }, 600);

    return () => {
      unsubAuth();
      unsubData();
      unsubPosts();
      clearInterval(interval);
    };
  }, []);

  const steps = ["Counting honeycombs...", "Waking up the queen...", "Sharpening stingers...", "Cleaning the wings...", "Ready to buzz!"];

  if (loading) return (
    <div className="h-screen w-screen flex flex-col items-center justify-center bg-white dark:bg-zinc-950 transition-colors duration-700">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center"
      >
        {/* Atomic Orbit Loader */}
        <div className="relative w-24 h-24 flex items-center justify-center mb-8">
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 3, repeat: Infinity, ease: "linear" }} className="absolute inset-0 border-t-2 border-b-2 border-emerald-500/50 rounded-full" />
          <motion.div animate={{ rotate: -360 }} transition={{ duration: 4, repeat: Infinity, ease: "linear" }} className="absolute inset-2 border-r-2 border-l-2 border-emerald-400/50 rounded-full" />
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 5, repeat: Infinity, ease: "linear" }} className="absolute inset-4 border-t-2 border-b-2 border-emerald-300/50 rounded-full" />
          <div className="w-4 h-4 bg-emerald-500 rounded-full shadow-[0_0_15px_rgba(16,185,129,0.8)] animate-pulse" />
        </div>
      </motion.div>

      {/* Minimal Footer Loader */}
      <div className="absolute bottom-12 flex gap-2">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            animate={{
              scale: [1, 1.5, 1],
              backgroundColor: ["#10b981", "#34d399", "#10b981"]
            }}
            transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
            className="w-1.5 h-1.5 rounded-full bg-emerald-500/20"
          />
        ))}
      </div>
    </div>
  );

  return (
    <Router>
      <Routes>
        <Route path="/login" element={!isLoggedIn ? <Login setIsLoggedIn={setIsLoggedIn} /> : <Navigate to="/" />} />
        <Route path="/signup" element={!isLoggedIn ? <Signup setIsLoggedIn={setIsLoggedIn} /> : <Navigate to="/" />} />
        <Route path="/*" element={isLoggedIn ? <AuthenticatedApp user={user} users={users} setIsLoggedIn={setIsLoggedIn} /> : <Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}
