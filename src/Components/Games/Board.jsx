import React, { useState, useEffect } from "react";
import Square from "./Square";
import { RotateCcw, Trophy, User, Share2, X, Loader2, Target, Gamepad2 } from "lucide-react";
import { doc, updateDoc, increment } from "firebase/firestore";
import { db } from "../../firebase";
import { useNavigate } from "react-router-dom";
const victoryCard = "/tt-result.png";

export default function Board({ game, currentUserData, users }) {
  const navigate = useNavigate();
  const [squares, setSquares] = useState(Array(9).fill(null));
  const [check, setCheck] = useState(true);
  const [status, setStatus] = useState("Player X starts");
  const [won, setWon] = useState(false);
  const [draw, setDraw] = useState(false);

  const isMultiplayer = !!game;
  const winnerIndex = isMultiplayer ? game.winnerIndex : (won ? (won === "X" ? 0 : 1) : (draw ? "draw" : null));

  useEffect(() => {
    if (isMultiplayer && game?.board) {
      setSquares(game.board);
      setCheck(game.turnIndex === 0);
      setWon(game.winnerIndex !== null && game.winnerIndex !== "draw" ? (game.winnerIndex === 0 ? "X" : "O") : false);
      setDraw(game.winnerIndex === "draw");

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

    }
  }, [game, users, currentUserData.id]);

  useEffect(() => {
    if (!isMultiplayer) {
      let winner = winnerCalculation(squares);
      const player = check ? "X" : "O";
      if (winner !== null) {
        setStatus(`🎉 ${winner} wins!`);
        setWon(winner);
      } else if (!squares.includes(null)) {
        setStatus("🤝 It's a draw!");
        setDraw(true);
      } else {
        setStatus(`🟢 Player ${player}'s Turn`);
      }
    }
  }, [squares, draw, isMultiplayer, check]);

  const winnerCalculation = (sqs) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [0, 4, 8], [2, 4, 6],
      [1, 4, 7], [2, 5, 8],
    ];
    for (let i = 0; i < lines.length; i++) {
      const [a, b, c] = lines[i];
      if (sqs[a] && sqs[a] === sqs[b] && sqs[a] === sqs[c]) return sqs[a];
    }
    return null;
  };

  const handleUpdateScore = async (winnerId) => {
    if (!winnerId) return;
    try {
      await updateDoc(doc(db, "userProfileData", winnerId), {
        gameScore: increment(10)
      });
    } catch (err) {
      console.error(err);
    }
  };

  async function handleClick(i) {
    if (isMultiplayer) {
      if (game.winnerIndex !== null) return;
      const myIndex = game.players.indexOf(currentUserData.id);
      if (myIndex === -1 || myIndex !== game.turnIndex) return;
      if (game.board[i] !== null) return;

      const nextBoard = [...game.board];
      nextBoard[i] = myIndex === 0 ? "X" : "O";

      let winner = winnerCalculation(nextBoard);
      let isDraw = !winner && nextBoard.every(sq => sq !== null);

      let newWinnerIndex = null;
      let newStatus = "playing";

      if (winner) {
        newWinnerIndex = myIndex;
        newStatus = "completed";
        handleUpdateScore(currentUserData.id);
      } else if (isDraw) {
        newWinnerIndex = "draw";
        newStatus = "completed";
      }

      await updateDoc(doc(db, "games", game.id), {
        board: nextBoard,
        turnIndex: newWinnerIndex !== null ? game.turnIndex : (game.turnIndex === 0 ? 1 : 0),
        winnerIndex: newWinnerIndex,
        status: newStatus
      });

    } else {
      const next = squares.slice();
      if (squares[i] !== null || won || draw) return;
      if (check) {
        next[i] = "X";
        setStatus("Player O's turn");
      } else {
        next[i] = "O";
        setStatus("Player X's turn");
      }
      setCheck(!check);
      setSquares(next);

      let winner = winnerCalculation(next);
      if (winner) setWon(true);
      else if (next.every(sq => sq !== null)) setDraw(true);
    }
  }

  const resetGame = async () => {
    if (isMultiplayer) {
      if (game.status === 'invited') return;
      await updateDoc(doc(db, "games", game.id), {
        board: Array(9).fill(null),
        turnIndex: 0,
        winnerIndex: null,
        status: "playing"
      });
    } else {
      setSquares(Array(9).fill(null));
      setWon(false);
      setDraw(false);
      setCheck(true);
      setStatus("Player X's turn");
    }
  };

  const acceptChallenge = async () => {
    if (!game?.id) return;
    await updateDoc(doc(db, "games", game.id), { status: "playing" });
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
        postText: `🏆 CLASSIC DUEL WON! \n\nI just claimed victory in Tic-Tac-Toe against ${opponentMention}! \n\n📊 Match Stats:\n• My Rank: #${winnerRank} (${winnerData?.gameScore || 0} pts)\n• Opponent Rank: #${loserRank} (${loserData?.gameScore || 0} pts)\n\n#HiveGaming #TicTacToe #Victory #Ranked`,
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
    <div className="flex flex-col items-center justify-center animate-scale-in">
      <h2 className="text-2xl font-bold text-center text-zinc-900 dark:text-white mb-1">Tic-Tac-Toe</h2>
      <p className="text-center text-zinc-400 text-sm mb-6">Play with a friend</p>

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

      <div className="relative w-full aspect-square max-w-[300px]">
        {isMultiplayer && game?.status === 'invited' && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md rounded-2xl animate-fade-in border-2 border-cyan-500/20">
            <div className="p-3 bg-cyan-500/10 rounded-full mb-3">
              <Gamepad2 className="text-cyan-500 animate-pulse" size={24} />
            </div>
            {game.players[1] === currentUserData.id ? (
              <div className="text-center p-4">
                <h3 className="text-lg font-black mb-1">Challenge Received!</h3>
                <p className="text-[10px] text-zinc-500 mb-4 font-bold uppercase tracking-wider">Challenge from <span className="text-cyan-500">{users.find(u => u.id === game.players[0])?.name || 'Friend'}</span></p>
                <div className="flex gap-2">
                  <button onClick={declineChallenge} className="btn-secondary py-1.5 px-4 text-xs">Decline</button>
                  <button onClick={acceptChallenge} className="btn-primary py-1.5 px-5 text-xs">Accept</button>
                </div>
              </div>
            ) : (
              <div className="text-center p-4">
                <h3 className="text-lg font-black mb-1 text-zinc-400">Waiting...</h3>
                <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider animate-pulse">Waiting for <span className="text-zinc-700 dark:text-zinc-200">{users.find(u => u.id === game.players[1])?.name || 'Friend'}</span></p>
              </div>
            )}
          </div>
        )}

        <div className={`grid grid-cols-3 gap-3 p-4 bg-zinc-200 dark:bg-zinc-800/50 rounded-2xl shadow-inner border border-zinc-300 dark:border-zinc-700 w-full h-full transition-opacity duration-500 ${(isMultiplayer && game?.status !== 'playing') ? 'opacity-30 grayscale pointer-events-none' : ''}`}>
          {squares.map((value, i) => (
            <Square key={i} value={value} onSquarClick={() => handleClick(i)} won={won || draw} />
          ))}
        </div>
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
                (isMultiplayer && game?.players[winnerIndex] === currentUserData.id) || (!isMultiplayer && won) ? "VICTORY!" : "DEFEAT"}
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
