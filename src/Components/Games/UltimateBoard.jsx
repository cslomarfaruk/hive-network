import React, { useState, useEffect } from "react";
import { RotateCcw, Trophy, Target, Info, Zap, Share2, X, Loader2 } from "lucide-react";
import { doc, updateDoc, increment } from "firebase/firestore";
import { db } from "../../firebase";
import { useNavigate } from "react-router-dom";
const victoryCard = "/victory-uttt.png";

export default function UltimateBoard({ game, currentUserData, users }) {
  const navigate = useNavigate();
  const isMultiplayer = !!game;
  const [board, setBoard] = useState(game?.board || Array(81).fill(null));
  const [sectorWins, setSectorWins] = useState(game?.sectorWins || Array(9).fill(null));
  const [nextSector, setNextSector] = useState(game?.nextSector ?? -1);
  const [winnerIndex, setWinnerIndex] = useState(game?.winnerIndex ?? null);
  const [turnIndex, setTurnIndex] = useState(game?.turnIndex ?? 0);
  const [status, setStatus] = useState("Initializing...");

  useEffect(() => {
    if (isMultiplayer && game?.board) {
      setBoard(game.board);
      setSectorWins(game.sectorWins || Array(9).fill(null));
      setNextSector(game.nextSector ?? -1);
      setWinnerIndex(game.winnerIndex);
      setTurnIndex(game.turnIndex);

      const p1 = users.find(u => u.id === game.players[0]);
      const p2 = users.find(u => u.id === game.players[1]);
      const isMyTurn = game.turnIndex === game.players.indexOf(currentUserData.id);
      const opponent = game.players.find(id => id !== currentUserData.id);
      const opponentData = users.find(u => u.id === opponent);
      const isInviter = game.players[0] === currentUserData.id;

      const mySymbol = isInviter ? "X" : "O";
      const oppSymbol = isInviter ? "O" : "X";

      if (game.status === 'invited') {
        setStatus(isInviter ? `Waiting for ${opponentData?.name || 'opponent'}...` : `Challenge from ${opponentData?.name || 'Friend'}`);
      } else if (game.status === 'declined') {
        setStatus("Invitation declined.");
      } else if (game.status === 'left') {
        const leftByMe = game.leftBy === currentUserData.id;
        setStatus(leftByMe ? "You left the match." : `${opponentData?.name || 'Opponent'} has left.`);
      } else if (game.winnerIndex === 0) {
        setStatus(game.players[0] === currentUserData.id ? `🎉 You Won (${mySymbol})!` : `💀 ${p1?.name || 'P1'} Won (${oppSymbol})`);
      } else if (game.winnerIndex === 1) {
        setStatus(game.players[1] === currentUserData.id ? `🎉 You Won (${mySymbol})!` : `💀 ${p2?.name || 'P2'} Won (${oppSymbol})`);
      } else if (game.winnerIndex === "draw") {
        setStatus("🤝 It's a draw!");
      } else {
        setStatus(isMyTurn ? `🟢 Your Turn (${mySymbol})` : `⏳ ${opponentData?.name || 'Opponent'}'s Turn (${oppSymbol})`);
      }

    } else if (!isMultiplayer) {
      // Local Mode Status
      const player = turnIndex === 0 ? "X" : "O";
      if (winnerIndex === 0) setStatus("🎉 Player X Wins!");
      else if (winnerIndex === 1) setStatus("🎉 Player O Wins!");
      else if (winnerIndex === "draw") setStatus("🤝 Tactical Draw!");
      else setStatus(`🟢 Player ${player}'s Turn`);
    }
  }, [game, users, currentUserData.id, isMultiplayer, turnIndex, winnerIndex]);

  const calculateWinner = (sqs) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];
    for (let i = 0; i < lines.length; i++) {
      const [a, b, c] = lines[i];
      if (sqs[a] && sqs[a] === sqs[b] && sqs[a] === sqs[c]) return sqs[a];
    }
    return null;
  };

  const isSectorFull = (sIdx, currentBoard) => {
    for (let i = 0; i < 9; i++) {
      if (currentBoard[sIdx * 9 + i] === null) return false;
    }
    return true;
  };

  const handleUpdateScore = async (winnerId) => {
    if (!winnerId) return;
    try {
      await updateDoc(doc(db, "userProfileData", winnerId), {
        gameScore: increment(50) // More points for ultimate!
      });
    } catch (err) { console.error(err); }
  };

  const handleClick = async (sIdx, cIdx) => {
    const myIndex = isMultiplayer ? game.players.indexOf(currentUserData.id) : turnIndex;
    if (isMultiplayer && (myIndex === -1 || myIndex !== game.turnIndex)) return;
    if (isMultiplayer && game.status !== 'playing') return;
    if (winnerIndex !== null) return;

    // Check if move is in forced sector
    if (nextSector !== -1 && nextSector !== sIdx) return;

    const boardIndex = sIdx * 9 + cIdx;
    if (board[boardIndex] !== null || sectorWins[sIdx] !== null) return;

    const newBoard = [...board];
    newBoard[boardIndex] = turnIndex === 0 ? "X" : "O";

    const newSectorWins = [...sectorWins];
    // Check if this move wins the sector
    const sectorSquares = newBoard.slice(sIdx * 9, sIdx * 9 + 9);
    const sectorWinner = calculateWinner(sectorSquares);
    if (sectorWinner) {
      newSectorWins[sIdx] = sectorWinner;
    } else if (isSectorFull(sIdx, newBoard)) {
      newSectorWins[sIdx] = "draw";
    }

    // Determine next sector
    let nextS = cIdx;
    if (newSectorWins[nextS] !== null || isSectorFull(nextS, newBoard)) {
      nextS = -1; // Free move exception
    }

    // Check overall victory
    const overallWinner = calculateWinner(newSectorWins);
    let newWinnerIndex = null;
    let newStatus = "playing";

    if (overallWinner) {
      newWinnerIndex = turnIndex;
      newStatus = "completed";
      if (isMultiplayer) handleUpdateScore(currentUserData.id);
    } else if (newSectorWins.every(s => s !== null)) {
      newWinnerIndex = "draw";
      newStatus = "completed";
    }

    if (isMultiplayer) {
      await updateDoc(doc(db, "games", game.id), {
        board: newBoard,
        sectorWins: newSectorWins,
        nextSector: nextS,
        turnIndex: newWinnerIndex !== null ? game.turnIndex : (game.turnIndex === 0 ? 1 : 0),
        winnerIndex: newWinnerIndex,
        status: newStatus
      });
    } else {
      setBoard(newBoard);
      setSectorWins(newSectorWins);
      setNextSector(nextS);
      setTurnIndex(newWinnerIndex !== null ? turnIndex : (turnIndex === 0 ? 1 : 0));
      setWinnerIndex(newWinnerIndex);
    }
  };

  const resetGame = async () => {
    if (isMultiplayer) {
      if (game.status === 'invited') return;
      await updateDoc(doc(db, "games", game.id), {
        board: Array(81).fill(null),
        sectorWins: Array(9).fill(null),
        nextSector: -1,
        turnIndex: 0,
        winnerIndex: null,
        status: "playing"
      });
    } else {
      setBoard(Array(81).fill(null));
      setSectorWins(Array(9).fill(null));
      setNextSector(-1);
      setTurnIndex(0);
      setWinnerIndex(null);
    }
  };

  const acceptChallenge = async () => {
    if (!game?.id) return;
    await updateDoc(doc(db, "games", game.id), {
      status: "playing",
      board: Array(81).fill(null),
      sectorWins: Array(9).fill(null),
      nextSector: -1,
      turnIndex: 0,
      winnerIndex: null
    });
  };

  const declineChallenge = async () => {
    if (!game?.id) return;
    await updateDoc(doc(db, "games", game.id), { status: "declined" });
  };

  const leaveGame = async () => {
    if (!game?.id) return;
    await updateDoc(doc(db, "games", game.id), {
      status: "left",
      leftBy: currentUserData.id
    });
  };

  const shareResult = async () => {
    if (!isMultiplayer || !game || game.postCreated) return;
    const winnerIdx = game.winnerIndex;
    if (winnerIdx === null || game.players[winnerIdx] !== currentUserData.id) return;

    try {
      const loserIdx = winnerIdx === 0 ? 1 : 0;
      const winnerId = game.players[winnerIdx];
      const loserId = game.players[loserIdx];

      const winnerData = users.find(u => u.id === winnerId);
      const loserData = users.find(u => u.id === loserId);

      const getRank = (uid) => {
        const sorted = [...users].sort((a, b) => (b.gameScore || 0) - (a.gameScore || 0));
        return sorted.findIndex(u => u.id === uid) + 1;
      };

      const winnerRank = getRank(winnerId);
      const loserRank = getRank(loserId);
      
      const opponentMention = loserData ? `@${loserData.nickname || loserData.name.replace(/\s/g, '')}` : "an opponent";

      const { collection, addDoc, serverTimestamp } = await import("firebase/firestore");
      
      await updateDoc(doc(db, "games", game.id), { postCreated: true });

      await addDoc(collection(db, "postContainer"), {
        uid: winnerId,
        name: winnerData?.name,
        photo: winnerData?.photo,
        postText: `👑 ULTIMATE TACTICIAN! \n\nI just dominated the 9x9 grid in Ultimate Tic-Tac-Toe against ${opponentMention}! \n\n📊 Global Standings:\n• My Rank: #${winnerRank} (${winnerData?.gameScore || 0} pts)\n• Opponent Rank: #${loserRank} (${loserData?.gameScore || 0} pts)\n\n#HiveGaming #UltimateTTT #Victory #GrandMaster`,
        uploadTime: serverTimestamp(),
        like_count: 0,
        commentCount: 0,
        liked_users: [],
        isPublic: true,
        post_image: victoryCard
      });
      alert("Victory shared to your timeline!");
    } catch (err) { console.error("Share failed:", err); }
  };

  return (
    <div className="flex flex-col items-center animate-scale-in max-w-full">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-black text-zinc-900 dark:text-white flex items-center justify-center gap-2">
          Ultimate Tic-Tac-Toe
          <Zap size={20} className="text-emerald-500" />
        </h2>
        <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest mt-1">Strategic Overload</p>
      </div>

      <div className="flex items-center justify-between mb-6 w-full max-w-[340px] px-2">
        <div className={`flex items-center gap-2 text-xs font-black tracking-tight ${winnerIndex !== null ? "text-emerald-500" : (isMultiplayer && game?.status === 'left') ? 'text-red-500' : "text-zinc-600 dark:text-zinc-400"}`}>
          {winnerIndex !== null ? <Trophy size={14} /> : (isMultiplayer && game?.status === 'invited') ? <Loader2 size={14} className="animate-spin" /> : <Target size={14} />}
          {status}
        </div>
        <div className="flex items-center gap-1">
          {isMultiplayer && (
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-red-500 hover:bg-red-500/10 transition-colors" onClick={leaveGame} title="Exit current match">
              <X size={14} />
              <span className="text-[10px] font-black uppercase">Leave</span>
            </button>
          )}
          {(!isMultiplayer || (game?.status !== 'left' && game?.status !== 'declined' && game?.status !== 'invited')) && (
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-zinc-500 hover:bg-zinc-500/10 transition-colors" onClick={resetGame} title="Restart board">
              <RotateCcw size={14} />
              <span className="text-[10px] font-black uppercase">Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 9x9 Board */}
      <div className="relative w-full aspect-square mx-auto max-w-[340px] sm:max-w-[440px] md:max-w-[500px]">
        {isMultiplayer && game?.status === 'invited' && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/60 dark:bg-zinc-950/60 backdrop-blur-md rounded-2xl animate-fade-in border-2 border-amber-500/20">
            <div className="p-4 bg-amber-500/10 rounded-full mb-4">
              <Zap className="text-amber-500 animate-pulse" size={32} />
            </div>
            {game.players[1] === currentUserData.id ? (
              <div className="text-center p-6">
                <h3 className="text-xl font-black mb-2">Challenge Received!</h3>
                <p className="text-sm text-zinc-500 mb-6 font-medium">Challenge from <span className="text-amber-500 font-bold">{users.find(u => u.id === game.players[0])?.name || 'Friend'}</span></p>
                <div className="flex gap-3">
                  <button onClick={declineChallenge} className="btn-secondary px-6">Decline</button>
                  <button onClick={acceptChallenge} className="btn-primary px-8">Accept & Play</button>
                </div>
              </div>
            ) : (
              <div className="text-center p-6">
                <h3 className="text-xl font-black mb-2 text-zinc-400">Waiting for Response</h3>
                <p className="text-sm text-zinc-500 font-medium animate-pulse">Waiting for <span className="text-zinc-700 dark:text-zinc-200 font-bold">{users.find(u => u.id === game.players[1])?.name || 'Friend'}</span> to accept...</p>
              </div>
            )}
          </div>
        )}

        <div className={`grid grid-cols-3 gap-1.5 sm:gap-3 md:gap-4 p-1.5 sm:p-3 md:p-4 bg-zinc-200 dark:bg-zinc-800/50 rounded-2xl shadow-inner border border-zinc-300 dark:border-zinc-700 w-full h-full transition-opacity duration-500 ${isMultiplayer && game?.status !== 'playing' ? 'opacity-30 grayscale pointer-events-none' : ''}`}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(sIdx => {
            const isForced = nextSector === sIdx;
            const isWon = sectorWins[sIdx] !== null;
            const isAnyAllowed = nextSector === -1 && !isWon;

            return (
              <div
                key={sIdx}
                className={`relative grid grid-cols-3 gap-1 p-1 md:p-2 rounded-xl transition-all duration-500 
                ${isWon ? 'bg-zinc-100 dark:bg-zinc-900/50' : 'bg-white dark:bg-zinc-900'}
                ${isForced ? 'ring-4 ring-emerald-500 shadow-lg scale-[1.02] z-10' : 'ring-1 ring-zinc-100 dark:ring-zinc-800'}
                ${isAnyAllowed ? 'ring-2 ring-emerald-500/30' : ''}
              `}
              >
                {/* Sector Win Overlay */}
                {isWon && (
                  <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/40 dark:bg-zinc-900/40 backdrop-blur-[1px] rounded-xl animate-scale-in">
                    <span className={`text-4xl md:text-6xl font-black ${sectorWins[sIdx] === 'X' ? 'text-emerald-500' : sectorWins[sIdx] === 'O' ? 'text-amber-500' : 'text-zinc-400'}`}>
                      {sectorWins[sIdx] === "draw" ? "?" : sectorWins[sIdx]}
                    </span>
                  </div>
                )}

                {/* Mini Squares */}
                {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(cIdx => {
                  const val = board[sIdx * 9 + cIdx];
                  return (
                    <button
                      key={cIdx}
                      onClick={() => handleClick(sIdx, cIdx)}
                      disabled={isWon || winnerIndex !== null}
                      className={`w-full h-full rounded-md flex items-center justify-center text-sm md:text-lg font-bold transition-all
                      ${val === 'X' ? 'text-emerald-500' : val === 'O' ? 'text-amber-500' : 'text-transparent'}
                      ${!val && !isWon && (isForced || nextSector === -1) ? 'hover:bg-emerald-50 dark:hover:bg-emerald-500/10 cursor-pointer' : 'cursor-default'}
                      bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-700/50
                    `}
                    >
                      {val || "-"}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Instructions */}
      <div className="mt-8 p-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl border border-zinc-200 dark:border-zinc-800 max-w-[340px] w-full">
        <div className="flex items-center gap-2 mb-2 text-zinc-400">
          <Info size={14} />
          <span className="text-[10px] font-black uppercase tracking-widest">Rulebook</span>
        </div>
        <p className="text-[10px] text-zinc-500 leading-relaxed font-medium">
          Your move dictates which sector your opponent must play in. If you're sent to a conquered or full sector, you get a <span className="text-emerald-600 font-bold">Free Move</span>. Win three sectors in a row to win the game!
        </p>
      </div>

      {/* Victory/Draw Modal Overlay */}
      {winnerIndex !== null && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-sm animate-fade-in">
          <div className="card-surface p-8 max-w-sm w-full text-center shadow-2xl border-emerald-500/20 animate-scale-in">
            <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
              {winnerIndex === "draw" ? (
                <Target size={40} className="text-zinc-500" />
              ) : (
                <Trophy size={40} className="text-emerald-500 animate-bounce" />
              )}
            </div>

            <h2 className="text-2xl font-black mb-2 text-zinc-900 dark:text-white">
              {winnerIndex === "draw" ? "Fair Match!" :
                (isMultiplayer && game?.players[winnerIndex] === currentUserData.id) || (!isMultiplayer && winnerIndex !== null && winnerIndex !== "draw") ? "VICTORY!" : "DEFEAT"}
            </h2>

            <p className="text-zinc-500 dark:text-zinc-400 mb-8 font-medium">
              {status}
            </p>

            <div className="flex flex-col gap-3">
              {isMultiplayer && winnerIndex !== "draw" && game?.players[winnerIndex] === currentUserData.id && (
                <button 
                  onClick={shareResult} 
                  disabled={game?.postCreated}
                  className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition-all ${game?.postCreated ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-400 cursor-not-allowed" : "btn-primary"}`}
                >
                  <Share2 size={16} /> 
                  {game?.postCreated ? "Victory Shared" : "Share Victory"}
                </button>
              )}
              <button onClick={resetGame} className="w-full btn-secondary py-3">
                Play Again
              </button>
              <button onClick={() => navigate("/games")} className="w-full text-xs font-bold text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors py-2">
                Exit to Games Hub
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
