import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  Heart, MessageCircle, Share2, MoreHorizontal,
  Trash2, Edit3, Repeat2, CheckCircle2, Globe, Sparkles, X,
  Bell
} from "lucide-react";
import { getImgUrl, createNotification, isUserTrulyOnline } from "../FirebaseOperations";
import SafeImage from "../SafeImage";
import UserProfileIcon from "../../images/up.svg";
import MediaGallery from "./MediaGallery";
import CommentSection from "../CommentSection";

const PostCard = ({
  post,
  currentUserData,
  users = [],
  onDelete,
  onEdit,
  onShare,
  onLike,
  isSingleView = false
}) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const highlightedCommentId = searchParams.get("commentId");
  
  const [showOptions, setShowOptions] = useState(false);
  const [showComments, setShowComments] = useState(isSingleView && !!highlightedCommentId);
  const [showLikesModal, setShowLikesModal] = useState(false);

  useEffect(() => {
    if (highlightedCommentId && isSingleView) {
      setShowComments(true);
    }
  }, [highlightedCommentId, isSingleView]);

  const formatRelativeTime = (timestamp) => {
    if (!timestamp) return "Just now";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000); // in seconds

    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  const author = users.find(u => u.id === post.uid) || {};
  const name = author.name || post.user_name || "User";
  const photo = author.photo || post.user_image;
  const isLiked = post.liked_by?.includes(currentUserData?.id);
  const isOwner = post.uid === currentUserData?.id;

  const renderTextWithMentions = (text) => {
    if (!text) return null;
    const parts = text.split(/(@\w+)/g);
    return parts.map((part, i) => {
      if (part.startsWith("@")) {
        const username = part.slice(1);
        const mentionedUser = users.find(u => u.nickname?.toLowerCase() === username.toLowerCase() || u.name?.toLowerCase().replace(/\s/g, '') === username.toLowerCase());
        if (mentionedUser) {
          return (
            <button key={i} onClick={(e) => { e.stopPropagation(); navigate(`/profile/${mentionedUser.id}`); }} className="text-emerald-600 font-bold hover:underline">
              {part}
            </button>
          );
        }
      }
      return part;
    });
  };

  return (
    <div className={`bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 transition-all duration-300 overflow-hidden rounded-xl ${isSingleView ? 'shadow-lg' : 'shadow-sm hover:shadow-md'}`}>
      <div className="p-4 sm:p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate(`/profile/${post.uid}`)}>
            <div className="relative">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gray-50 dark:bg-gray-800 p-0.5 border border-gray-100 dark:border-gray-800 shadow-sm transition-transform group-hover:scale-105">
                <SafeImage src={photo} className="w-full h-full rounded-full object-cover" fallback={UserProfileIcon} />
              </div>
              {isUserTrulyOnline(author) && (
                <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-white dark:border-gray-900 shadow-sm" />
              )}
            </div>
            <div>
            <div className="flex items-center gap-1.5 font-bold text-gray-900 dark:text-white text-sm sm:text-base tracking-tight">
              <span>{name}</span>
              {author.isVerified && <CheckCircle2 size={14} className="text-emerald-500 fill-emerald-500/10" />}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest" title={post.uploadTime?.toDate ? new Date(post.uploadTime.toDate()).toLocaleString() : "Just now"}>
                {formatRelativeTime(post.uploadTime)}
              </span>
                <span className="w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-700" />
                <Globe size={10} className="text-gray-400" />
              </div>
            </div>
          </div>

          <div className="relative">
            <button 
              onClick={() => setShowOptions(!showOptions)}
              className={`p-2 rounded-xl transition-all active:scale-90 ${showOptions ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600' : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400'}`}
            >
              <MoreHorizontal size={20} />
            </button>

            {showOptions && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowOptions(false)} />
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 py-2 z-20 animate-in slide-in-from-top-2 duration-200">
                  {isOwner ? (
                    <>
                      <button
                        onClick={() => { onEdit(post); setShowOptions(false); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                      >
                        <Edit3 size={16} className="text-emerald-500" />
                        Edit Post
                      </button>
                      <button
                        onClick={() => { onDelete(post.post_ID); setShowOptions(false); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                      >
                        <Trash2 size={16} />
                        Delete Post
                      </button>
                    </>
                  ) : (
                    <button
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                      onClick={() => setShowOptions(false)}
                    >
                      <Bell size={16} className="text-amber-500" />
                      Report Post
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Shared Notice */}
        {post.isShared && (
          <div
            className="mb-4 px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 text-xs font-semibold text-gray-500 border border-gray-100 dark:border-gray-800 flex items-center gap-2 cursor-pointer hover:bg-emerald-500/5 transition-all group"
            onClick={() => post.originalAuthorId && navigate(`/profile/${post.originalAuthorId}`)}
          >
            <Repeat2 size={14} className="text-emerald-500 group-hover:rotate-180 transition-transform duration-500" />
            <span>Shared from <span className="text-emerald-600 font-bold">{post.originalAuthorName || "User"}</span></span>
          </div>
        )}

        {/* Content */}
        {post.postText && (
          <div className="mb-4">
            <p className="text-gray-800 dark:text-gray-200 text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-medium selection:bg-emerald-500/30">
              {renderTextWithMentions(post.postText)}
            </p>
          </div>
        )}
      </div>

      {/* Media */}
      <MediaGallery images={post.post_images || (post.post_image ? [post.post_image] : [])} />

      {/* Footer Stats & Actions */}
      <div className="p-4 sm:p-6 bg-gray-50/50 dark:bg-gray-950/20 border-t border-gray-50 dark:border-gray-800/50">
        <div className="flex items-center justify-between text-xs font-semibold text-gray-400 mb-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 hover:text-emerald-600 transition-colors cursor-pointer" onClick={() => setShowLikesModal(true)}>
              <span className="text-emerald-500 font-bold">{post.like_count || 0}</span> Reactions
            </div>
            <div className="flex items-center gap-1.5 hover:text-emerald-600 transition-colors cursor-pointer" onClick={() => setShowComments(!showComments)}>
              <span className="font-bold">{post.commentCount || 0}</span> Comments
            </div>
          </div>
          <div className="hover:text-emerald-600 transition-colors cursor-pointer font-bold">
            {post.share_count || 0} Shares
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onLike(post.post_ID, isLiked)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all active:scale-95 ${isLiked ? 'bg-emerald-500 text-white shadow-md' : 'bg-white dark:bg-gray-800 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-100 dark:border-gray-800'}`}
          >
            <Heart size={18} className={isLiked ? "fill-white" : ""} />
            <span>Like</span>
          </button>
          <button
            onClick={() => setShowComments(!showComments)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-xs transition-all active:scale-95 ${showComments ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 border-emerald-100 dark:border-emerald-500/20' : 'bg-white dark:bg-gray-800 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-100 dark:border-gray-800'}`}
          >
            <MessageCircle size={18} className={showComments ? "fill-emerald-600/20" : ""} />
            <span>Comment</span>
          </button>
          <button
            onClick={() => onShare(post)}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white dark:bg-gray-800 text-gray-500 font-bold text-xs hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-100 dark:border-gray-800 transition-all active:scale-95"
          >
            <Share2 size={18} />
            <span>Share</span>
          </button>
        </div>
      </div>

      {showComments && (
        <div className="px-4 sm:px-6 pb-6 border-t border-gray-50 dark:border-gray-800/50 bg-gray-50/30 dark:bg-gray-950/10 animate-fade-in">
          <CommentSection
            postID={post.post_ID}
            currentUserData={currentUserData}
            postAuthorId={post.uid}
            users={users}
            highlightedId={highlightedCommentId}
          />
        </div>
      )}

      {/* Likes Modal */}
      {showLikesModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in" onClick={() => setShowLikesModal(false)}>
          <div className="bg-white dark:bg-gray-900 rounded-[2rem] p-6 max-w-sm w-full shadow-2xl border border-gray-100 dark:border-gray-800 animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Heart size={20} className="fill-emerald-500 text-emerald-500" /> Reactions
              </h3>
              <button onClick={() => setShowLikesModal(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors">
                <X size={20} className="text-gray-500" />
              </button>
            </div>
            <div className="space-y-3 max-h-[60vh] overflow-y-auto no-scrollbar pr-2">
              {post.liked_by?.length > 0 ? (
                post.liked_by.map(userId => {
                  const u = users.find(user => user.id === userId);
                  if (!u) return null;
                  return (
                    <div key={userId} className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer" onClick={() => navigate(`/profile/${userId}`)}>
                      <SafeImage src={u.photo} fallback={UserProfileIcon} className="w-10 h-10 rounded-full object-cover" />
                      <div>
                        <p className="text-sm font-bold text-gray-900 dark:text-white tracking-tight">{u.name}</p>
                        {u.nickname && <p className="text-xs text-gray-500 font-medium">@{u.nickname}</p>}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8">
                  <Heart size={32} className="mx-auto text-gray-200 dark:text-gray-800 mb-3" />
                  <p className="text-gray-500 text-sm font-medium">No reactions yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PostCard;
