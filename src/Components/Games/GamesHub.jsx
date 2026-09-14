import React, { useState, useEffect } from "react";
import Board from "./Board";
import Connect4 from "./Connect4";
import UltimateBoard from "./UltimateBoard";
import { Gamepad2, ArrowLeft, Grip, Circle, Trophy, UserPlus, Play, Zap, Users } from "lucide-react";
import { db } from "../../firebase";
import { collection, query, where, onSnapshot, doc, getDoc, addDoc, serverTimestamp, updateDoc } from "firebase/firestore";
import { useParams, useNavigate } from "react-router-dom";
import SafeImage from "../SafeImage";
import UserProfileIcon from "../../images/up.svg";
import { createNotification, getImgUrl, isUserTrulyOnline } from "../FirebaseOperations";

const PLAYABLE_GAMES = [
  {
    id: "tictactoe",
    title: "Tic-Tac-Toe",
    description: "Classic 3x3 grid. Match 3 symbols horizontally, vertically, or diagonally.",
    rules: "Simple, fast, and competitive. Ideal for quick duels.",
    icon: Grip,
    color: "text-cyan-500",
    bg: "bg-cyan-500/10 dark:bg-cyan-400/10",
    component: Board
  },
  {
    id: "connect4",
    title: "Connect 4",
    description: "Vertical gravity game. Drop discs to connect 4 in a row.",
    rules: "Watch your opponent's columns! Strategic blocking is key.",
    icon: Circle,
    color: "text-amber-500",
    bg: "bg-amber-500/10 dark:bg-amber-400/10",
    component: Connect4
  },
  {
    id: "ultimate_tictactoe",
    title: "Ultimate TTT",
    description: "9x9 nested board. Win mini-boards to capture the giant grid.",
    rules: "Complex strategy: your move determines where the opponent plays next.",
    icon: Zap,
    color: "text-emerald-500",
    bg: "bg-emerald-500/10 dark:bg-emerald-400/10",
    component: UltimateBoard
  }
];

