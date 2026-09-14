import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff, Maximize2, Minimize2, User, Loader2 } from 'lucide-react';
import { db } from '../../firebase';
import { 
  collection, doc, addDoc, onSnapshot, updateDoc, 
  setDoc, deleteDoc, getDoc, serverTimestamp, query, where
} from 'firebase/firestore';
import SafeImage from '../SafeImage';

const servers = {
  iceServers: [
    { urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] },
    { urls: ['stun:stun3.l.google.com:19302', 'stun:stun4.l.google.com:19302'] },
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun.services.mozilla.com'] },
  ],
  iceCandidatePoolSize: 20,
};

const CallInterface = ({ currentUserId, users }) => {
  const [callData, setCallData] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [callStatus, setCallStatus] = useState('idle'); 
  const [callType, setCallType] = useState('video');
  const [isImgLoaded, setIsImgLoaded] = useState(false);

  const pc = useRef(null);
  const localVideoRef = useRef();
  const remoteVideoRef = useRef();
  const unsubscribes = useRef([]);

  const cleanupSignal = () => {
    unsubscribes.current.forEach(unsub => unsub());
    unsubscribes.current = [];
  };

  const getPC = () => {
    if (!pc.current) {
      pc.current = new RTCPeerConnection(servers);
      pc.current.ontrack = (event) => {
        if (event.streams && event.streams[0]) {
          setRemoteStream(event.streams[0]);
          if (remoteVideoRef.current) remoteVideoRef.current.srcObject = event.streams[0];
        }
      };
      // Log connection state for debugging
      pc.current.onconnectionstatechange = () => {
        console.log("WebRTC State:", pc.current?.connectionState);
      };
    }
    return pc.current;
  };

  useEffect(() => {
    if (!currentUserId) return;
    
    const unsubscribe = onSnapshot(collection(db, 'calls'), (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        const data = change.doc.data();
        if (change.type === 'added' && data.receiverId === currentUserId && data.status === 'ringing') {
          setCallData({ id: change.doc.id, ...data });
          setCallStatus('ringing');
          setCallType(data.type);
        }
        if (change.type === 'modified' && (callData?.id === change.doc.id || data.callerId === currentUserId)) {
           if (data.status === 'ended') endCall();
           if (data.status === 'ongoing' && (callStatus === 'calling' || callStatus === 'ringing')) {
              setCallStatus('ongoing');
           }
        }
      });
    });

    return () => {
      unsubscribe();
      cleanupSignal();
      if (pc.current) {
        pc.current.close();
        pc.current = null;
      }
    };
  }, [currentUserId, callData?.id, callStatus]);

  const startCall = async (targetUserId, type = 'video') => {
    setCallType(type);
    setCallStatus('calling');
    cleanupSignal();
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: type === 'video' ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false,
        audio: { echoCancellation: true, noiseSuppression: true }
      });
      setLocalStream(stream);
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      const peer = getPC();
      stream.getTracks().forEach((track) => peer.addTrack(track, stream));

      const callDoc = doc(collection(db, 'calls'));
      const offerCandidates = collection(callDoc, 'offerCandidates');
      const answerCandidates = collection(callDoc, 'answerCandidates');

      peer.onicecandidate = (event) => {
        event.candidate && addDoc(offerCandidates, event.candidate.toJSON());
      };

      const offerDescription = await peer.createOffer();
      await peer.setLocalDescription(offerDescription);

      await setDoc(callDoc, { 
        offer: { sdp: offerDescription.sdp, type: offerDescription.type },
        callerId: currentUserId, receiverId: targetUserId, status: 'ringing', type, createdAt: serverTimestamp() 
      });
      setCallData({ id: callDoc.id, callerId: currentUserId, receiverId: targetUserId });

      const iceQueue = [];
      unsubscribes.current.push(onSnapshot(callDoc, (snapshot) => {
        const data = snapshot.data();
        if (data?.answer && !peer.remoteDescription) {
          const answerDescription = new RTCSessionDescription(data.answer);
          peer.setRemoteDescription(answerDescription)
            .then(() => {
              console.log("Caller: Remote Description Set");
              setCallStatus('ongoing');
              while (iceQueue.length > 0) {
                const candidate = iceQueue.shift();
                peer.addIceCandidate(candidate).catch(e => console.warn("ICE delayed sync error", e));
              }
            })
            .catch(err => console.error("Caller: Failed to set remote description", err));
        }
        if (data?.status === 'ongoing' && callStatus === 'calling') {
           setCallStatus('ongoing');
        }
      }));

      unsubscribes.current.push(onSnapshot(answerCandidates, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const candidate = new RTCIceCandidate(change.doc.data());
            if (peer.remoteDescription && peer.remoteDescription.type) {
              peer.addIceCandidate(candidate).catch(e => console.warn("ICE candidate error", e));
            } else {
              iceQueue.push(candidate);
            }
          }
        });
      }));
    } catch (err) {
      console.error("Call Initiation Failure:", err);
      setCallStatus('idle');
    }
  };

  const answerCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: callType === 'video' ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false,
        audio: { echoCancellation: true, noiseSuppression: true }
      });
      setLocalStream(stream);
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      const peer = getPC();
      stream.getTracks().forEach((track) => peer.addTrack(track, stream));

      const callDoc = doc(db, 'calls', callData.id);
      const answerCandidates = collection(callDoc, 'answerCandidates');
      const offerCandidates = collection(callDoc, 'offerCandidates');

      peer.onicecandidate = (event) => {
        event.candidate && addDoc(answerCandidates, event.candidate.toJSON());
      };

      const callDataSnapshot = await getDoc(callDoc);
      const offerDescription = callDataSnapshot.data().offer;
      
      const iceQueue = [];
      await peer.setRemoteDescription(new RTCSessionDescription(offerDescription));
      const answerDescription = await peer.createAnswer();
      await peer.setLocalDescription(answerDescription);

      await updateDoc(callDoc, { 
        answer: { type: answerDescription.type, sdp: answerDescription.sdp }, 
        status: 'ongoing' 
      });
      setCallStatus('ongoing');

      unsubscribes.current.push(onSnapshot(offerCandidates, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const candidate = new RTCIceCandidate(change.doc.data());
            if (peer.remoteDescription && peer.remoteDescription.type) {
              peer.addIceCandidate(candidate).catch(e => console.warn("ICE candidate error", e));
            } else {
              iceQueue.push(candidate);
            }
          }
        });
      }));
    } catch (err) {
      console.error("Call Answer Failure:", err);
      endCall();
    }
  };

  const endCall = async () => {
    if (callData?.id) {
      try { await updateDoc(doc(db, 'calls', callData.id), { status: 'ended' }); } catch(e){}
    }
    
    if (localStream) localStream.getTracks().forEach(track => track.stop());
    if (pc.current) {
      pc.current.close();
      pc.current = null;
    }
    
    cleanupSignal();
    setLocalStream(null);
    setRemoteStream(null);
    setCallData(null);
    setCallStatus('idle');
  };

  const toggleMute = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach(track => track.enabled = !track.enabled);
      setIsMuted(!isMuted);
    }
  };

  const toggleCamera = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach(track => track.enabled = !track.enabled);
      setIsCameraOff(!isCameraOff);
    }
  };

  window.startHiveCall = startCall;

  if (callStatus === 'idle') return null;

  const otherUser = users.find(u => u.id === (callStatus === 'ringing' || callStatus === 'ongoing' ? (callData?.callerId === currentUserId ? callData?.receiverId : callData?.callerId) : callData?.receiverId));

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[1000] bg-gray-900 flex flex-col items-center justify-center p-4 md:p-10"
      >
        <div className="absolute inset-0 overflow-hidden opacity-30 pointer-events-none">
          <SafeImage src={otherUser?.photo} className="w-full h-full object-cover blur-[100px] scale-150" />
        </div>

        <div className="relative w-full max-w-5xl h-full flex flex-col gap-6">
          <div className="flex-1 relative bg-gray-950 rounded-[2.5rem] overflow-hidden shadow-2xl border border-white/5">
            <video 
              ref={remoteVideoRef} 
              autoPlay 
              playsInline 
              className={`w-full h-full object-cover ${callType === 'audio' ? 'hidden' : 'block'}`} 
            />

            {callType === 'video' ? (
              <>
                {(!remoteStream || (remoteStream.getVideoTracks().length > 0 && !remoteStream.getVideoTracks()[0].enabled)) && (
                   <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/40 backdrop-blur-md">
                      <div className="w-32 h-32 rounded-full border-4 border-emerald-500/30 p-1 mb-6 relative overflow-hidden">
                        {!isImgLoaded && (
                          <div className="absolute inset-0 bg-gray-800 animate-pulse rounded-full" />
                        )}
                        <SafeImage 
                          src={otherUser?.photo} 
                          onLoad={() => setIsImgLoaded(true)}
                          className={`w-full h-full rounded-full object-cover transition-opacity duration-500 ${isImgLoaded ? 'opacity-100' : 'opacity-0'}`} 
                        />
                      </div>
                      <h2 className="text-2xl font-bold text-white mb-2">{otherUser?.name}</h2>
                      <p className="text-emerald-500 font-bold text-xs uppercase tracking-widest">{callStatus === 'ringing' ? 'Incoming Video Call...' : callStatus === 'calling' ? 'Calling...' : 'Camera Off'}</p>
                   </div>
                )}
              </>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 2, repeat: Infinity }} className="w-40 h-40 rounded-full bg-emerald-500/10 flex items-center justify-center mb-8 border border-emerald-500/20 relative overflow-hidden">
                    {!isImgLoaded && (
                      <div className="absolute inset-0 bg-gray-800 animate-pulse rounded-full" />
                    )}
                    <div className="w-32 h-32 rounded-full p-1 border-2 border-emerald-500 shadow-xl shadow-emerald-500/20">
                      <SafeImage 
                        src={otherUser?.photo} 
                        onLoad={() => setIsImgLoaded(true)}
                        className={`w-full h-full rounded-full object-cover transition-opacity duration-500 ${isImgLoaded ? 'opacity-100' : 'opacity-0'}`} 
                      />
                    </div>
                  </motion.div>
                  <h2 className="text-3xl font-black text-white mb-2 tracking-tight">{otherUser?.name}</h2>
                  <p className="text-emerald-500 font-bold text-sm uppercase tracking-[0.3em]">{callStatus === 'ongoing' ? 'Ongoing Call' : 'Ringing...'}</p>
              </div>
            )}

            {callType === 'video' && (
              <motion.div drag dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }} className="absolute bottom-6 right-6 w-32 h-48 md:w-48 md:h-64 bg-gray-800 rounded-2xl overflow-hidden shadow-2xl border-2 border-white/10 z-10 cursor-move">
                <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                {isCameraOff && <div className="absolute inset-0 flex items-center justify-center bg-gray-900"><VideoOff className="text-gray-600" /></div>}
              </motion.div>
            )}
          </div>

          <div className="h-24 flex items-center justify-center gap-4 md:gap-8">
            {callStatus === 'ringing' ? (
              <div className="flex gap-10 items-center">
                <button onClick={endCall} className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center text-white shadow-xl shadow-red-500/20 transition-all"><PhoneOff size={28} /></button>
                <button onClick={answerCall} className="w-20 h-20 rounded-full bg-emerald-500 hover:bg-emerald-600 flex items-center justify-center text-white shadow-xl shadow-emerald-500/40 animate-pulse transition-all"><Phone size={32} /></button>
              </div>
            ) : (
              <>
                <button onClick={toggleMute} className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${isMuted ? 'bg-red-500 text-white' : 'bg-gray-800 text-white hover:bg-gray-700'}`}>{isMuted ? <MicOff size={24} /> : <Mic size={24} />}</button>
                {callType === 'video' && <button onClick={toggleCamera} className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${isCameraOff ? 'bg-red-500 text-white' : 'bg-gray-800 text-white hover:bg-gray-700'}`}>{isCameraOff ? <VideoOff size={24} /> : <Video size={24} />}</button>}
                <button onClick={endCall} className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center text-white shadow-xl shadow-red-500/40 transition-all"><PhoneOff size={28} /></button>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default CallInterface;
