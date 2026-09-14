import React, { useState, useEffect, useMemo } from "react";
import {
  collection, onSnapshot, query, where, orderBy,
  deleteDoc, doc, updateDoc, arrayUnion, arrayRemove,
  increment, addDoc, serverTimestamp,
  limit, startAfter, getDocs
} from "firebase/firestore";
import { db } from "../firebase";
import {
  X, Repeat2, CheckCircle2, ChevronDown,
  Bell, Loader2
} from "lucide-react";
import { createNotification, removeNotification } from "./FirebaseOperations";
import UpdatePost from "./UpdatePost";
import SafeImage from "./SafeImage";
import { useNavigate } from "react-router-dom";
import PostCard from "./Post/PostCard";
import ShareModal from "./Post/ShareModal";

export default function PostContainer({ currentUserData, type, users = [], profileId }) {
  const postRef = collection(db, "/postContainer");
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lastVisible, setLastVisible] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [newPostsAvailable, setNewPostsAvailable] = useState(false);
  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const [selectedPostInfo, setSelectedPostInfo] = useState({});
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [targetPostId, setTargetPostId] = useState(null);
  const [shareConfirm, setShareConfirm] = useState(null);
  const PAGE_SIZE = 10;

  const navigate = useNavigate();
  const loaderRef = React.useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          loadMore();
        }
      },
      { threshold: 0.1, rootMargin: '200px' }
    );
    if (loaderRef.current) {
      observer.observe(loaderRef.current);
    }
    return () => observer.disconnect();
  }, [hasMore, loadingMore, lastVisible]);

  // Initial Load & New Post Listener
  useEffect(() => {
    let q;
    if (type?.toLowerCase() === "profile" && profileId) {
      q = query(postRef, where("uid", "==", profileId), orderBy("uploadTime", "desc"), limit(PAGE_SIZE));
    } else {
      q = query(postRef, orderBy("uploadTime", "desc"), limit(PAGE_SIZE));
    }

    const unsub = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({ ...doc.data(), post_ID: doc.id }));
      
      // Safety layer: strictly filter by profileId if in Profile mode
      let filteredData = data;
      if (type?.toLowerCase() === "profile" && profileId) {
        filteredData = data.filter(p => p.uid === profileId);
      }

      if (loading) {
        setPosts(filteredData);
        setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
        setHasMore(snapshot.docs.length === PAGE_SIZE);
        setLoading(false);
      } else {
        setPosts(prevPosts => {
          let updatedPosts = [...prevPosts];
          snapshot.docChanges().forEach(change => {
            const docData = { ...change.doc.data(), post_ID: change.doc.id };
            
            // Apply profile filter to individual changes too
            if (type?.toLowerCase() === "profile" && profileId && docData.uid !== profileId) return;

            if (change.type === "added") {
              if (!updatedPosts.some(p => p.post_ID === docData.post_ID)) {
                // Prepend new posts to the top
                updatedPosts = [docData, ...updatedPosts];
              }
            } else if (change.type === "modified") {
              const index = updatedPosts.findIndex(p => p.post_ID === docData.post_ID);
              if (index !== -1) updatedPosts[index] = docData;
            } else if (change.type === "removed") {
              updatedPosts = updatedPosts.filter(p => p.post_ID !== docData.post_ID);
            }
          });
          // Keep it sorted by time. Handle pending/null timestamps by putting them at the top.
          return updatedPosts.sort((a, b) => {
            const getTime = (p) => {
              if (p.uploadTime?.toDate) return p.uploadTime.toDate().getTime();
              if (p.uploadTime) return new Date(p.uploadTime).getTime();
              return Date.now() + 10000; // Treat pending as future (top)
            };
            return getTime(b) - getTime(a);
          });
        });
      }
    });

    return () => unsub();
  }, [type, profileId, loading]);

  const loadMore = async () => {
    if (!lastVisible || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      let q;
      if (type?.toLowerCase() === "profile" && profileId) {
        q = query(postRef, where("uid", "==", profileId), orderBy("uploadTime", "desc"), startAfter(lastVisible), limit(PAGE_SIZE));
      } else {
        q = query(postRef, orderBy("uploadTime", "desc"), startAfter(lastVisible), limit(PAGE_SIZE));
      }
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map((doc) => ({ ...doc.data(), post_ID: doc.id }));

      setPosts(prev => [...prev, ...data]);
      setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
      setHasMore(snapshot.docs.length === PAGE_SIZE);
    } catch (err) { console.error(err); } finally { setLoadingMore(false); }
  };

  const trendingPosts = useMemo(() => {
    if (type?.toLowerCase() !== 'trending') return posts;
    return [...posts].sort((a, b) => {
      const scoreA = (a.like_count || 0) + (a.commentCount || 0);
      const scoreB = (b.like_count || 0) + (b.commentCount || 0);
      return scoreB - scoreA;
    });
  }, [posts, type]);

  const handleDelete = async (id) => {
    try {
      await deleteDoc(doc(db, "postContainer", id));
      setIsDeleteModalOpen(false);
    } catch (err) { console.error(err); }
  };

  const handleLike = async (id, isLiked) => {
    if (!currentUserData?.id) return;

    // Optimistic Update
    setPosts(prev => prev.map(p => {
      if (p.post_ID === id) {
        const liked_by = p.liked_by || [];
        return {
          ...p,
          liked_by: isLiked ? liked_by.filter(uid => uid !== currentUserData.id) : [...liked_by, currentUserData.id],
          like_count: (p.like_count || 0) + (isLiked ? -1 : 1)
        };
      }
      return p;
    }));

    try {
      const postRef = doc(db, "postContainer", id);
      await updateDoc(postRef, {
        liked_by: isLiked ? arrayRemove(currentUserData.id) : arrayUnion(currentUserData.id),
        like_count: increment(isLiked ? -1 : 1)
      });

      // Send/Remove notification
      const post = posts.find(p => p.post_ID === id);
      if (post && post.uid !== currentUserData.id) {
        if (!isLiked) {
          await createNotification(
            post.uid,
            "like",
            currentUserData.id,
            currentUserData.name,
            currentUserData.photo,
            id
          );
        } else {
          await removeNotification(
            post.uid,
            "like",
            currentUserData.id,
            id
          );
        }
      }
    } catch (err) { console.error(err); }
  };

  const handleShare = async (item) => {
    if (!currentUserData) return;
    try {
      await addDoc(postRef, {
        ...item,
        uploadTime: serverTimestamp(),
        uid: currentUserData.id,
        user_name: currentUserData.name,
        user_image: currentUserData.photo,
        like_count: 0,
        liked_by: [],
        commentCount: 0,
        isShared: true,
        originalAuthorName: item.user_name,
        originalAuthorId: item.uid,
        share_count: 0
      });

      await updateDoc(doc(db, "postContainer", item.post_ID), {
        share_count: increment(1)
      });

      if (item.uid !== currentUserData.id) {
        // notification logic here if needed
      }
      setShareConfirm(null);
    } catch (err) { console.error(err); }
  };

  if (loading) return (
    <div className="space-y-6">
      {[1, 2, 3].map(i => (
        <div key={i} className="premium-card p-6 bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 rounded-xl">
          <div className="flex gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 animate-pulse" />
            <div className="space-y-2 flex-1">
              <div className="h-4 w-32 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />
              <div className="h-3 w-20 bg-gray-50 dark:bg-gray-800/50 rounded animate-pulse" />
            </div>
          </div>
          <div className="mt-6 h-48 bg-gray-50 dark:bg-gray-800/50 rounded-[2rem] animate-pulse" />
        </div>
      ))}
    </div>
  );

  return (
    <>
      {newPostsAvailable && (
        <button
          onClick={() => { window.location.reload(); }} // Simple reload or fetch initial q
          className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white px-6 py-2.5 rounded-full font-bold shadow-2xl animate-bounce border-2 border-white dark:border-gray-900 flex items-center gap-2"
        >
          <Bell size={16} /> New posts available
        </button>
      )}

      <div className="space-y-6">
        {trendingPosts.length === 0 ? (
          <div className="premium-card py-20 px-8 text-center bg-white dark:bg-gray-900 border-dashed border-2 border-gray-100 dark:border-gray-800 animate-fade-in">
            <div className="w-20 h-20 bg-gray-50 dark:bg-gray-800/50 text-gray-400 rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-sm">
              <CheckCircle2 size={40} className="opacity-20" />
            </div>
            <h3 className="text-2xl font-black text-gray-900 dark:text-white mb-2 tracking-tight">Timeline is Clear</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto mb-8 font-medium">
              No posts have been shared here yet. When activity starts, it will appear in this feed.
            </p>
          </div>
        ) : (
          <>
            {trendingPosts.map((post) => {
              if (post.isError) {
                return (
                  <div key={post.post_ID} className="premium-card p-10 text-center bg-amber-500/5 border-amber-500/20 animate-scale-in">
                    <div className="w-20 h-20 bg-amber-500/10 text-amber-600 rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-sm">
                      <Repeat2 size={40} className="animate-pulse" />
                    </div>
                    <h3 className="text-2xl font-black text-gray-900 dark:text-white mb-2 tracking-tight">One Last Step!</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto mb-8 font-medium">
                      To view this profile's timeline, Firestore needs a "Composite Index". Click below to create it—it only takes 2 minutes!
                    </p>
                    <div className="flex flex-col gap-3 max-w-xs mx-auto">
                      <a
                        href={post.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-4 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-2xl transition-all shadow-xl shadow-amber-500/20 flex items-center justify-center gap-2 active:scale-95"
                      >
                        Resolve Index Issue
                      </a>
                      <p className="text-[10px] font-bold text-amber-600 uppercase tracking-[0.2em]">Clicking will open Firebase Console</p>
                    </div>
                  </div>
                );
              }
              return (
                <PostCard
                  key={post.post_ID}
                  post={post}
                  currentUserData={currentUserData}
                  users={users}
                  onDelete={(id) => { setTargetPostId(id); setIsDeleteModalOpen(true); }}
                  onEdit={(info) => { setSelectedPostInfo(info); setIsUpdateOpen(true); }}
                  onShare={(p) => setShareConfirm(p)}
                  onLike={handleLike}
                />
              );
            })}

            {hasMore && (
              <div ref={loaderRef} className="flex justify-center pt-8 pb-12">
                <div className="flex items-center gap-3 px-6 py-3 rounded-2xl bg-white/50 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800 text-sm font-bold text-gray-500 shadow-sm animate-pulse">
                  <Loader2 size={18} className="animate-spin text-emerald-500" />
                  <span>Loading more posts...</span>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Share Modal */}
      <ShareModal
        isOpen={!!shareConfirm}
        onClose={() => setShareConfirm(null)}
        post={shareConfirm}
        currentUserData={currentUserData}
        users={users}
        onShareToFeed={handleShare}
      />

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] p-8 max-w-md w-full shadow-2xl border border-gray-100 dark:border-gray-800 animate-scale-in">
            <h3 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-2 tracking-tight">Delete Post?</h3>
            <p className="text-center text-gray-500 dark:text-gray-400 font-medium mb-8">This action cannot be undone. All interactions and comments will be permanently removed.</p>
            <div className="flex gap-3">
              <button onClick={() => setIsDeleteModalOpen(false)} className="flex-1 py-4 rounded-2xl bg-gray-50 dark:bg-gray-800 text-gray-500 font-bold text-xs tracking-wider hover:bg-gray-100 dark:hover:bg-gray-700 transition-all active:scale-95">Cancel</button>
              <button onClick={() => handleDelete(targetPostId)} className="flex-1 py-4 rounded-2xl bg-red-500 text-white font-bold text-xs tracking-wider shadow-xl shadow-red-500/20 hover:bg-red-600 transition-all active:scale-95">Delete Forever</button>
            </div>
          </div>
        </div>
      )}

      {isUpdateOpen && (
        <UpdatePost
          isUpdateOpen={isUpdateOpen}
          setIsUpdateOpen={() => setIsUpdateOpen(false)}
          postInfo={selectedPostInfo}
          currentUserData={currentUserData}
          onUpdate={(updated) => setPosts(prev => prev.map(p => p.post_ID === updated.post_ID ? { ...p, ...updated } : p))}
        />
      )}
    </>
  );
}