export default function GamesHub({ users = [], currentUserData }) {
  const { gameId } = useParams();
  const navigate = useNavigate();
  const [activeGame, setActiveGame] = useState(null); // The game doc if we are playing
  const [loading, setLoading] = useState(!!gameId);
  const [activeGameType, setActiveGameType] = useState(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteGameType, setInviteGameType] = useState(null);
  const [pendingChallenges, setPendingChallenges] = useState([]);
  const [activeMatches, setActiveMatches] = useState([]);

  // Users sorted by gameScore
  const leaderboardUsers = users
    .filter(u => (u.gameScore || 0) > 0)
    .sort((a, b) => (b.gameScore || 0) - (a.gameScore || 0))
    .slice(0, 10);

  // Listener for challenges & active matches
  useEffect(() => {
    if (!currentUserData?.id) return;
    const q = query(
      collection(db, "games"),
      where("players", "array-contains", currentUserData.id),
      where("status", "in", ["invited", "playing"])
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const allMatches = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));

      const challenges = allMatches.filter(g => g.status === 'invited' && g.players[0] !== currentUserData.id);
      const active = allMatches.filter(g => g.status === 'playing');

      setPendingChallenges(challenges);
      setActiveMatches(active);
    });
    return () => unsub();
  }, [currentUserData?.id]);

  useEffect(() => {
    if (!gameId) {
      setActiveGame(null);
      setActiveGameType(null);
      setLoading(false);
      return;
    }

    if (gameId === 'local') {
      setActiveGame(null);
      setActiveGameType(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsub = onSnapshot(doc(db, "games", gameId), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setActiveGame({ id: snapshot.id, ...data });
        setActiveGameType(data.type);
      } else {
        setActiveGame(null);
        setActiveGameType(null);
        navigate("/games", { replace: true });
      }
      setLoading(false);
    });

    return () => unsub();
  }, [gameId, navigate]);

  const handleInvitePlayer = async (friendId) => {
    if (!currentUserData?.id || !inviteGameType) return;
    try {
      // Cancel any existing 'invited' games sent by me
      // (Optional: for simplicity we just add new one)

      const gameRef = await addDoc(collection(db, "games"), {
        type: inviteGameType,
        status: "invited",
        players: [currentUserData.id, friendId],
        board: inviteGameType === "tictactoe" ? Array(9).fill(null) :
          inviteGameType === "ultimate_tictactoe" ? Array(81).fill(null) :
            Array(42).fill(null),
        sectorWins: inviteGameType === "ultimate_tictactoe" ? Array(9).fill(null) : null,
        nextSector: inviteGameType === "ultimate_tictactoe" ? -1 : null,
        turnIndex: 0,
        winnerId: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      await createNotification(
        friendId,
        "game_invite",
        currentUserData.id,
        currentUserData.name,
        currentUserData.photo,
        gameRef.id
      );

      setShowInviteModal(false);
      navigate(`/games/${gameRef.id}`);
    } catch (err) {
      console.error("error adding game", err);
    }
  };

  const handleChallengeAction = async (challengeId, action) => {
    try {
      if (action === 'accept') {
        // 1. Mark existing active games as 'left'
        const existingActive = pendingChallenges.filter(g => g.status === 'playing');
        for (const g of existingActive) {
          await updateDoc(doc(db, "games", g.id), { status: "left" });
        }

        // 2. Decline other pending challenges
        const otherPending = pendingChallenges.filter(g => g.id !== challengeId);
        for (const g of otherPending) {
          await updateDoc(doc(db, "games", g.id), { status: "declined" });
        }

        // 3. Accept the new one
        const snap = await getDoc(doc(db, "games", challengeId));
        const gData = snap.data();
        await updateDoc(doc(db, "games", challengeId), {
          status: "playing",
          board: gData.type === "tictactoe" ? Array(9).fill(null) :
            gData.type === "ultimate_tictactoe" ? Array(81).fill(null) :
              Array(42).fill(null),
          turnIndex: 0,
          winnerIndex: null,
          sectorWins: gData.type === "ultimate_tictactoe" ? Array(9).fill(null) : null,
          nextSector: gData.type === "ultimate_tictactoe" ? -1 : null,
        });
        navigate(`/games/${challengeId}`);
      } else {
        await updateDoc(doc(db, "games", challengeId), { status: "declined" });
      }
    } catch (err) { console.error(err); }
  };

  const handleLocalPlay = (gameType) => {
    navigate(`/games/local?type=${gameType}`);
  };

  const getFriendsList = () => {
    if (!currentUserData?.friends) return [];
    // Show all friends, online first
    return users
      .filter(u => currentUserData.friends[u.id] === true)
      .sort((a, b) => (isUserTrulyOnline(b) ? 1 : 0) - (isUserTrulyOnline(a) ? 1 : 0));
  };


  const isLocal = gameId === 'local';
  const queryParams = new URLSearchParams(window.location.search);
  const localType = queryParams.get('type');

  if (loading && !isLocal) return null;

  return (
    <div className="min-h-[calc(100vh-60px)] bg-zinc-50 dark:bg-zinc-950 transition-colors duration-300 p-4 md:p-8 flex flex-col items-center">
      {isLocal ? (
        <div className="w-full max-w-4xl mx-auto flex flex-col items-center mt-12 animate-fade-in">
          <button onClick={() => navigate('/games')} className="mb-8 btn-secondary flex items-center gap-2 px-6 mx-auto">
            <ArrowLeft size={16} /> Exit to Hub
          </button>
          <div className="card-surface p-3 sm:p-6 md:p-8 w-full shadow-2xl border-emerald-500/10">
            {(() => {
              const GameComp = PLAYABLE_GAMES.find(g => g.id === localType)?.component;
              if (GameComp) return <GameComp currentUserData={currentUserData} users={users} />;
              return (
                <div className="p-12 text-center">
                  <h2 className="text-xl font-bold mb-4 text-zinc-900 dark:text-white">Select a game mode</h2>
                  <p className="text-zinc-500 mb-6 text-sm">Please choose a game from the hub to start a local Game play.</p>
                  <button onClick={() => navigate('/games')} className="btn-primary px-8">Return to Hub</button>
                </div>
              );
            })()}
          </div>
        </div>
      ) : activeGameType ? (
        <div className="w-full max-w-4xl mx-auto flex flex-col items-center mt-12 animate-fade-in">
          <button onClick={() => navigate('/games')} className="mb-8 btn-secondary flex items-center gap-2 px-6 mx-auto">
            <ArrowLeft size={16} /> Exit to Hub
          </button>
          <div className="card-surface p-3 sm:p-6 md:p-8 w-full shadow-2xl border-emerald-500/10">
            {activeGameType === 'tictactoe' ? (
              <Board game={activeGame} currentUserData={currentUserData} users={users} />
            ) : activeGameType === 'ultimate_tictactoe' ? (
              <UltimateBoard game={activeGame} currentUserData={currentUserData} users={users} />
            ) : activeGameType === 'connect4' ? (
              <Connect4 game={activeGame} currentUserData={currentUserData} users={users} />
            ) : (
              <div className="p-12 text-center">
                <h2 className="text-xl font-bold mb-4 text-zinc-900 dark:text-white">Game mode not supported</h2>
                <button onClick={() => navigate('/games')} className="btn-primary px-8">Return to Hub</button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="w-full max-w-4xl mx-auto animate-scale-in">
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-zinc-100 dark:bg-zinc-800 mb-4 shadow-sm border border-zinc-200 dark:border-zinc-700">
              <Gamepad2 size={32} className="text-cyan-500 dark:text-cyan-400" />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-zinc-900 dark:text-white mb-3">Games Hub</h1>
            <p className="text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
              Play classic multiplayer games with your friends. Select a game to start playing.
            </p>
          </div>

          {/* Incoming Challenges */}
          {pendingChallenges.length > 0 && (
            <div className="mb-10 space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <Zap className="text-amber-500 animate-pulse" size={20} />
                <h2 className="text-sm font-bold tracking-widest text-zinc-400">Incoming Challenges</h2>
              </div>
              {pendingChallenges.map(challenge => {
                const opponent = users.find(u => u.id === challenge.players[0]);
                return (
                  <div key={challenge.id} className="premium-card p-4 flex items-center justify-between animate-bounce-subtle border-amber-500/20 bg-amber-500/5">
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <SafeImage src={getImgUrl(opponent?.photo)} className="w-12 h-12 rounded-full object-cover border-2 border-amber-400" fallback={UserProfileIcon} />
                        <div className="absolute -bottom-1 -right-1 bg-amber-500 text-white p-1 rounded-full"><Trophy size={10} /></div>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-zinc-900 dark:text-white">{opponent?.name || "Friend"} challenged you!</p>
                        <p className="text-[10px] font-black uppercase tracking-widest text-amber-600">{PLAYABLE_GAMES.find(g => g.id === challenge.type)?.title || "Game"}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleChallengeAction(challenge.id, 'decline')} className="btn-secondary py-2 px-4 text-xs">Decline</button>
                      <button onClick={() => handleChallengeAction(challenge.id, 'accept')} className="btn-primary py-2 px-4 text-xs">Accept & Play</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Leaderboard Banner */}
          <div className="mb-10 card-surface border-amber-200 dark:border-amber-900/50 p-6 overflow-hidden relative">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-400 via-orange-500 to-amber-400" />
            <div className="flex items-center gap-3 mb-6">
              <Trophy className="text-amber-500" size={24} />
              <h2 className="text-xl md:text-2xl font-bold text-zinc-900 dark:text-white">Top 10 Leaderboard</h2>
            </div>
            <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
              {leaderboardUsers.map((u, i) => (
                <div key={u.id} className="flex-shrink-0 flex flex-col items-center gap-2 group w-20">
                  <div className="relative cursor-pointer" onClick={() => navigate(`/profile/${u.id}`)}>
                    <SafeImage src={getImgUrl(u.photo)} fallback={UserProfileIcon} className="w-14 h-14 rounded-full object-cover border-2 border-zinc-100 dark:border-zinc-800 group-hover:border-amber-400 transition-colors shadow-sm" />
                    <div className="absolute -bottom-2 lg:-bottom-1 -right-1 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[10px] font-black w-6 h-6 flex items-center justify-center rounded-full border-2 border-zinc-50 dark:border-zinc-950">
                      #{i + 1}
                    </div>
                  </div>
                  <div className="text-center w-full cursor-pointer" onClick={() => navigate(`/profile/${u.id}`)}>
                    <p className="text-xs font-bold text-zinc-900 dark:text-white truncate hover:text-amber-600 transition-colors" title={u.name}>{u.name.split(' ')[0]}</p>
                    <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">{u.gameScore || 0} pts</p>
                  </div>
                </div>
              ))}
              {leaderboardUsers.length === 0 && (
                <p className="text-sm text-zinc-500">No scores yet. Start playing!</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
            {PLAYABLE_GAMES.map((game) => {
              const Icon = game.icon;
              return (
                <div
                  key={game.id}
                  className="card-surface p-6 hover:-translate-y-1 transition-all duration-300 group"
                >
                  <div className="flex flex-col sm:flex-row items-center gap-5 mb-6">
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${game.bg} transition-transform group-hover:scale-110 flex-shrink-0`}>
                      <Icon size={32} className={game.color} />
                    </div>
                    <div className="text-center sm:text-left">
                      <h3 className="text-xl font-bold text-zinc-900 dark:text-white mb-1 transition-colors">
                        {game.title}
                      </h3>
                      <p className="text-[10px] text-zinc-400 font-bold tracking-widest mb-2">
                        {game.description}
                      </p>
                      <p className="text-[9px] text-zinc-500 dark:text-zinc-500 italic leading-tight">
                        {game.rules}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    {(() => {
                      const existingMatch = activeMatches.find(m => m.type === game.id);
                      if (existingMatch) {
                        return (
                          <button
                            onClick={() => navigate(`/games/${existingMatch.id}`)}
                            className="w-full py-3 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl text-xs font-black tracking-widest transition-all shadow-lg shadow-cyan-600/20 flex items-center justify-center gap-2"
                          >
                            <Play size={14} /> Continue Match
                          </button>
                        );
                      }
                      return (
                        <button
                          onClick={() => {
                            setInviteGameType(game.id);
                            setShowInviteModal(true);
                          }}
                          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black tracking-widest transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
                        >
                          <Zap size={14} /> Challenge Friend
                        </button>
                      );
                    })()}
                    <button
                      onClick={() => handleLocalPlay(game.id)}
                      className="w-full py-3 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 rounded-xl text-xs font-black tracking-widest transition-all flex items-center justify-center gap-2"
                    >
                      <Users size={14} /> Local Game play
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showInviteModal && (
        <div className="modal-overlay" onClick={() => setShowInviteModal(false)}>
          <div className="modal-content animate-scale-in" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-4">Invite a Friend</h2>
            <div className="space-y-2 max-h-[60vh] overflow-y-auto no-scrollbar pr-1">
              {getFriendsList().length > 0 ? (
                getFriendsList().map(f => (
                  <div key={f.id} className="flex items-center justify-between p-3 rounded-xl border border-zinc-100 dark:border-zinc-800">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <SafeImage src={getImgUrl(f.photo)} fallback={UserProfileIcon} className="w-10 h-10 rounded-full object-cover" />
                        {isUserTrulyOnline(f) && <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-zinc-900" />}
                      </div>
                      <div>
                        <span className="font-bold text-sm text-zinc-900 dark:text-white block leading-none">{f.name}</span>
                        <span className="text-[10px] text-zinc-400">{isUserTrulyOnline(f) ? "Online" : "Offline"}</span>
                      </div>
                    </div>
                    <button onClick={() => handleInvitePlayer(f.id)} className="btn-primary text-xs py-1.5 px-3">
                      Invite
                    </button>
                  </div>
                ))
              ) : (
                <div className="text-center p-6 text-zinc-500 text-sm">
                  No friends found.<br />
                  Add some friends first!
                </div>
              )}
            </div>
            <button onClick={() => setShowInviteModal(false)} className="w-full mt-4 btn-secondary">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
