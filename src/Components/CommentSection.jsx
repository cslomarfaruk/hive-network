import React, { useEffect, useState, useRef } from "react";
import { useLocation } from "react-router-dom";
import {
  addDoc, collection, deleteDoc, doc, increment,
  onSnapshot, serverTimestamp, updateDoc, arrayUnion, arrayRemove
} from "firebase/firestore";
import { db } from "../firebase";
import { Edit, Trash, Loader2, Send, X, MoreVertical, MessageSquare, AlertTriangle, Heart } from "lucide-react";
import { getImgUrl, createNotification, removeNotification } from "./FirebaseOperations";
import SafeImage from "./SafeImage";
import { useNavigate } from "react-router-dom";
import UserProfileIcon from "../images/up.svg";

const CommentSection = ({ postID, currentUserData, postAuthorId, users = [], highlightedId = null }) => {
  const [commentText, setCommentText] = useState("");
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [replyState, setReplyState] = useState(null); // { parentId, replyToUser: {id, name} }
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [expandedReplies, setExpandedReplies] = useState({});
  const commentRefs = useRef({});
  const [commentToDelete, setCommentToDelete] = useState(null);
  const [likesModalComment, setLikesModalComment] = useState(null);
  const [optionsVisible, setOptionsVisible] = useState(null);

  const commentsRef = collection(db, `postContainer/${postID}/Comments`);
  const postDocRef = doc(db, "/postContainer", postID);
  const navigate = useNavigate();
  const inputRef = useRef(null);

  useEffect(() => {
    const unsub = onSnapshot(commentsRef, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setComments(data.sort((a, b) => (a.time?.seconds || 0) - (b.time?.seconds || 0)));
    });
    return () => unsub();
  }, [postID]);

  useEffect(() => {
    if (highlightedId && comments.length > 0) {
      const targetComment = comments.find(c => c.id === highlightedId);
      if (targetComment && targetComment.parentId) {
        setExpandedReplies(prev => ({ ...prev, [targetComment.parentId]: true }));
      }
      
      const timer = setTimeout(() => {
        const el = commentRefs.current[highlightedId];
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [highlightedId, comments]);

  const handleLikeComment = async (cid, isLiked) => {
    if (!currentUserData?.id) return;
    try {
      const commentRef = doc(db, `postContainer/${postID}/Comments`, cid);
      await updateDoc(commentRef, {
        liked_by: isLiked ? arrayRemove(currentUserData.id) : arrayUnion(currentUserData.id)
      });

      const comment = comments.find(c => c.id === cid);
      if (comment && comment.user_id !== currentUserData.id) {
        if (!isLiked) {
          await createNotification(
            comment.user_id,
            "comment_like",
            currentUserData.id,
            currentUserData.name,
            currentUserData.photo,
            postID,
            cid
          );
        } else {
          await removeNotification(
            comment.user_id,
            "comment_like",
            currentUserData.id,
            postID,
            cid
          );
        }
      }
    } catch (err) {
      console.error("Like error:", err);
    }
  };

  const handleDeleteComment = async () => {
    if (!commentToDelete) return;
    try {
      await deleteDoc(doc(db, `postContainer/${postID}/Comments`, commentToDelete));
      // Also delete all child replies
      const children = comments.filter(c => c.parentId === commentToDelete);
      for (const child of children) {
        await deleteDoc(doc(db, `postContainer/${postID}/Comments`, child.id));
      }
      // Decrement count by 1 + children.length
      await updateDoc(postDocRef, { commentCount: increment(-(1 + children.length)) });
    } catch (err) {
      console.error("Delete error:", err);
    } finally {
      setCommentToDelete(null);
    }
  };

  const handlePostComment = async (e) => {
    if (e) e.preventDefault();
    if (!commentText.trim()) return;

    if (editingCommentId) {
      try {
        await updateDoc(doc(db, `postContainer/${postID}/Comments`, editingCommentId), {
          text: commentText.trim(),
          editedAt: serverTimestamp()
        });
        setEditingCommentId(null);
        setCommentText("");
      } catch (err) {
        console.error("Update error:", err);
      }
    } else {
      try {
        setLoading(true);
        const text = commentText.trim();
        setCommentText(""); // Instant clear for faster feel
        setReplyState(null);
        
        const payload = {
          text,
          user_id: currentUserData?.id,
          image: currentUserData?.photo,
          name: currentUserData?.name,
          time: serverTimestamp(),
        };

        if (replyState) {
          payload.parentId = replyState.parentId;
          payload.replyTo = replyState.replyToUser;
        }

        const docRef = await addDoc(commentsRef, payload);
        const commentId = docRef.id;
        await updateDoc(postDocRef, { commentCount: increment(1) });

        if (postAuthorId && postAuthorId !== currentUserData?.id) {
          await createNotification(postAuthorId, "comment", currentUserData?.id, currentUserData?.name, currentUserData?.photo, postID, commentId);
        }
        
        // Notify the person being replied to
        if (replyState && replyState.replyToUser.id !== currentUserData?.id && replyState.replyToUser.id !== postAuthorId) {
          await createNotification(replyState.replyToUser.id, "comment_reply", currentUserData?.id, currentUserData?.name, currentUserData?.photo, postID, commentId);
        }

        setCommentText("");
        setReplyState(null);
      } catch (err) {
        console.error("Comment error:", err);
      } finally {
        setLoading(false);
      }
    }
  };

  const getTimeLabel = (ts) => {
    if (!ts) return "now";
    const date = ts.toDate ? ts.toDate() : new Date(ts);
    const diff = Math.floor((new Date() - date) / 1000);
    if (diff < 60) return "now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
    return `${Math.floor(diff / 86400)}d`;
  };

  // Build hierarchy
  const topLevelComments = comments.filter(c => !c.parentId);
  const replies = comments.filter(c => c.parentId);

  const location = useLocation();
  const highlightedCommentId = new URLSearchParams(location.search).get("commentId");

  const renderComment = (c, isReply = false) => {
    const isHighlighted = highlightedId === c.id;
    const childReplies = replies.filter(r => r.parentId === c.id);
    const commentAuthor = users?.find(u => u.id === c.user_id) || {};
    const authorImage = commentAuthor.photo || c.image;
    const authorName = commentAuthor.name || c.name;
    
    return (
      <div key={c.id} ref={el => commentRefs.current[c.id] = el} className={`${isReply ? 'mt-3' : 'mt-5'}`}>
        <div className="flex gap-3 group/comment">
          <SafeImage
            src={getImgUrl(authorImage)}
            className={`${isReply ? 'w-6 h-6 mt-1' : 'w-8 h-8'} rounded-full object-cover cursor-pointer flex-shrink-0 border border-gray-100 dark:border-gray-800`}
            fallback={UserProfileIcon}
            onClick={() => navigate(`/profile/${c.user_id}`)}
          />
          <div className={`flex-1 min-w-0 ${isHighlighted ? 'animate-pulse scale-[1.02] origin-left' : ''}`}>
            <div className={`inline-block ${isHighlighted ? 'bg-emerald-500/10 border-emerald-500/50 shadow-lg shadow-emerald-500/10' : 'bg-gray-100/80 dark:bg-gray-800 border-gray-200/50 dark:border-gray-700/50'} rounded-2xl p-3 relative ${isReply ? 'rounded-tl-md' : 'rounded-tl-none'}`}>
              <div className="flex justify-between items-center mb-0.5 gap-4">
                <span className="text-sm font-bold text-gray-900 dark:text-white hover:underline cursor-pointer tracking-tight" onClick={() => navigate(`/profile/${c.user_id}`)}>
                  {authorName}
                </span>
                <div className="relative">
                  <button 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      setOptionsVisible(optionsVisible === c.id ? null : c.id); 
                    }}
                    className={`p-1 rounded-lg transition-all ${optionsVisible === c.id ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600' : 'text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700/50'}`}
                  >
                    <MoreVertical size={14} />
                  </button>

                  {optionsVisible === c.id && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setOptionsVisible(null)} />
                      <div className="absolute right-0 mt-1 w-32 bg-white dark:bg-gray-900 rounded-xl shadow-xl border border-gray-100 dark:border-gray-800 py-1.5 z-20 animate-in slide-in-from-top-1 duration-200">
                        {currentUserData?.id === c.user_id ? (
                          <>
                            <button
                              onClick={() => { setCommentText(c.text); setEditingCommentId(c.id); setOptionsVisible(null); inputRef.current?.focus(); }}
                              className="w-full flex items-center gap-2.5 px-3 py-1.5 text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                            >
                              <Edit size={14} className="text-emerald-500" />
                              Edit
                            </button>
                            <button
                              onClick={() => { setCommentToDelete(c.id); setOptionsVisible(null); }}
                              className="w-full flex items-center gap-2.5 px-3 py-1.5 text-xs font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                            >
                              <Trash size={14} />
                              Delete
                            </button>
                          </>
                        ) : (
                          <button
                            className="w-full flex items-center gap-2.5 px-3 py-1.5 text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                            onClick={() => setOptionsVisible(null)}
                          >
                            <AlertTriangle size={14} className="text-amber-500" />
                            Report
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
              <p className="text-[15px] text-gray-800 dark:text-gray-200 leading-snug">
                {c.replyTo && <span className="text-emerald-600 dark:text-emerald-400 font-bold mr-1.5 hover:underline cursor-pointer" onClick={() => navigate(`/profile/${c.replyTo.id}`)}>@{users?.find(u => u.id === c.replyTo.id)?.name || c.replyTo.name}</span>}
                {c.text}
              </p>
            </div>
            <div className="flex gap-4 mt-1.5 ml-2 items-center">
              <span className="text-[11px] font-medium text-gray-400">{getTimeLabel(c.time)}</span>
              <button 
                onClick={() => handleLikeComment(c.id, c.liked_by?.includes(currentUserData?.id))}
                className={`text-[11px] font-bold transition-colors ${c.liked_by?.includes(currentUserData?.id) ? 'text-emerald-500' : 'text-gray-500 hover:text-emerald-600'}`}
              >
                Like
              </button>
              {c.liked_by?.length > 0 && (
                <div 
                  onClick={() => setLikesModalComment(c)} 
                  className="flex items-center gap-1 text-[11px] font-bold text-gray-500 hover:text-emerald-600 transition-colors cursor-pointer"
                >
                  <Heart size={10} className="fill-emerald-500 text-emerald-500" /> {c.liked_by.length}
                </div>
              )}
              <button 
                onClick={() => { 
                  const rootParentId = c.parentId || c.id; 
                  setReplyState({ parentId: rootParentId, replyToUser: { id: c.user_id, name: c.name } }); 
                  inputRef.current?.focus(); 
                }} 
                className="text-[11px] font-bold text-gray-500 hover:text-emerald-600 transition-colors"
              >
                Reply
              </button>
            </div>

            {/* Render Replies */}
            {childReplies.length > 0 && (
              <div className="mt-2 pl-2 border-l-2 border-gray-100 dark:border-gray-800">
                {!expandedReplies[c.id] ? (
                  <button 
                    onClick={() => setExpandedReplies(prev => ({...prev, [c.id]: true}))}
                    className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline py-1 mt-1"
                  >
                    <div className="w-6 h-[1px] bg-emerald-500/30"></div>
                    Show {childReplies.length} {childReplies.length === 1 ? 'reply' : 'replies'}
                  </button>
                ) : (
                  <>
                    <button 
                      onClick={() => setExpandedReplies(prev => ({...prev, [c.id]: false}))}
                      className="flex items-center gap-2 text-[10px] font-bold text-gray-400 hover:text-gray-500 uppercase tracking-wider py-1 mb-1 mt-1 transition-colors"
                    >
                      <div className="w-6 h-[1px] bg-gray-200 dark:bg-gray-800"></div>
                      Hide replies
                    </button>
                    {childReplies.map(reply => renderComment(reply, true))}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pt-2">
      {/* Likes Modal */}
      {likesModalComment && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in" onClick={() => setLikesModalComment(null)}>
          <div className="bg-white dark:bg-gray-900 rounded-[2rem] p-6 max-w-sm w-full shadow-2xl border border-gray-100 dark:border-gray-800 animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Heart size={20} className="fill-emerald-500 text-emerald-500" /> Reactions
              </h3>
              <button onClick={() => setLikesModalComment(null)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors">
                <X size={20} className="text-gray-500" />
              </button>
            </div>
            <div className="space-y-3 max-h-[60vh] overflow-y-auto no-scrollbar pr-2">
              {likesModalComment.liked_by?.length > 0 ? (
                likesModalComment.liked_by.map(userId => {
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

      {/* Delete Confirmation Modal */}
      {commentToDelete && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in" onClick={() => setCommentToDelete(null)}>
          <div className="bg-white dark:bg-gray-900 rounded-[2rem] p-6 max-w-sm w-full shadow-2xl border border-gray-100 dark:border-gray-800 animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={32} />
            </div>
            <h3 className="text-xl font-bold text-center text-gray-900 dark:text-white mb-2 tracking-tight">Delete Comment?</h3>
            <p className="text-center text-gray-500 dark:text-gray-400 text-sm mb-6">Are you sure you want to delete this comment? This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setCommentToDelete(null)} className="flex-1 py-3 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-bold hover:bg-gray-100 dark:hover:bg-gray-700 transition-all">Cancel</button>
              <button onClick={handleDeleteComment} className="flex-1 py-3 rounded-xl bg-red-500 text-white font-bold hover:bg-red-600 shadow-lg shadow-red-500/20 transition-all">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* List */}
      <div className="space-y-2 max-h-[500px] overflow-y-auto no-scrollbar pb-4 pr-2">
        {topLevelComments.length === 0 ? (
          <div className="text-center py-8">
            <MessageSquare size={32} className="mx-auto text-gray-300 dark:text-gray-700 mb-3" />
            <p className="text-gray-500 dark:text-gray-400 font-medium text-sm">No comments yet. Be the first to start the conversation!</p>
          </div>
        ) : (
          topLevelComments.map((c) => renderComment(c))
        )}
      </div>

      {/* Input */}
      <div className="relative pt-2">
        {replyState && (
          <div className="absolute -top-6 left-12 right-0 flex items-center gap-2">
            <div className="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-3 py-1 rounded-t-lg text-xs font-bold flex items-center gap-2 shadow-sm border border-emerald-100 dark:border-emerald-500/20 border-b-0">
              <span>Replying to {replyState.replyToUser.name}</span>
              <button onClick={() => setReplyState(null)} className="hover:text-emerald-800 dark:hover:text-emerald-200 transition-colors"><X size={14} /></button>
            </div>
          </div>
        )}
        <div className="flex gap-3 items-end">
          <SafeImage src={currentUserData?.photo} className="w-10 h-10 rounded-full object-cover mb-1 border-2 border-white dark:border-gray-800 shadow-sm" fallback={UserProfileIcon} />
          <div className={`flex-1 flex gap-2 items-center bg-white dark:bg-gray-900 border ${replyState ? 'border-emerald-200 dark:border-emerald-500/30 rounded-tl-none' : 'border-gray-200 dark:border-gray-700'} rounded-2xl p-1.5 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-500/50 transition-all shadow-sm`}>
            <textarea
              ref={inputRef}
              rows={1}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={editingCommentId ? "Update your comment..." : "Write a comment..."}
              className="flex-1 bg-transparent border-none text-[15px] px-3 py-2 outline-none resize-none no-scrollbar dark:text-white placeholder:text-gray-400"
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handlePostComment(); } }}
            />
            <button
              onClick={handlePostComment}
              disabled={!commentText.trim() || loading}
              className="w-10 h-10 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center transition-all active:scale-90 disabled:opacity-50 disabled:active:scale-100 shadow-md flex-shrink-0"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} className="ml-1" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommentSection;
