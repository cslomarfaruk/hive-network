import React, { useState, useRef } from "react";
import { imageUpload } from "./FirebaseOperations";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { X, ImagePlus, Loader2, Send, Globe, Sparkles, AlertCircle, FileText } from "lucide-react";
import SafeImage from "./SafeImage";
import { generatePostDraft } from "../services/geminiService";
import UserProfileIcon from "../images/up.svg";

const Popup = ({ isOpen, onClose, currentUserData }) => {
  const [postText, setPostText] = useState("");
  const [mediaFiles, setMediaFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const fileInputRef = useRef(null);
  const dbRef = collection(db, "/postContainer");

  const MAX_FILES = 5;
  const MAX_SIZE_MB = 25;

  const handleGenerateAI = async () => {
    if (isGenerating || !postText) return;
    setIsGenerating(true);
    try {
      const draft = await generatePostDraft(postText);
      setPostText(draft);
    } catch (error) {
      console.error("AI Generation failed", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePost = async () => {
    if (mediaFiles.length === 0 && postText.trim().length < 2) return;
    setLoading(true);

    try {
      const uploadPromises = mediaFiles.map(file => imageUpload(file, "post"));
      const uploadedUrls = await Promise.all(uploadPromises);
      const validUrls = uploadedUrls.filter(url => url !== null);

      await addDoc(dbRef, {
        uploadTime: serverTimestamp(),
        uid: currentUserData.id,
        postText: postText.trim(),
        post_images: validUrls, // New array field
        post_image: validUrls[0] || null, // Backward compatibility
        user_name: currentUserData.name,
        user_mail: currentUserData.email,
        user_image: currentUserData.photo,
        like_count: 0,
        liked_by: [],
        commentCount: 0,
        share_count: 0,
        mediaCount: validUrls.length
      });

      setPostText("");
      setMediaFiles([]);
      onClose();
    } catch (error) {
      console.error("Post upload error:", error);
      alert("Failed to share your post. Please check your network.");
    } finally {
      setLoading(false);
    }
  };

  const handleMediaChange = (e) => {
    const files = Array.from(e.target.files);

    if (mediaFiles.length + files.length > MAX_FILES) {
      alert(`You can only share up to ${MAX_FILES} photos.`);
      return;
    }

    const validFiles = files.filter(file => {
      const sizeMB = file.size / (1024 * 1024);
      if (sizeMB > MAX_SIZE_MB) {
        alert(`${file.name} is too large. Max ${MAX_SIZE_MB}MB.`);
        return false;
      }
      return true;
    });

    setMediaFiles(prev => [...prev, ...validFiles]);
  };

  const removeMedia = (index) => {
    setMediaFiles(prev => prev.filter((_, i) => i !== index));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-900 rounded-[2.5rem] w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-scale-in border border-gray-100 dark:border-gray-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 md:p-8 border-b border-gray-50 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-950/20">
          <div className="flex items-center gap-4">
            <div>
              <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">Create Post</h2>
              <div className="flex items-center gap-2 mt-1">
                <Globe size={12} className="text-emerald-500" />
                <span className="text-[10px] font-black text-gray-400   tracking-widest">Public Community</span>
              </div>
            </div>
            <button
              onClick={handleGenerateAI}
              disabled={isGenerating || !postText}
              className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white transition-all border border-gray-100 dark:border-gray-700 active:scale-95 disabled:opacity-30 shadow-sm"
              title="Enhance with AI"
            >
              {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              <span className="text-[10px] font-black   tracking-widest hidden sm:inline">AI Assist</span>
            </button>
          </div>
          <button className="p-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full text-gray-400 transition-all active:scale-90" onClick={onClose}><X size={24} /></button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 no-scrollbar">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl overflow-hidden border-2 border-white dark:border-gray-800 shadow-sm bg-gray-100 dark:bg-gray-800">
              <SafeImage src={currentUserData?.photo} className="w-full h-full object-cover" fallback={UserProfileIcon} />
            </div>
            <div>
              <div className="font-black text-gray-950 dark:text-white text-base leading-none">
                {currentUserData?.name || "Member"}
              </div>
              <div className="text-[10px] font-black text-gray-400   tracking-widest mt-1.5">Posting to Feed</div>
            </div>
          </div>

          <textarea
            value={postText}
            className="w-full text-lg bg-transparent border-none text-gray-900 dark:text-white placeholder:text-gray-300 focus:outline-none resize-none leading-relaxed font-medium min-h-[120px]"
            placeholder={`What's happening, ${currentUserData?.name?.split(' ')[0]}?`}
            onChange={(e) => setPostText(e.target.value)}
            autoFocus
          />

          {mediaFiles.length > 0 && (
            <div className="grid grid-cols-2 gap-3 pb-4">
              {mediaFiles.map((file, i) => (
                <div key={i} className={`relative rounded-3xl overflow-hidden border-2 border-white dark:border-gray-800 shadow-lg group aspect-square ${mediaFiles.length === 1 ? 'col-span-2 aspect-video' : ''}`}>
                  <img src={URL.createObjectURL(file)} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 hover:bg-red-500 text-white flex items-center justify-center transition-all active:scale-90 opacity-0 group-hover:opacity-100"
                    onClick={() => removeMedia(i)}
                  >
                    <X size={16} />
                  </button>
                  <div className="absolute bottom-3 left-3 px-3 py-1 bg-black/60 backdrop-blur-sm rounded-lg text-[9px] font-black text-white   tracking-widest">
                    {(file.size / (1024 * 1024)).toFixed(1)} MB
                  </div>
                </div>
              ))}
              {mediaFiles.length < MAX_FILES && (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-3xl border-2 border-dashed border-gray-200 dark:border-gray-800 flex flex-col items-center justify-center gap-2 text-gray-300 hover:text-emerald-500 hover:border-emerald-500 transition-all aspect-square bg-gray-50/30 dark:bg-gray-900/30"
                >
                  <ImagePlus size={32} />
                  <span className="text-[10px] font-black   tracking-widest">Add More</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 md:p-8 border-t border-gray-50 dark:border-gray-800 flex items-center justify-between gap-6 bg-gray-50/30 dark:bg-gray-950/20">
          <div className="flex items-center gap-4">
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" multiple onChange={handleMediaChange} />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-3 px-6 py-3 rounded-2xl bg-white dark:bg-gray-800 text-gray-500 font-black text-[10px]   tracking-widest cursor-pointer hover:bg-emerald-500 hover:text-white transition-all active:scale-95 border border-gray-100 dark:border-gray-800 shadow-sm"
            >
              <ImagePlus size={18} className={mediaFiles.length > 0 ? "text-white" : "text-emerald-500"} />
              <span>{mediaFiles.length > 0 ? `${mediaFiles.length}/${MAX_FILES} Photos` : "Add Media"}</span>
            </button>
          </div>

          <button
            className="px-10 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px]   tracking-widest rounded-2xl transition-all shadow-xl shadow-emerald-500/30 active:scale-95 disabled:opacity-50 flex items-center gap-3"
            onClick={handlePost}
            disabled={loading || (mediaFiles.length === 0 && postText.trim().length < 2)}
          >
            {loading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
            <span>{loading ? "Sharing..." : "Post Now"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Popup;
