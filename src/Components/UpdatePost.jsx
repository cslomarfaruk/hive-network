import React, { useState } from "react";
import { imageUpload } from "./FirebaseOperations";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import UserProfileIcon from "../images/up.svg";
import { X, ImagePlus, Loader2, Save } from "lucide-react";
import SafeImage from "./SafeImage";

function UpdatePost({ isUpdateOpen, setIsUpdateOpen, postInfo, currentUserData, onUpdate }) {
  const [newPostText, setNewPostText] = useState(postInfo.post_text || "");
  const [Image, setImage] = useState(postInfo.post_image || null);
  const [localUrl, setLocalUrl] = useState(null);
  const [loading, setLoading] = useState(false);

  const handlePost = async () => {
    setLoading(true);
    let link = postInfo.post_image;
    try {
      if (Image && typeof Image !== "string") {
        const uploadedLink = await imageUpload(Image, "post");
        if (uploadedLink) link = uploadedLink;
      }

      const postref = doc(db, `postContainer/${postInfo.post_id}`);
      const updatedData = {
        postText: newPostText.trim(),
        post_image: link,
        editedAt: new Date(),
      };

      await updateDoc(postref, updatedData);

      if (onUpdate) {
        onUpdate({ post_ID: postInfo.post_id, ...updatedData });
      }

      setIsUpdateOpen(false);
    } catch (error) {
      console.error("Error updating post:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setLocalUrl(reader.result);
        setImage(file);
      };
      reader.readAsDataURL(file);
    }
  };

  if (!isUpdateOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in" onClick={setIsUpdateOpen}>
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl p-6 md:p-10 w-full max-w-xl shadow-2xl border border-gray-100 dark:border-gray-800 animate-scale-in overflow-y-auto max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Edit Post</h2>
            <p className="text-xs font-bold text-gray-400 tracking-wider mt-1">Update your shared thoughts</p>
          </div>
          <button onClick={setIsUpdateOpen} className="p-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-all text-gray-400 active:scale-90"><X size={24} /></button>
        </div>

        <div className="flex items-center gap-4 mb-8">
          <div className="h-12 w-12 rounded-full bg-gray-50 dark:bg-gray-800 p-0.5 border border-gray-100 dark:border-gray-800 shadow-sm">
            <SafeImage src={currentUserData?.photo} className="w-full h-full rounded-full object-cover" fallback={UserProfileIcon} />
          </div>
          <div>
            <div className="font-bold text-gray-900 dark:text-white text-base leading-tight">{currentUserData?.name || "User"}</div>
            <div className="text-[10px] font-bold text-emerald-600 tracking-wider mt-0.5">Author</div>
          </div>
        </div>

        <textarea
          value={newPostText}
          className="w-full p-6 rounded-3xl bg-gray-50 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800 text-gray-900 dark:text-white focus:border-emerald-500/50 outline-none resize-none transition-all text-sm min-h-[160px] shadow-inner font-medium"
          placeholder="Refine your thoughts..."
          onChange={(e) => setNewPostText(e.target.value)}
        />

        {(localUrl || Image) && (
          <div className="relative mt-6 rounded-3xl overflow-hidden border-2 border-white dark:border-gray-800 shadow-xl group">
            <img src={localUrl || Image} alt="Selected" className="w-full max-h-[300px] object-cover transition-transform group-hover:scale-105 duration-700" />
            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-all pointer-events-none" />
          </div>
        )}

        <div className="flex items-center justify-between gap-4 mt-8 pt-6 border-t border-gray-50 dark:border-gray-800">
          <div>
            <input type="file" id="updateFileInput" className="hidden" accept="image/*" onChange={handleImageChange} />
            <label htmlFor="updateFileInput" className="flex items-center gap-3 px-6 py-3 rounded-2xl bg-gray-50 dark:bg-gray-800 text-gray-500 font-bold text-[10px] tracking-wider cursor-pointer hover:bg-emerald-500 hover:text-white transition-all active:scale-95 border border-gray-100 dark:border-gray-800 shadow-sm">
              <ImagePlus size={18} />
              <span>{Image ? "Replace Media" : "Add Media"}</span>
            </label>
          </div>

          <button
            className="px-8 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] tracking-wider rounded-2xl transition-all shadow-xl shadow-emerald-500/20 active:scale-95 disabled:opacity-50 flex items-center gap-3"
            onClick={handlePost}
            disabled={loading || (!Image && newPostText.trim().length < 2)}
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
            <span>{loading ? "Syncing..." : "Update Post"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default UpdatePost;
