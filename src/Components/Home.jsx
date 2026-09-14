import PostContainer from "./PostContainer";
import React, { useState } from "react";
import UserProfileIcon from "../images/up.svg";
import Popup from "./popUpPost";
import { getImgUrl, isUserTrulyOnline } from "./FirebaseOperations";
import SafeImage from "./SafeImage";
import { useNavigate, useLocation } from "react-router-dom";
import { ImagePlus, Video, Smile, Plus } from "lucide-react";

export default function Home({ currentUserData, users }) {
  const [isPopupOpen, setPopupOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Mock stories placeholder
  const stories = [
    { id: 1, name: "Your Story", photo: currentUserData?.photo, isAdd: true, isOnline: true },
    ...(users?.filter(u => u.id !== currentUserData?.id && currentUserData?.friends?.[u.id] === true)
      .slice(0, 8).map(u => ({
        id: u.id,
        name: u.name.split(' ')[0],
        photo: u.photo,
        isOnline: isUserTrulyOnline(u)
      })) || [])
  ];

  return (
    <div className="max-w-2xl mx-auto pb-12 pt-6">
      {/* Stories Section */}
      <div className="bg-slate-50/80 dark:bg-[#0a0a0c]/80 backdrop-blur-xl -mx-4 px-4 py-4 mb-8 border-b border-gray-100 dark:border-gray-800">
        <div className="flex gap-4 overflow-x-auto no-scrollbar py-2">
          {stories.map((story) => (
            <div key={story.id} className="flex-shrink-0 flex flex-col items-center gap-2 group cursor-pointer text-center" onClick={() => navigate(story.isAdd ? '/profile' : `/profile/${story.id}`)}>
              <div className={`relative w-16 h-16 rounded-full p-0.5 ${story.isAdd ? 'border-2 border-dashed border-gray-300 dark:border-gray-800' : 'bg-gradient-to-tr from-emerald-500 to-cyan-400 p-[3px]'}`}>
                <div className="w-full h-full rounded-full overflow-hidden bg-gray-200 dark:bg-gray-800 border-2 border-white dark:border-gray-950">
                  <SafeImage
                    src={getImgUrl(story.photo)}
                    className="w-full h-full rounded-full object-cover group-hover:scale-110 transition-transform duration-500"
                    fallback={UserProfileIcon}
                  />
                </div>
                {!story.isAdd && story.isOnline && (
                  <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 rounded-full border-2 border-white dark:border-gray-950 shadow-sm animate-pulse" />
                )}
                {story.isAdd && (
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-emerald-600 rounded-full border-4 border-white dark:border-gray-950 flex items-center justify-center text-white">
                    <Plus size={12} strokeWidth={4} />
                  </div>
                )}
              </div>
              <span className="text-[10px] font-black text-gray-500 dark:text-gray-400   tracking-tighter truncate w-16">
                {story.name}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Composer */}
      <div className="premium-card p-4 mb-6">
        <div className="flex gap-4">
          <div className="relative flex-shrink-0">
            <SafeImage
              src={getImgUrl(currentUserData?.photo)}
              alt="User"
              className="w-12 h-12 rounded-full object-cover cursor-pointer shadow-sm"
              fallback={UserProfileIcon}
              onClick={() => navigate("/profile")}
            />
          </div>
          <button
            onClick={() => setPopupOpen(true)}
            className="flex-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700/50 rounded-2xl px-5 text-left text-gray-400 dark:text-gray-500 text-sm font-medium transition-all"
          >
            What's on your mind, {currentUserData?.name?.split(' ')[0]}?
          </button>
        </div>

        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
          <button onClick={() => setPopupOpen(true)} className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-500/10 text-red-500 text-xs font-bold transition-all">
            <Video size={18} /> <span>Live Video</span>
          </button>
          <button onClick={() => setPopupOpen(true)} className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-500/10 text-emerald-600 text-xs font-bold transition-all">
            <ImagePlus size={18} /> <span>Photo/Video</span>
          </button>
          <button onClick={() => setPopupOpen(true)} className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl hover:bg-amber-50 dark:hover:bg-amber-500/10 text-amber-500 text-xs font-bold transition-all">
            <Smile size={18} /> <span>Activity</span>
          </button>
        </div>
      </div>

      <div className="space-y-6">
        <PostContainer
          currentUserData={currentUserData}
          users={users}
          type={location.pathname === '/explore' ? 'trending' : 'Home'}
        />
      </div>

      <Popup
        isOpen={isPopupOpen}
        onClose={() => setPopupOpen(false)}
        currentUserData={currentUserData}
      />
    </div>
  );
}
