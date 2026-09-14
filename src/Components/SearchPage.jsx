import React, { useState, useEffect, useMemo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { db } from "../firebase";
import { 
  collection, query, getDocs, orderBy, limit, doc, onSnapshot, updateDoc 
} from "firebase/firestore";
import { 
  Search, Users, Zap, Clock, ArrowLeft, Filter, Loader2, 
  UserPlus, UserCheck, UserX, MessageCircle, Eye, ShieldCheck 
} from "lucide-react";
import { createNotification, removeNotification, getImgUrl, getOrCreateChat } from "./FirebaseOperations";
import SafeImage from "./SafeImage";
import UserProfileIcon from "../images/up.svg";

export default function SearchPage({ users = [], currentUserData }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryParam = searchParams.get("q") || "";
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState(queryParam);
  const [results, setResults] = useState({ people: [], posts: [] });
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all"); 
  const [currentUser, setCurrentUser] = useState(null);

  // Real-time listener for current user data (to get friend status)
  useEffect(() => {
    if (!currentUserData?.id) return;
    return onSnapshot(doc(db, "userProfileData", currentUserData.id), (doc) => {
      setCurrentUser({ ...doc.data(), id: doc.id });
    });
  }, [currentUserData?.id]);

  useEffect(() => {
    if (queryParam) {
      setSearchQuery(queryParam);
      handleSearch(queryParam);
    }
  }, [queryParam]);

  const handleSearch = async (val) => {
    if (!val.trim()) return;
    setLoading(true);
    try {
      // 1. Search People (Locally from users prop)
      const people = users.filter(u => 
        u.name?.toLowerCase().includes(val.toLowerCase()) || 
        u.nickname?.toLowerCase().includes(val.toLowerCase())
      );

      // 2. Search Posts (Firestore)
      const postsQuery = query(
        collection(db, "postContainer"),
        orderBy("uploadTime", "desc"),
        limit(40)
      );
      const postSnap = await getDocs(postsQuery);
      const posts = postSnap.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(p => p.postText?.toLowerCase().includes(val.toLowerCase()));

      setResults({ people, posts });
    } catch (err) {
      console.error("Search failure", err);
    } finally {
      setLoading(false);
    }
  };

  const onSearchSubmit = (e) => {
    e.preventDefault();
    setSearchParams({ q: searchQuery });
    handleSearch(searchQuery);
  };

  const handleFriendAction = async (targetId, action) => {
    if (!currentUser) return;
    try {
      if (action === 'add') {
        await updateDoc(doc(db, "userProfileData", targetId), { [`friendRequest.${currentUser.id}`]: true });
        await updateDoc(doc(db, "userProfileData", currentUser.id), { [`requested.${targetId}`]: true });
        await createNotification(targetId, "friend_request", currentUser.id, currentUser.name, currentUser.photo);
      } else if (action === 'accept') {
        await updateDoc(doc(db, "userProfileData", currentUser.id), { [`friends.${targetId}`]: true, [`friendRequest.${targetId}`]: false });
        await updateDoc(doc(db, "userProfileData", targetId), { [`requested.${currentUser.id}`]: false, [`friends.${currentUser.id}`]: true });
        await createNotification(targetId, "friend_accept", currentUser.id, currentUser.name, currentUser.photo);
        
        // Cleanup request notification for the current user
        await removeNotification(currentUser.id, "friend_request", targetId);
      } else if (action === 'message') {
        const chatId = await getOrCreateChat(currentUser.id, targetId);
        if (chatId) navigate(`/chat/${chatId}`);
      }
    } catch (err) { console.error(err); }
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 md:px-8 min-h-screen font-sans">
      {/* Simple Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center gap-6">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all">
            <ArrowLeft size={20} className="text-gray-500" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Search Results</h1>
        </div>

        <form onSubmit={onSearchSubmit} className="relative flex-1 max-w-xl">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search people or posts..."
            className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl py-2.5 pl-11 pr-4 text-sm outline-none focus:border-emerald-500 transition-all dark:text-white"
          />
        </form>
      </div>

      {/* Simple Filters */}
      <div className="flex gap-2 mb-8 overflow-x-auto no-scrollbar pb-2 border-b border-gray-100 dark:border-gray-800">
        <FilterTab active={activeFilter === 'all'} onClick={() => setActiveFilter('all')} label="All Results" />
        <FilterTab active={activeFilter === 'people'} onClick={() => setActiveFilter('people')} label="People" />
        <FilterTab active={activeFilter === 'posts'} onClick={() => setActiveFilter('posts')} label="Posts" />
      </div>

      {/* Results List */}
      <div className="space-y-10">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-4">
            <Loader2 size={32} className="animate-spin text-emerald-500" />
            <p className="text-sm font-medium text-gray-400">Searching Hive...</p>
          </div>
        ) : (
          <>
            {/* Wide People Results */}
            {(activeFilter === 'all' || activeFilter === 'people') && results.people.length > 0 && (
              <section>
                <h3 className="text-xs font-semibold text-gray-400 mb-4 flex items-center gap-2">
                  <Users size={14} /> People
                </h3>
                <div className="flex flex-col gap-3">
                  {results.people.map(person => (
                    <WideUserCard 
                      key={person.id} 
                      user={person} 
                      currentUser={currentUser}
                      onAction={handleFriendAction}
                      navigate={navigate}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Wide Post Results */}
            {(activeFilter === 'all' || activeFilter === 'posts') && results.posts.length > 0 && (
              <section>
                <h3 className="text-xs font-semibold text-gray-400 mb-4 flex items-center gap-2">
                  <Zap size={14} /> Posts
                </h3>
                <div className="flex flex-col gap-3">
                  {results.posts.map(post => (
                    <WidePostCard 
                      key={post.id} 
                      post={post} 
                      onClick={() => navigate(`/post/${post.id}`)}
                    />
                  ))}
                </div>
              </section>
            )}

            {results.people.length === 0 && results.posts.length === 0 && !loading && searchQuery && (
              <div className="py-20 text-center">
                <p className="text-sm font-medium text-gray-400">No results found for "{searchQuery}"</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function FilterTab({ active, onClick, label }) {
  return (
    <button 
      onClick={onClick}
      className={`px-6 py-2 rounded-xl text-sm font-medium transition-all ${active 
        ? 'bg-emerald-600 text-white' 
        : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
    >
      {label}
    </button>
  );
}

function WideUserCard({ user, currentUser, onAction, navigate }) {
  const isMe = currentUser?.id === user.id;
  const isFriend = currentUser?.friends?.[user.id] === true;
  const isRequested = currentUser?.friendRequest?.[user.id] === true;
  const sentRequest = currentUser?.requested?.[user.id] === true;

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-4 flex items-center justify-between gap-4 transition-all hover:border-gray-200 dark:hover:border-gray-700">
      <div className="flex items-center gap-4 cursor-pointer min-w-0" onClick={() => navigate(`/profile/${user.id}`)}>
        <SafeImage src={user.photo} className="w-12 h-12 rounded-full object-cover shrink-0" fallback={UserProfileIcon} />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 font-bold text-gray-900 dark:text-white">
            <span className="truncate">{user.name}</span>
            {user.isVerified && <ShieldCheck size={14} className="text-emerald-500 shrink-0" />}
          </div>
          <p className="text-xs text-gray-400 truncate">@{user.nickname || "user"}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {!isMe && (
          <>
            {isFriend ? (
              <button onClick={() => onAction(user.id, 'message')} className="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 p-2.5 rounded-xl hover:bg-emerald-600 hover:text-white transition-all">
                <MessageCircle size={18} />
              </button>
            ) : isRequested ? (
              <button onClick={() => onAction(user.id, 'accept')} className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-emerald-700 transition-all">
                Confirm
              </button>
            ) : sentRequest ? (
              <button disabled className="bg-gray-100 dark:bg-gray-800 text-gray-400 px-4 py-2 rounded-xl text-xs font-bold">
                Requested
              </button>
            ) : (
              <button onClick={() => onAction(user.id, 'add')} className="bg-gray-50 dark:bg-gray-800 text-gray-500 p-2.5 rounded-xl hover:bg-emerald-600 hover:text-white transition-all">
                <UserPlus size={18} />
              </button>
            )}
          </>
        )}
        <button onClick={() => navigate(`/profile/${user.id}`)} className="p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all">
          <Eye size={18} />
        </button>
      </div>
    </div>
  );
}

function WidePostCard({ post, onClick }) {
  return (
    <div onClick={onClick} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-4 flex items-start gap-4 cursor-pointer hover:border-gray-200 dark:hover:border-gray-700 transition-all">
      {post.post_image && (
        <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
          <SafeImage src={post.post_image} className="w-full h-full object-cover" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-2 leading-snug mb-2 font-medium">{post.postText || "View post..."}</p>
        <div className="flex items-center gap-2 text-xs font-semibold text-gray-400">
          <span>{post.user_name}</span>
          <span>•</span>
          <Clock size={10} /> 
          <span>{post.uploadTime?.toDate ? post.uploadTime.toDate().toLocaleDateString() : 'Recent'}</span>
        </div>
      </div>
    </div>
  );
}
