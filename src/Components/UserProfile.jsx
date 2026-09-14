import React, { useState, useEffect } from "react";
import { addPhotoOrCover, imageUpload, getImgUrl, unfriend, createNotification, removeNotification, getOrCreateChat, logout, isUserTrulyOnline } from "./FirebaseOperations";
import {
  Camera, Upload, Loader2, Users, Edit3, X, Lock,
  Briefcase, Heart, User, MapPin, Globe, Calendar, Mail,
  UserMinus, UserPlus, AlertCircle, Image as ImageIcon,
  Grid, Layout, Share2, MessageSquare, Check, Trash2, Sparkles,
  ShieldCheck, Map, Linkedin, Github, Twitter, LogOut,
  Eye
} from "lucide-react";
import { addDoc, collection, doc, updateDoc, onSnapshot, query, where, orderBy } from "firebase/firestore";
import { db } from "../firebase";
import { useNavigate } from "react-router-dom";
import SafeImage from "./SafeImage";
import Popup from "./popUpPost";
import Contacts from "./Contacts";
import PostContainer from "./PostContainer";
import { generateBio } from "../services/geminiService";
import CoverPic from "../images/default-cover.png";
import UserProfileIcon from "../images/up.svg";
import ImageCropper from "./ImageCropper";

export default function UserProfile({ users, profileUserData, currentUserData, setIsLoggedIn }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("timeline");
  const [isGeneratingBio, setIsGeneratingBio] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // States for preview & upload
  const [tempCover, setTempCover] = useState(null);
  const [tempProfile, setTempProfile] = useState(null);
  const [isUploading, setIsUploading] = useState({ cover: false, profile: false });
  const [cropConfig, setCropConfig] = useState(null); // { image, type, aspect }

  // Modal States
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [userPhotos, setUserPhotos] = useState([]);
  const [isRedirectingChat, setIsRedirectingChat] = useState(false);
  const [showUnfriendConfirm, setShowUnfriendConfirm] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [isPostPopupOpen, setIsPostPopupOpen] = useState(false);

  const [editForm, setEditForm] = useState({
    bio: "", nickname: "", relationship: "", workStatus: "", location: "", isPrivate: false,
  });

  // Photo Menu States
  const [showCoverMenu, setShowCoverMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [viewingImage, setViewingImage] = useState(null); // { src, title }

  const handleGenerateAI = async () => {
    setIsGeneratingBio(true);
    try {
      const draft = await generateBio(editForm.bio || "Describe my professional yet creative personality");
      setEditForm(prev => ({ ...prev, bio: draft }));
    } catch (error) {
      console.error("AI Assistant failure", error);
    } finally {
      setIsGeneratingBio(false);
    }
  };

  useEffect(() => {
    if (profileUserData && isEditModalOpen) {
      setEditForm({
        bio: profileUserData.bio || "",
        nickname: profileUserData.nickname || "",
        relationship: profileUserData.relationship || "",
        workStatus: profileUserData.workStatus || "",
        location: profileUserData.location || "",
        isPrivate: profileUserData.isPrivate || false,
      });
    }
  }, [isEditModalOpen, profileUserData?.id]);

  useEffect(() => {
    if (!profileUserData?.id) return;
    const q = query(collection(db, "postContainer"), where("uid", "==", profileUserData.id));
    const unsub = onSnapshot(q, (snap) => {
      let photos = snap.docs.map(doc => doc.data())
        .sort((a, b) => {
          const tA = a.uploadTime?.toDate ? a.uploadTime.toDate().getTime() : new Date(a.uploadTime || 0).getTime();
          const tB = b.uploadTime?.toDate ? b.uploadTime.toDate().getTime() : new Date(b.uploadTime || 0).getTime();
          return tB - tA;
        })
        .map(data => data.post_image)
        .filter(img => img);
      setUserPhotos(photos);
    });
    return () => unsub();
  }, [profileUserData?.id]);

  const handleRedirectChat = async () => {
    if (!currentUserData?.id || !profileUserData?.id) return;
    setIsRedirectingChat(true);
    try {
      const chatId = await getOrCreateChat(currentUserData.id, profileUserData.id);
      if (chatId) navigate(`/chat/${chatId}`);
    } catch (err) {
      console.error("Chat redirection failed:", err);
    } finally {
      setIsRedirectingChat(false);
    }
  };

  if (!profileUserData) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-emerald-500" size={40} /></div>;

  const isOwner = currentUserData?.id === profileUserData?.id;
  const isFriend = currentUserData?.friends?.[profileUserData.id] === true;
  const isRequested = currentUserData?.requested?.[profileUserData.id] === true;
  const hasIncoming = currentUserData?.friendRequest?.[profileUserData.id] === true;
  const canSeeProfile = isOwner || !profileUserData?.isPrivate || isFriend;
  const canSeeMetrics = isOwner || isFriend || !profileUserData?.isPrivate;

  const handlePhotoSelect = (e, type) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setCropConfig({
          image: reader.result,
          type: type,
          aspect: type === 'cover' ? 2.7 / 1 : 1,
          cropShape: type === 'cover' ? 'rect' : 'round'
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCropComplete = async (croppedBlob) => {
    const type = cropConfig.type;
    setCropConfig(null);
    setIsUploading(prev => ({ ...prev, [type]: true }));
    try {
      const url = await imageUpload(croppedBlob, type === 'cover' ? "CoverPhoto" : "photo");
      if (url) {
        await addPhotoOrCover(profileUserData.id, type === 'cover' ? "coverPhoto" : "photo", url);
        await addDoc(collection(db, "/postContainer"), {
          uploadTime: new Date(), uid: profileUserData.id,
          postText: `Updated ${type} photo`,
          post_image: url, user_name: profileUserData.name, user_mail: profileUserData.email,
          user_image: profileUserData.photo, like_count: 0, liked_by: [],
        });
      }
    } finally {
      setIsUploading(prev => ({ ...prev, [type]: false }));
    }
  };

  const handleConnection = async (action) => {
    if (!currentUserData?.id) return;
    try {
      const targetRef = doc(db, "/userProfileData", profileUserData.id);
      const hostRef = doc(db, "/userProfileData", currentUserData.id);
      if (action === 'request') {
        await updateDoc(targetRef, { [`friendRequest.${currentUserData.id}`]: true });
        await updateDoc(hostRef, { [`requested.${profileUserData.id}`]: true });
        await createNotification(profileUserData.id, "friend_request", currentUserData.id, currentUserData.name, currentUserData.photo);
      } else if (action === 'accept') {
        await updateDoc(hostRef, { [`friends.${profileUserData.id}`]: true, [`friendRequest.${profileUserData.id}`]: false });
        await updateDoc(targetRef, { [`requested.${currentUserData.id}`]: false, [`friends.${currentUserData.id}`]: true });
        await createNotification(profileUserData.id, "friend_accept", currentUserData.id, currentUserData.name, currentUserData.photo);
        
        // Cleanup request notification
        await removeNotification(currentUserData.id, "friend_request", profileUserData.id);
      } else if (action === 'cancel') {
        await updateDoc(targetRef, { [`friendRequest.${currentUserData.id}`]: false });
        await updateDoc(hostRef, { [`requested.${profileUserData.id}`]: false });
        await removeNotification(profileUserData.id, "friend_request", currentUserData.id);
      } else if (action === 'reject') {
        await updateDoc(hostRef, { [`friendRequest.${profileUserData.id}`]: false });
        await updateDoc(targetRef, { [`requested.${currentUserData.id}`]: false });
        await removeNotification(currentUserData.id, "friend_request", profileUserData.id);
      }
    } catch (err) { console.error(err); }
  };

  const handleDownload = async (url, filename) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename || 'hive-image.jpg';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Download failed", err);
      window.open(url, '_blank'); // Fallback
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 no-scrollbar">
      {/* Facebook-style Cover Section */}
      <div className={`relative w-full bg-gray-200 dark:bg-gray-950 ${showCoverMenu ? 'z-[100]' : 'z-0'}`}>
        {/* Blurred Background Layer */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <SafeImage
            src={tempCover ? tempCover.preview : getImgUrl(profileUserData.coverPhoto)}
            className="w-full h-full object-cover blur-3xl opacity-50 scale-110"
            fallback={CoverPic}
          />
          <div className="absolute inset-0 bg-gray-50/20 dark:bg-gray-950/40" />
        </div>

        {/* Centered Cover Container */}
        <div className="max-w-6xl mx-auto relative z-10 px-0 md:px-4">
          <div className="relative aspect-[2.7/1] w-full overflow-hidden md:rounded-b-2xl shadow-lg border-x border-b border-gray-200 dark:border-gray-800">
            <SafeImage
              src={tempCover ? tempCover.preview : getImgUrl(profileUserData.coverPhoto)}
              className="w-full h-full object-cover"
              fallback={CoverPic}
            />
            <div className="absolute inset-0 bg-black/5" />
          </div>
        </div>

      </div>

      {/* Profile Header - Higher z-index to sit on top of cover */}
      <div className={`max-w-6xl mx-auto px-4 md:px-8 relative ${showCoverMenu || showProfileMenu ? 'z-[100]' : 'z-40'}`}>
        {isOwner && (
          <div className="absolute bottom-full right-4 md:right-8 mb-4">
            <button
              onClick={() => setShowCoverMenu(!showCoverMenu)}
              className="flex items-center gap-2 p-2.5 md:px-4 md:py-2.5 bg-white/90 dark:bg-black/60 backdrop-blur-md text-gray-900 dark:text-white rounded-full md:rounded-xl cursor-pointer transition-all border border-gray-200 dark:border-white/10 shadow-lg text-xs font-bold active:scale-95 hover:bg-white dark:hover:bg-black/80"
            >
              <Camera size={16} />
              <span className="hidden md:inline">Edit cover</span>
            </button>

            {showCoverMenu && (
              <>
                <div className="fixed inset-0 z-0" onClick={() => setShowCoverMenu(false)} />
                <div className="absolute top-full right-0 mt-3 w-56 bg-white dark:bg-gray-900 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-gray-100 dark:border-gray-800 py-2 z-[110] animate-in fade-in slide-in-from-top-2">
                  <button
                    onClick={() => {
                      setViewingImage({ src: getImgUrl(profileUserData.coverPhoto) || CoverPic, title: "Cover Photo" });
                      setShowCoverMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    <Eye size={18} /> View Photo
                  </button>
                  <label className="w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors cursor-pointer">
                    <Upload size={18} /> Update Photo
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={(e) => {
                        handlePhotoSelect(e, 'cover');
                        setShowCoverMenu(false);
                      }}
                    />
                  </label>
                </div>
              </>
            )}
          </div>
        )}
        <div className="flex flex-col md:flex-row items-center md:items-end gap-4 md:gap-6 -mt-8 md:-mt-16 pb-8 border-b border-gray-200 dark:border-gray-800">
          {/* Avatar Container */}
          <div className="relative group">
            <div className="h-32 w-32 md:h-44 md:w-44 rounded-full bg-white dark:bg-gray-900 p-1 shadow-2xl relative overflow-hidden border-2 border-white dark:border-gray-900">
              <SafeImage
                src={getImgUrl(profileUserData.photo)}
                className="w-full h-full object-cover rounded-full"
                fallback={UserProfileIcon}
              />
              {isUserTrulyOnline(profileUserData) && (
                <div className="absolute bottom-6 right-6 w-5 h-5 bg-green-500 rounded-full border-[3px] border-white dark:border-gray-900 shadow-lg z-10" />
              )}
            </div>
            {isOwner && (
              <div className="absolute bottom-2 right-2 z-20">
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="w-10 h-10 bg-emerald-600 shadow-xl text-white rounded-full flex items-center justify-center cursor-pointer hover:bg-emerald-700 active:scale-90 transition-all border-2 border-white dark:border-gray-900"
                >
                  <Camera size={18} />
                </button>

                {showProfileMenu && (
                  <>
                    <div className="fixed inset-0 z-0" onClick={() => setShowProfileMenu(false)} />
                    <div className="absolute top-full -left-22 mt-3 w-52 bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-100 dark:border-gray-800 py-2 z-10 animate-in fade-in slide-in-from-top-2">
                      <button
                        onClick={() => {
                          setViewingImage({ src: getImgUrl(profileUserData.photo) || UserProfileIcon, title: "Profile Photo" });
                          setShowProfileMenu(false);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                      >
                        <Eye size={18} /> View Photo
                      </button>
                      <label className="w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors cursor-pointer">
                        <Upload size={18} /> Update Photo
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*"
                          onChange={(e) => {
                            handlePhotoSelect(e, 'profile');
                            setShowProfileMenu(false);
                          }}
                        />
                      </label>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* User Meta */}
          <div className="flex-1 text-center md:text-left pt-6 md:pt-12">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
              <h1 className="text-2xl md:text-4xl font-black text-gray-950 dark:text-white tracking-tight">
                {profileUserData.name}
              </h1>
              {profileUserData.isVerified && <ShieldCheck className="text-emerald-500 fill-emerald-500/10 shrink-0" size={24} />}
              {profileUserData.nickname && (
                <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-black rounded-lg   tracking-tighter">
                  @{profileUserData.nickname}
                </span>
              )}
            </div>
            <div className="flex flex-wrap justify-center md:justify-start gap-6">
              <Metric icon={Users} count={canSeeMetrics ? Object.keys(profileUserData.friends || {}).length : undefined} label="Friends" />
              <Metric icon={Grid} count={canSeeMetrics ? userPhotos.length : undefined} label="Photos" />
              <Metric icon={MapPin} label={profileUserData.location || "Earth"} />
            </div>
          </div>

          {/* User Actions */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            {!isOwner ? (
              <>
                {isFriend ? (
                  <div className="flex gap-2 flex-1 md:flex-none">
                    <button onClick={handleRedirectChat} disabled={isRedirectingChat} className="btn-primary px-6 flex-1">
                      {isRedirectingChat ? <Loader2 size={18} className="animate-spin" /> : <MessageSquare size={18} />}
                      <span>Message</span>
                    </button>
                    <button onClick={() => setShowUnfriendConfirm(true)} className="p-2.5 bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl hover:bg-red-500 hover:text-white transition-all group" title="Unfriend">
                      <UserMinus size={18} className="group-active:scale-90" />
                    </button>
                  </div>
                ) : isRequested ? (
                  <button className="btn-secondary px-6 opacity-60 cursor-not-allowed flex-1 md:flex-none">Request Sent</button>
                ) : hasIncoming ? (
                  <button onClick={() => handleConnection('accept')} className="btn-primary px-6 flex-1 md:flex-none">Confirm Request</button>
                ) : (
                  <button onClick={() => handleConnection('request')} className="btn-primary px-6 flex-1 md:flex-none">
                    <UserPlus size={18} /> Add Friend
                  </button>
                )}
                <button onClick={() => setShowShareModal(true)} className="btn-secondary p-2.5 hover:bg-emerald-500 hover:text-white transition-all"><Share2 size={18} /></button>
              </>
            ) : (
              <div className="flex gap-2 w-full md:w-auto">
                <button onClick={() => setIsEditModalOpen(true)} className="btn-primary px-6 flex-1 md:flex-none">
                  <Edit3 size={18} /> Edit Profile
                </button>
                <button onClick={() => setShowShareModal(true)} className="btn-secondary p-2.5 hover:bg-emerald-500 hover:text-white transition-all"><Share2 size={18} /></button>
                <button
                  onClick={() => setShowLogoutConfirm(true)}
                  className="btn-secondary p-2.5 md:hidden text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                  title="Log Out"
                >
                  <LogOut size={18} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Tabs - Aligned Width */}
        <div className="max-w-6xl mx-auto px-4 md:px-8 flex gap-8 border-b border-gray-200 dark:border-gray-800 overflow-x-auto pt-2">
          <Tab active={activeTab === 'about'} onClick={() => setActiveTab('about')} label="About" />
          <Tab active={activeTab === 'timeline'} onClick={() => setActiveTab('timeline')} label="Timeline" />
          <Tab active={activeTab === 'photos'} onClick={() => setActiveTab('photos')} label="Photos" />
          <Tab active={activeTab === 'friends'} onClick={() => setActiveTab('friends')} label="Friends" />
        </div>
      </div>

      {/* Content Area - Aligned Width */}
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Panel */}
          <div className={`space-y-6 ${activeTab === 'about' ? 'block lg:col-span-12 max-w-3xl mx-auto w-full' : 'hidden lg:block lg:col-span-4'}`}>
            <Panel title="About">
              <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed mb-6">
                {profileUserData.bio || "No bio information provided."}
              </p>
              <div className="space-y-4">
                <Item icon={Briefcase} label="Work" value={canSeeProfile ? profileUserData.workStatus : "Private"} />
                <Item icon={Heart} label="Relationship" value={canSeeProfile ? profileUserData.relationship : "Private"} />
                {canSeeProfile && <Item icon={Mail} label="Email" value={profileUserData.email} />}
                <Item icon={Calendar} label="Joined" value="2024" />
              </div>

              <div className="flex gap-3 mt-8 pt-6 border-t border-gray-100 dark:border-gray-800">
                <SocialBtn icon={Twitter} />
                <SocialBtn icon={Linkedin} />
                <SocialBtn icon={Github} />
              </div>
            </Panel>

            {canSeeProfile && (
              <Panel title="Recent Photos" action="View All" onAction={() => setActiveTab('photos')}>
                <div className="grid grid-cols-3 gap-2">
                  {userPhotos.slice(0, 9).map((img, i) => (
                    <div key={i} className="aspect-square rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-800 shadow-sm">
                      <SafeImage src={getImgUrl(img)} className="w-full h-full object-cover hover:opacity-90 transition-all cursor-pointer" />
                    </div>
                  ))}
                </div>
              </Panel>
            )}
          </div>

          {/* Right Feed */}
          <div className={`lg:col-span-8 ${activeTab === 'about' ? 'hidden' : 'block'}`}>
            {canSeeProfile ? (
              <div className="animate-fade-in">
                {activeTab === "timeline" && (
                  <div className="space-y-6">
                    {isOwner && (
                      <div className="premium-card p-6 mb-6 flex items-center gap-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-all border-dashed border-2" onClick={() => setIsPostPopupOpen(true)}>
                        <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800">
                          <SafeImage src={currentUserData?.photo} fallback={UserProfileIcon} className="w-full h-full object-cover" />
                        </div>
                        <span className="text-gray-400 font-medium">What's on your mind, {currentUserData?.name?.split(' ')[0]}?</span>
                        <div className="ml-auto w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                          <ImageIcon size={20} />
                        </div>
                      </div>
                    )}
                    <PostContainer currentUserData={currentUserData} users={users} type="Profile" profileId={profileUserData.id} />
                  </div>
                )}
                {activeTab === "photos" && (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {userPhotos.map((url, i) => (
                      <div key={i} className="aspect-square rounded-2xl overflow-hidden border border-gray-100 dark:border-gray-800 hover:shadow-xl transition-all group bg-white dark:bg-gray-900 shadow-sm relative">
                        <SafeImage src={getImgUrl(url)} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                      </div>
                    ))}
                    {userPhotos.length === 0 && (
                      <div className="col-span-full py-24 text-center bg-white dark:bg-gray-900 rounded-2xl border border-dashed border-gray-200 dark:border-gray-800">
                        <ImageIcon size={40} className="mx-auto text-gray-200 dark:text-gray-800 mb-4" />
                        <p className="text-sm font-bold text-gray-400">No photos shared yet.</p>
                      </div>
                    )}
                  </div>
                )}
                {activeTab === "friends" && <Contacts users={users} userId={profileUserData.id} currentUserId={currentUserData.id} />}
              </div>
            ) : (
              <div className="premium-card py-20 px-8 text-center bg-gray-50 dark:bg-gray-900 border-dashed">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 text-gray-400 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm">
                  <Lock size={32} />
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Private Profile</h3>
                <p className="text-gray-500 dark:text-gray-400 max-w-sm mx-auto mb-8 text-sm">This account is private. Add them as a friend to see their timeline and photos.</p>
                <button onClick={() => handleConnection('request')} className="btn-primary px-8">Add Friend</button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 w-full max-w-sm shadow-xl border border-gray-100 dark:border-gray-800 animate-scale-in">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-500/20 text-red-600 flex items-center justify-center mx-auto mb-4">
              <LogOut size={24} />
            </div>
            <h3 className="text-xl font-bold text-center text-gray-900 dark:text-white mb-2">Log out of Connect?</h3>
            <p className="text-center text-gray-500 text-sm mb-6">You can always log back in at any time.</p>
            <div className="flex flex-col gap-2">
              <button onClick={() => logout(setIsLoggedIn, navigate)} className="w-full py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold transition-colors">
                Yes, log out
              </button>
              <button onClick={() => setShowLogoutConfirm(false)} className="w-full py-3 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-900 dark:text-white font-bold transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {isEditModalOpen && (
        <div className="modal-overlay" onClick={() => setIsEditModalOpen(false)}>
          <div className="modal-content max-w-xl" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white pr-4">Edit Profile</h2>
              <button onClick={() => setIsEditModalOpen(false)} className="btn-ghost p-1.5"><X size={20} /></button>
            </div>

            <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-1">
              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <label className="text-xs font-bold text-gray-400   tracking-wider">Bio</label>
                  <button onClick={handleGenerateAI} disabled={isGeneratingBio} className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 hover:text-emerald-700 disabled:opacity-50">
                    {isGeneratingBio ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />} AI Writer
                  </button>
                </div>
                <textarea
                  value={editForm.bio}
                  onChange={e => setEditForm({ ...editForm, bio: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 text-sm focus:border-emerald-500 outline-none transition-all resize-none shadow-sm font-medium"
                  rows={3}
                  placeholder="Tell people about yourself..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <EditInput icon={User} label="Nickname" value={editForm.nickname} onChange={v => setEditForm({ ...editForm, nickname: v })} />
                <EditInput icon={Map} label="Location" value={editForm.location} onChange={v => setEditForm({ ...editForm, location: v })} />
                <EditInput icon={Briefcase} label="Work" value={editForm.workStatus} onChange={v => setEditForm({ ...editForm, workStatus: v })} />
                <EditInput icon={Heart} label="Relationship" value={editForm.relationship} onChange={v => setEditForm({ ...editForm, relationship: v })} />
              </div>

              <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 flex items-center justify-between">
                <div className="flex gap-4 items-center">
                  <div className={`p-2 rounded-lg ${editForm.isPrivate ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'}`}>
                    {editForm.isPrivate ? <Lock size={18} /> : <Globe size={18} />}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold">Private Profile</h4>
                    <p className="text-[11px] text-gray-400">Only friends can see your details</p>
                  </div>
                </div>
                <button
                  onClick={() => setEditForm({ ...editForm, isPrivate: !editForm.isPrivate })}
                  className={`w-12 h-6 rounded-full p-1 transition-all ${editForm.isPrivate ? 'bg-emerald-600' : 'bg-gray-300 dark:bg-gray-700'}`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full transition-transform ${editForm.isPrivate ? 'translate-x-6' : 'translate-x-0'} shadow-sm`} />
                </button>
              </div>
            </div>

            <button
              onClick={async () => {
                await updateDoc(doc(db, "userProfileData", currentUserData.id), editForm);
                setIsEditModalOpen(false);
              }}
              className="btn-primary w-full py-3 mt-6 shadow-emerald-soft"
            >
              Save Changes
            </button>
          </div>
        </div>
      )}

      {showUnfriendConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] p-8 w-full max-w-sm shadow-2xl border border-gray-100 dark:border-gray-800 animate-scale-in text-center">
            <div className="w-20 h-20 bg-red-100 dark:bg-red-500/20 text-red-600 flex items-center justify-center mx-auto mb-6 rounded-3xl">
              <UserMinus size={36} />
            </div>
            <h3 className="text-xl font-black text-gray-900 dark:text-white mb-2">Unfriend {profileUserData.name}?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 font-medium">Are you sure you want to remove this person from your friends list?</p>

            <div className="flex flex-col gap-3">
              <button
                onClick={async () => {
                  await unfriend(currentUserData.id, profileUserData.id);
                  setShowUnfriendConfirm(false);
                }}
                className="w-full py-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-2xl transition-all shadow-xl shadow-red-500/20 active:scale-95"
              >
                Yes, Unfriend
              </button>
              <button
                onClick={() => setShowUnfriendConfirm(false)}
                className="w-full py-4 bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 font-bold rounded-2xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-all active:scale-95"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in" onClick={() => setShowShareModal(false)}>
          <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] p-8 w-full max-w-sm shadow-2xl border border-gray-100 dark:border-gray-800 animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-gray-900 dark:text-white">Share Profile</h3>
              <button onClick={() => setShowShareModal(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"><X size={20} /></button>
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-800 flex items-center justify-between gap-3">
                <p className="text-xs font-bold text-gray-500 truncate flex-1">{window.location.href}</p>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href);
                    setCopySuccess(true);
                    setTimeout(() => setCopySuccess(false), 2000);
                  }}
                  className={`px-4 py-2 rounded-xl text-[10px] font-black   tracking-wider transition-all ${copySuccess ? 'bg-emerald-500 text-white' : 'bg-white dark:bg-gray-900 text-emerald-600 shadow-sm'}`}
                >
                  {copySuccess ? 'Copied!' : 'Copy'}
                </button>
              </div>

              <div className="grid grid-cols-4 gap-4 pt-2">
                {[
                  { icon: Twitter, color: 'bg-sky-500', label: 'Twitter' },
                  { icon: Github, color: 'bg-gray-800', label: 'Github' },
                  { icon: Linkedin, color: 'bg-blue-600', label: 'LinkedIn' },
                  { icon: Mail, color: 'bg-emerald-500', label: 'Email' }
                ].map((p, i) => (
                  <button key={i} className="flex flex-col items-center gap-2 group">
                    <div className={`w-12 h-12 ${p.color} text-white rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-all`}>
                      <p.icon size={20} />
                    </div>
                    <span className="text-[10px] font-bold text-gray-400   tracking-tighter">{p.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {viewingImage && (
        <div className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center p-4 animate-fade-in" onClick={() => setViewingImage(null)}>
          <button className="absolute top-6 right-6 p-3 text-white/50 hover:text-white transition-colors">
            <X size={32} />
          </button>
          <div className="max-w-5xl w-full max-h-[85vh] flex flex-col items-center gap-6" onClick={e => e.stopPropagation()}>
            <div className="w-full flex justify-between items-center px-4">
              <h3 className="text-white font-bold text-lg">{viewingImage.title}</h3>
              <button
                onClick={() => handleDownload(viewingImage.src, `${viewingImage.title.toLowerCase().replace(/\s/g, '-')}.jpg`)}
                className="text-emerald-500 font-bold hover:underline"
              >
                Download
              </button>
            </div>
            <img src={viewingImage.src} alt="Preview" className="max-w-full max-h-full object-contain rounded-xl shadow-2xl" />
          </div>
        </div>
      )}

      {cropConfig && (
        <ImageCropper
          image={cropConfig.image}
          aspect={cropConfig.aspect}
          cropShape={cropConfig.cropShape}
          title={`Crop ${cropConfig.type === 'cover' ? 'Cover' : 'Profile'} Photo`}
          onCropComplete={handleCropComplete}
          onCancel={() => setCropConfig(null)}
        />
      )}

      <Popup
        isOpen={isPostPopupOpen}
        onClose={() => setIsPostPopupOpen(false)}
        currentUserData={currentUserData}
      />
    </div>
  );
}

function Metric({ icon: Icon, count, label }) {
  return (
    <div className="flex items-center gap-2 group cursor-default">
      <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-400 group-hover:text-emerald-600 transition-colors">
        <Icon size={16} />
      </div>
      <div>
        <span className="text-xs font-semibold text-gray-400 transition-colors">{label}</span>
      </div>
    </div>
  );
}

function Tab({ active, onClick, label }) {
  return (
    <button
      onClick={onClick}
      className={`pb-4 pt-4 text-sm font-bold transition-all relative ${active ? 'text-emerald-600' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'}`}
    >
      {label}
      {active && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-600 rounded-full" />}
    </button>
  );
}

function Panel({ title, children, action, onAction }) {
  return (
    <div className="premium-card p-5">
      <div className="flex justify-between items-center mb-5">
        <h3 className="text-sm font-bold text-gray-900 dark:text-white">{title}</h3>
        {action && (
          <button onClick={onAction} className="text-xs font-semibold text-emerald-600 hover:underline">{action}</button>
        )}
      </div>
      {children}
    </div>
  );
}

function Item({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 group">
      <div className="w-9 h-9 rounded-lg bg-gray-50 dark:bg-gray-800 flex items-center justify-center text-gray-400 group-hover:text-emerald-600 transition-all">
        <Icon size={16} />
      </div>
      <div className="flex-1 overflow-hidden">
        <span className="block text-xs font-bold text-gray-400 leading-none mb-1">{label}</span>
        <span className="block text-sm text-gray-800 dark:text-gray-200 truncate">{value || 'Not provided'}</span>
      </div>
    </div>
  );
}

function SocialBtn({ icon: Icon }) {
  return (
    <button className="w-10 h-10 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 flex items-center justify-center text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-emerald-600 transition-all active:scale-95">
      <Icon size={18} />
    </button>
  );
}

function EditInput({ icon: Icon, label, value, onChange }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-bold text-gray-400 ml-1">{label}</label>
      <div className="relative group">
        <Icon size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-emerald-500 transition-colors" />
        <input
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 focus:border-emerald-500 rounded-xl p-3 pl-12 text-sm dark:text-white outline-none transition-all font-medium"
          placeholder={label}
        />
      </div>
    </div>
  );
}
