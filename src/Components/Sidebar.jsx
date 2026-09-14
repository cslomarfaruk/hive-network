import React, { useState } from 'react';
import {
  Home,
  Users,
  Gamepad2,
  MessageSquare,
  Bookmark,
  Clock,
  Settings,
  HelpCircle,
  TrendingUp,
  Layout,
  ChevronRight,
  LogOut,
  X,
  Code
} from 'lucide-react';
import SafeImage from './SafeImage';
import { getImgUrl, logout } from './FirebaseOperations';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import UserProfileIcon from "../images/up.svg";
import { db } from '../firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { useEffect } from 'react';

const Sidebar = ({ currentUserData, setIsLoggedIn }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [challengeCount, setChallengeCount] = useState(0);

  useEffect(() => {
    if (!currentUserData?.id) return;
    const q = query(
      collection(db, "games"),
      where("players", "array-contains", currentUserData.id),
      where("status", "==", "invited")
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const count = snapshot.docs.filter(d => d.data().players[1] === currentUserData.id).length;
      setChallengeCount(count);
    });
    return () => unsub();
  }, [currentUserData?.id]);

  const handleLogout = () => {
    console.log("Sidebar: Initiating logout...");
    logout(setIsLoggedIn, navigate);
  };

  const menuItems = [
    { id: 'Home', icon: Home, label: 'Activity Feed', path: '/' },
    { id: 'Friends', icon: Users, label: 'Connection List', path: '/friends' },
    { id: 'Chat', icon: MessageSquare, label: 'Direct Messages', path: '/chat' },
    { id: 'Games', icon: Gamepad2, label: 'Entertainment', path: '/games' },
  ];

  const secondaryItems = [
    { id: 'Saved', icon: Bookmark, label: 'Saved Items', path: '/saved' },
    { id: 'Memories', icon: Clock, label: 'Your Memories', path: '/memories' },
    { id: 'Explore', icon: TrendingUp, label: 'Trending Feed', path: '/explore' },
    { id: 'Developer', icon: Code, label: 'Developer Info', path: '/developer' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <div className="w-full h-full py-6 px-4 space-y-8 overflow-y-auto">
      {/* Profile Card */}
      <Link to={`/profile/${currentUserData?.id}`} className="group block">
        <div className="relative p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="flex items-center gap-3">
            <div className="relative flex-shrink-0">
              <SafeImage
                src={getImgUrl(currentUserData?.photo)}
                alt={currentUserData?.name}
                className="w-12 h-12 rounded-full object-cover"
                fallback={UserProfileIcon}
              />
              <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-green-500 border-2 border-white dark:border-[#111114] rounded-full"></div>
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-bold text-gray-950 dark:text-white truncate">
                {currentUserData?.name || "User"}
              </h2>
              <p className="text-[10px] font-bold text-gray-400   tracking-wider truncate">
                {currentUserData?.nickname ? `@${currentUserData.nickname}` : "Member"}
              </p>
            </div>
            <ChevronRight size={14} className="text-gray-300 group-hover:text-emerald-500 transition-all" />
          </div>
        </div>
      </Link>

      <div className="space-y-4">
        <h3 className="px-3 text-[10px] font-bold   tracking-widest text-gray-400">Navigation</h3>
        <nav className="space-y-1">
          {menuItems.map((item) => (
            <Link
              key={item.id}
              to={item.path}
              className={`nav-link relative ${isActive(item.path) ? 'active' : ''}`}
            >
              <item.icon size={20} className={isActive(item.path) ? 'text-emerald-600' : 'text-gray-400'} />
              <span className="text-sm">{item.label}</span>
              {item.id === 'Games' && challengeCount > 0 && (
                <span className="absolute right-4 w-5 h-5 bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center rounded-full animate-bounce shadow-lg shadow-emerald-600/30">
                  {challengeCount}
                </span>
              )}
            </Link>
          ))}
        </nav>
      </div>

      <div className="space-y-4">
        <h3 className="px-3 text-[10px] font-bold   tracking-widest text-gray-400">Library</h3>
        <nav className="space-y-1">
          {secondaryItems.map((item) => (
            <Link
              key={item.id}
              to={item.path}
              className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
            >
              <item.icon size={20} className={isActive(item.path) ? 'text-emerald-600' : 'text-gray-400'} />
              <span className="text-sm">{item.label}</span>
            </Link>
          ))}
        </nav>
      </div>

      {/* Utility Footer */}
      <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-1">
        <Link to="/settings" className="nav-link text-gray-400">
          <Settings size={20} />
          <span className="text-sm">Personalize</span>
        </Link>
        <Link to="/help" className="nav-link text-gray-400">
          <HelpCircle size={20} />
          <span className="text-sm">Help & Support</span>
        </Link>
        <button
          onClick={() => setShowLogoutConfirm(true)}
          className="w-full nav-link text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 cursor-pointer"
        >
          <LogOut size={20} className="text-red-500" />
          <span className="text-sm font-semibold">Log out</span>
        </button>
      </div>

      {showLogoutConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 w-full max-w-sm shadow-xl border border-gray-100 dark:border-gray-800 animate-scale-in">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-500/20 text-red-600 flex items-center justify-center mx-auto mb-4">
              <LogOut size={24} />
            </div>
            <h3 className="text-xl font-bold text-center text-gray-900 dark:text-white mb-2">Log out of Connect?</h3>
            <p className="text-center text-gray-500 text-sm mb-6">You can always log back in at any time.</p>
            <div className="flex flex-col gap-2">
              <button onClick={handleLogout} className="w-full py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold transition-colors">
                Yes, log out
              </button>
              <button onClick={() => setShowLogoutConfirm(false)} className="w-full py-3 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-900 dark:text-white font-bold transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sidebar;
