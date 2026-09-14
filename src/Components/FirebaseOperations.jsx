import {
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  signInWithEmailAndPassword,
} from "firebase/auth";
import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  doc,
  updateDoc,
  setDoc,
  deleteDoc,
  serverTimestamp,
  getDoc,
} from "firebase/firestore";
import { auth, db, cloudinaryConfig } from "../firebase";

const DEFAULT_USER_PHOTO = "https://shorturl.at/anuCW";

export const cloudinaryUpload = async (imageFile) => {
  if (!imageFile) return null;

  const formData = new FormData();
  formData.append("file", imageFile);
  formData.append("upload_preset", cloudinaryConfig.uploadPreset);

  try {
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudinaryConfig.cloudName}/auto/upload`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Hive Cloud Sync Leak:", errorData);
      return null;
    }

    const data = await response.json();
    return data.secure_url || null;
  } catch (error) {
    console.error("Hive Neural Uplink Failure:", error);
    return null;
  }
};

const provider = new GoogleAuthProvider();
const userRef = collection(db, "/userProfileData");

export const getImgUrl = (url) => {
  if (!url) return null;
  if (Array.isArray(url)) return url[0];
  if (typeof url === "string") {
    if (url.startsWith('["')) {
      try { return JSON.parse(url)[0]; } catch (e) { return url; }
    }
    // AdBlock Bypass Mapping for legacy posts
    if (url.includes("tictactoe_victory.png")) return "/tt-result.png";
    if (url.includes("connect4_victory.png")) return "/c4-result.png";
    if (url.includes("ultimate_victory.png") || url.includes("ut-result.png") || url.includes("uttt.png")) return "/victory-uttt.png";
    if (url.includes("logoHive.png")) return "/app-logo.png";
  }
  return url;
};

export const addUserData = async (data, uid) => {
  if (!uid) return;
  try {
    const userData = {
      name: data.name || "User",
      email: data.email,
      photo: data.photo || DEFAULT_USER_PHOTO,
      id: uid,
      createdAt: serverTimestamp(),
      lastSeen: serverTimestamp(),
      isOnline: true,
      bio: "",
      location: "",
      relationship: "Single",
      workStatus: "None",
      isPrivate: false,
      isVerified: false,
      friends: {},
      requested: {},
      friendRequest: {},
      coverPhoto: "",
      nickname: "",
    };
    // Use setDoc to ensure we don't accidentally overwrite if it exists elsewhere, 
    // but here it's for new users.
    await setDoc(doc(db, "userProfileData", uid), userData);
  } catch (error) {
    console.error("Neural Matrix Registration Failure:", error);
    throw error;
  }
};

export const createAccount = async ({
  Image,
  name,
  email,
  password,
  setIsLoggedIn,
  navigate,
}) => {
  try {
    // 1. Authenticate with Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // 2. Process Identification Artifact (Image)
    let photoLink = DEFAULT_USER_PHOTO;
    if (Image) {
      photoLink = await cloudinaryUpload(Image) || DEFAULT_USER_PHOTO;
    }

    // 3. Register in Database
    const data = {
      name: name || "User",
      email: email,
      photo: photoLink,
    };
    await addUserData(data, user.uid);
    
    if (setIsLoggedIn) setIsLoggedIn(true);
    navigate("/");
    return email;
  } catch (e) {
    console.error("Signup Denied:", e.message);
    // Standardize error messages for UI
    if (e.code === 'auth/email-already-in-use') throw new Error("This email is already registered.");
    if (e.code === 'auth/weak-password') throw new Error("Password too weak.");
    throw e;
  }
};

export const signInWithGoogle = async ({ navigate, setIsLoggedIn }) => {
  try {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;

    // Check if node exists in database
    const nodeDoc = await getDoc(doc(db, "userProfileData", user.uid));
    
    if (!nodeDoc.exists()) {
      const data = {
        name: user.displayName,
        email: user.email,
        photo: user.photoURL || DEFAULT_USER_PHOTO,
      };
      await addUserData(data, user.uid);
    } else {
      // Update last activity
      await updateDoc(doc(db, "userProfileData", user.uid), {
        lastSeen: serverTimestamp(),
        isOnline: true
      });
    }
    
    if (setIsLoggedIn) setIsLoggedIn(true);
    navigate("/");
    return user.email;
  } catch (error) {
    console.error("Google Sync Failure:", error.message);
    throw error;
  }
};

export const loginWithEmail = async ({ email, password, navigate, setIsLoggedIn }) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Check if profile exists, if not create a basic one
    const userDocRef = doc(db, "userProfileData", user.uid);
    const userDoc = await getDoc(userDocRef);
    
    if (!userDoc.exists()) {
      const data = {
        name: email.split('@')[0],
        email: email,
        photo: DEFAULT_USER_PHOTO,
      };
      await addUserData(data, user.uid);
    } else {
      await updateDoc(userDocRef, {
        lastSeen: serverTimestamp(),
        isOnline: true
      });
    }

    if (setIsLoggedIn) setIsLoggedIn(true);
    navigate("/");
    return email;
  } catch (e) {
    console.error("Authentication override failed:", e.message);
    if (e.code === 'auth/user-not-found' || e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential') {
      throw new Error("Invalid credentials. Authentication rejected.");
    }
    throw e;
  }
};

export const logout = async (setIsLoggedIn, navigate) => {
  console.log("FirebaseOperations: Logout function triggered.");
  try {
    const user = auth.currentUser;
    console.log("Current User:", user ? user.uid : "None");
    if (user) {
      // Attempt to update status, but don't let failure block logout
      try {
        await updateDoc(doc(db, "userProfileData", user.uid), { 
          isOnline: false, 
          lastSeen: serverTimestamp() 
        });
      } catch (e) {
        console.error("Failed to update online status during logout:", e);
      }
    }
    
    await signOut(auth);
    if (setIsLoggedIn) setIsLoggedIn(false);
    
    // Clear local storage if any
    localStorage.removeItem("hive-user"); 
    
    if (navigate) navigate("/login");
  } catch (err) {
    console.error("Critical logout failure:", err);
    // Force UI update even on error
    if (setIsLoggedIn) setIsLoggedIn(false);
    if (navigate) navigate("/login");
  }
};

export const imageUpload = async (Image, Type) => {
  try {
    const ImageLink = await cloudinaryUpload(Image);
    return ImageLink || null;
  } catch (err) {
    console.error("Artifact sync error:", err);
    return null;
  }
};

export const getOrCreateChat = async (userId1, userId2) => {
  try {
    // Order matters for deterministic ID
    const participants = [userId1, userId2].sort();
    const chatID = participants.join('_');
    
    const chatRef = doc(db, "chatList", chatID);
    const chatDoc = await getDoc(chatRef);
    
    if (chatDoc.exists()) return chatID;
    
    await setDoc(chatRef, {
      participants,
      isGroup: false,
      lastActivity: serverTimestamp(),
      createdAt: serverTimestamp(),
      unreadCount: { [userId1]: 0, [userId2]: 0 },
      lastRead: { [userId1]: serverTimestamp(), [userId2]: serverTimestamp() }
    });
    return chatID;
  } catch (err) {
    console.error("Neural Bridge Assembly Failure:", err);
    return null;
  }
};

export const createNotification = async (targetUserId, type, fromUserId, fromUserName, fromUserPhoto, postId = null, commentId = null) => {
  try {
    // Optional: Check if an unread notification of same type/user/post already exists to avoid spamming
    const notifRef = collection(db, `userProfileData/${targetUserId}/notifications`);
    const q = query(
      notifRef,
      where("type", "==", type),
      where("fromUserId", "==", fromUserId),
      where("postId", "==", postId),
      where("read", "==", false)
    );
    const existing = await getDocs(q);
    if (!existing.empty) return; // Already notified and they haven't seen it yet

    await addDoc(notifRef, {
      type,
      fromUserId,
      fromUserName,
      fromUserPhoto,
      postId,
      commentId,
      timestamp: serverTimestamp(),
      read: false
    });
  } catch (err) {
    console.error("Signal Broadcast Failure:", err);
  }
};

export const removeNotification = async (targetUserId, type, fromUserId, postId = null, commentId = null) => {
  try {
    const notifRef = collection(db, `userProfileData/${targetUserId}/notifications`);
    let q = query(
      notifRef,
      where("type", "==", type),
      where("fromUserId", "==", fromUserId)
    );
    if (postId) q = query(q, where("postId", "==", postId));
    if (commentId) q = query(q, where("commentId", "==", commentId));

    const snapshot = await getDocs(q);
    const deletePromises = snapshot.docs.map(d => deleteDoc(d.ref));
    await Promise.all(deletePromises);
  } catch (err) {
    console.error("Signal Suppression Failure:", err);
  }
};

export const unfriend = async (userId, targetUserId) => {
  const hostRef = doc(db, "userProfileData", userId);
  const targetRef = doc(db, "userProfileData", targetUserId);
  try {
    await updateDoc(hostRef, { [`friends.${targetUserId}`]: false });
    await updateDoc(targetRef, { [`friends.${userId}`]: false });
  } catch (err) {
    console.error("Neural Severance Failure:", err);
  }
};

export const addPhotoOrCover = async (userUid, type, newUrl) => {
  const userDocRef = doc(db, "userProfileData", userUid);
  try {
    await setDoc(userDocRef, { [type]: newUrl }, { merge: true });
  } catch (error) {
    console.error("Artifact Storage Failure:", error.message);
  }
};

export const isUserTrulyOnline = (user) => {
  if (!user) return false;
  // If explicitly offline
  if (user.isOnline === false) return false;
  if (!user.lastSeen) return false;
  
  try {
    const lastSeenDate = user.lastSeen.toDate ? user.lastSeen.toDate() : new Date(user.lastSeen);
    const now = new Date();
    const diffInMinutes = (now - lastSeenDate) / 1000 / 60;
    return diffInMinutes < 5; 
  } catch (e) {
    return user.isOnline;
  }
};
