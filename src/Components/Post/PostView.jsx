import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove, increment } from "firebase/firestore";
import { db } from "../../firebase";
import { ChevronLeft, Loader2, AlertCircle } from "lucide-react";
import { createNotification, removeNotification } from "../FirebaseOperations";
import PostCard from "./PostCard";

const PostView = ({ currentUserData, users = [] }) => {
  const { postId } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPost = async () => {
      setLoading(true);
      try {
        const postRef = doc(db, "postContainer", postId);
        const postSnap = await getDoc(postRef);

        if (postSnap.exists()) {
          setPost({ ...postSnap.data(), post_ID: postSnap.id });
        } else {
          setError("Post not found");
        }
      } catch (err) {
        console.error("Error fetching post:", err);
        setError("Failed to load post");
      } finally {
        setLoading(false);
      }
    };

    fetchPost();
  }, [postId]);

  const handleLike = async (id, isLiked) => {
    if (!currentUserData?.id) return;
    try {
      const postRef = doc(db, "postContainer", id);
      await updateDoc(postRef, {
        liked_by: isLiked ? arrayRemove(currentUserData.id) : arrayUnion(currentUserData.id),
        like_count: increment(isLiked ? -1 : 1)
      });
      setPost(prev => ({
        ...prev,
        liked_by: isLiked ? prev.liked_by.filter(uid => uid !== currentUserData.id) : [...(prev.liked_by || []), currentUserData.id],
        like_count: (prev.like_count || 0) + (isLiked ? -1 : 1)
      }));

      // Send/Remove notification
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-[#0a0a0c]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 size={32} className="animate-spin text-emerald-500" />
          <p className="text-xs font-bold text-gray-400 tracking-[0.3em]">Loading Post...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white dark:bg-[#0a0a0c] p-6 text-center">
        <div className="w-20 h-20 bg-red-50 dark:bg-red-500/10 rounded-[2rem] flex items-center justify-center text-red-500 mb-6">
          <AlertCircle size={40} />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Oops!</h2>
        <p className="text-gray-500 dark:text-gray-400 font-medium mb-8 max-w-xs">{error}</p>
        <button
          onClick={() => navigate("/")}
          className="px-8 py-3 bg-emerald-600 text-white font-bold text-xs tracking-wider rounded-2xl shadow-xl shadow-emerald-500/20 active:scale-95 transition-all"
        >
          Back to Feed
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0a0a0c] pb-20">
      <div className="max-w-2xl mx-auto">
        <div className="sticky top-0 z-20 bg-white/80 dark:bg-[#0a0a0c]/80 backdrop-blur-xl border-b border-gray-100 dark:border-gray-800 p-4 flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 transition-all active:scale-90"
          >
            <ChevronLeft size={24} />
          </button>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">Post Details</h1>
        </div>

        <div className="py-6 px-0 sm:px-4">
          <PostCard
            post={post}
            currentUserData={currentUserData}
            users={users}
            onLike={handleLike}
            onShare={(p) => navigate(`/post/${p.post_ID}`)} // Placeholder
            onEdit={() => { }} // Placeholder
            onDelete={() => { }} // Placeholder
            isSingleView={true}
          />
        </div>
      </div>
    </div>
  );
};

export default PostView;
