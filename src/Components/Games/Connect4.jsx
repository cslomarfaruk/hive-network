import { RotateCcw, Trophy, Minus, X, Gamepad2, Users, Target, Share2, Loader2 } from "lucide-react";
import { doc, updateDoc, increment } from "firebase/firestore";
import { db } from "../../firebase";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
const victoryCard = "/c4-result.png";

export default function Connect4({ game, currentUserData, users }) {
  // A board state is 6x7, we can store it as flat array or 1D in Firebase. 
  // Wait, if it's stored flat, it's 42 items. Let's adapt local state to flat or nested.
  // The multiplayer creates an array of 42 nulls.
  const [board, setBoard] = useState(Array(6).fill(null).map(() => Array(7).fill(null)));
  const [isRedNext, setIsRedNext] = useState(true);
  const [status, setStatus] = useState("Player Red's turn");
  const [won, setWon] = useState(false);
  const [draw, setDraw] = useState(false);

  const isMultiplayer = !!game;

  const navigate = useNavigate();

  useEffect(() => {
    if (isMultiplayer && game?.board) {
      if (game.winnerIndex === null) {
        setWon(false);
        setDraw(false);
      }

      if (game.board.length === 42) {
        const b2d = [];
        for (let r = 0; r < 6; r++) {
          b2d.push(game.board.slice(r * 7, (r + 1) * 7));
        }
        setBoard(b2d);
      }
      setIsRedNext(game.turnIndex === 0);

      const p1 = users.find(u => u.id === game.players[0]);
      const p2 = users.find(u => u.id === game.players[1]);
      const isMyTurn = game.turnIndex === game.players.indexOf(currentUserData.id);
      const isInviter = game.players[0] === currentUserData.id;
      const opponentData = users.find(u => u.id === (isInviter ? game.players[1] : game.players[0]));

      if (game.status === 'invited') {
        setStatus(isInviter ? `Waiting for ${opponentData?.name || 'opponent'}...` : `Challenge from ${opponentData?.name || 'Friend'}`);
      } else if (game.status === 'declined') {
        setStatus("Invitation declined.");
      } else if (game.status === 'left') {
        const leftByMe = game.leftBy === currentUserData.id;
        setStatus(leftByMe ? "You left the match." : `${opponentData?.name || 'Opponent'} has left.`);
      } else if (game.winnerIndex === 0) {
        setStatus(game.players[0] === currentUserData.id ? "🎉 You Won (Red)!" : `💀 ${p1?.name || 'P1'} Won (Red)`);
        setWon("Red");
      } else if (game.winnerIndex === 1) {
        setStatus(game.players[1] === currentUserData.id ? "🎉 You Won (Yellow)!" : `💀 ${p2?.name || 'P2'} Won (Yellow)`);
        setWon("Yellow");
      } else if (game.winnerIndex === "draw") {
        setStatus("🤝 It's a draw!");
        setDraw(true);
      } else {
        setStatus(isMyTurn ? "🟢 Your Turn" : `⏳ ${opponentData?.name || 'Opponent'}'s Turn`);
      }

    }
  }, [game, users, currentUserData.id, isMultiplayer]);

  useEffect(() => {
    if (!isMultiplayer) {
      let winner = checkWin(board);
      if (winner !== null) {
        setWon(winner);
        setStatus(`🎉 Player ${winner} wins!`);
      } else if (checkDraw(board)) {
        setDraw(true);
        setStatus("It's a draw!");
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board, isMultiplayer]);

  const checkWin = (b) => {
    const rows = 6;
    const cols = 7;
    // Check horizontal
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols - 3; c++) {
        if (b[r][c] && b[r][c] === b[r][c + 1] && b[r][c] === b[r][c + 2] && b[r][c] === b[r][c + 3]) return b[r][c];
      }
    }
    // Check vertical
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows - 3; r++) {
        if (b[r][c] && b[r][c] === b[r + 1][c] && b[r][c] === b[r + 2][c] && b[r][c] === b[r + 3][c]) return b[r][c];
      }
    }
    // Check diagonal
    for (let r = 0; r < rows - 3; r++) {
      for (let c = 0; c < cols - 3; c++) {
        if (b[r][c] && b[r][c] === b[r + 1][c + 1] && b[r][c] === b[r + 2][c + 2] && b[r][c] === b[r + 3][c + 3]) return b[r][c];
      }
    }
    // Check diagonal
    for (let r = 3; r < rows; r++) {
      for (let c = 0; c < cols - 3; c++) {
        if (b[r][c] && b[r][c] === b[r - 1][c + 1] && b[r][c] === b[r - 2][c + 2] && b[r][c] === b[r - 3][c + 3]) return b[r][c];
      }
    }
    return null;
  };

  const checkDraw = (b) => {
    for (let c = 0; c < 7; c++) {
      if (b[0][c] === null) return false;
    }
    return true;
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

  const handleClick = async (colIndex) => {
    if (isMultiplayer) {
      if (game.winnerIndex !== null) return;
      const myIndex = game.players.indexOf(currentUserData.id);
      if (myIndex === -1 || myIndex !== game.turnIndex) return;

      const newBoard = board.map(row => [...row]);
      let rowIndex = -1;
      for (let r = 5; r >= 0; r--) {
        if (newBoard[r][colIndex] === null) {
          rowIndex = r;
          break;
        }
      }
      if (rowIndex === -1) return;

      newBoard[rowIndex][colIndex] = myIndex === 0 ? "Red" : "Yellow";

      let winner = checkWin(newBoard);
      let drw = !winner && checkDraw(newBoard);

      let newWinnerIndex = null;
      let newStatus = "playing";

      if (winner) {
        newWinnerIndex = myIndex;
        newStatus = "completed";
        handleUpdateScore(currentUserData.id);
      } else if (drw) {
        newWinnerIndex = "draw";
        newStatus = "completed";
      }

      const flatBoard = newBoard.flat();

      await updateDoc(doc(db, "games", game.id), {
        board: flatBoard,
        turnIndex: newWinnerIndex !== null ? game.turnIndex : (game.turnIndex === 0 ? 1 : 0),
        winnerIndex: newWinnerIndex,
        status: newStatus
      });

    } else {
      if (won || draw) return;

      const newBoard = board.map(row => [...row]);
      let rowIndex = -1;
      for (let r = 5; r >= 0; r--) {
        if (newBoard[r][colIndex] === null) {
          rowIndex = r;
          break;
        }
      }

      if (rowIndex === -1) return;

      newBoard[rowIndex][colIndex] = isRedNext ? "Red" : "Yellow";
      setBoard(newBoard);
      setIsRedNext(!isRedNext);
      setStatus(`Player ${!isRedNext ? "Red" : "Yellow"}'s turn`);
    }
  };

  const acceptChallenge = async () => {
    if (!game?.id) return;
    await updateDoc(doc(db, "games", game.id), {
      status: "playing"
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

      // Update Firestore to prevent multiple shares
      await updateDoc(doc(db, "games", game.id), { postCreated: true });

      await addDoc(collection(db, "postContainer"), {
        uid: winnerId,
        name: winnerData?.name,
        photo: winnerData?.photo,
        postText: `🏆 MULTIPLAYER VICTORY! \n\nI just defeated ${opponentMention} in an intense match of Connect 4! \n\n📊 Match Stats:\n• My Rank: #${winnerRank} (${winnerData?.gameScore || 0} pts)\n• Opponent Rank: #${loserRank} (${loserData?.gameScore || 0} pts)\n\n#HiveGaming #Connect4 #Victory #Ranked`,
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

  const resetGame = async () => {
    if (isMultiplayer) {
      if (game.status === 'invited') return;
      await updateDoc(doc(db, "games", game.id), {
        board: Array(42).fill(null),
        turnIndex: 0,
        winnerIndex: null,
        status: "playing"
      });
    } else {
      setBoard(Array(6).fill(null).map(() => Array(7).fill(null)));
      setWon(false);
      setDraw(false);
      setIsRedNext(true);
      setStatus("Player Red's turn");
    }
  };

  return (
    <div className="flex flex-col items-center justify-center animate-scale-in">
      <h2 className="text-2xl font-bold text-center text-zinc-900 dark:text-white mb-1">Connect 4</h2>
      <p className="text-center text-zinc-400 text-sm mb-6">Play with a friend</p>

      {/* Status */}
      <div className="flex items-center justify-between w-full max-w-[340px] mb-6 px-2">
        <div className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-widest 
          ${won === 'Red' ? "text-red-500" : won === 'Yellow' ? "text-amber-500" : draw ? "text-zinc-500" : (isMultiplayer && game?.status === 'left') ? 'text-red-500' : "text-zinc-600 dark:text-zinc-400"}`}>
          {won ? <Trophy size={14} /> : (isMultiplayer && game?.status === 'invited') ? <Loader2 size={14} className="animate-spin" /> : <Target size={14} />}
          {status}
        </div>
        <div className="flex items-center gap-1">
          {isMultiplayer && (
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-red-500 hover:bg-red-500/10 transition-colors" onClick={leaveGame} title="Exit current match">
              <X size={14} />
              <span className="text-[10px] font-black uppercase">Leave</span>
            </button>
          )}
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-zinc-500 hover:bg-zinc-500/10 transition-colors" onClick={resetGame} title="Restart board">
            <RotateCcw size={14} />
            <span className="text-[10px] font-black uppercase">Reset</span>
          </button>
        </div>
      </div>

      {/* Board */}
      <div className="bg-blue-600 dark:bg-blue-700 p-3 md:p-6 rounded-2xl border-b-8 border-blue-800 dark:border-blue-900 w-full mx-auto relative overflow-hidden" style={{ maxWidth: 'min(100%, 65vh, 600px)' }}>
        {/* Subtle highlight for plastic look */}
        <div className="absolute inset-x-0 top-0 h-2 bg-white/20 rounded-t-xl" />

        <div className="grid grid-cols-7 gap-3 md:gap-4 relative z-10">
          {isMultiplayer && game?.status === 'invited' && (
            <div className="absolute inset-[-20px] z-50 flex flex-col items-center justify-center bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md rounded-2xl animate-fade-in border-2 border-blue-500/20">
              <div className="p-3 bg-blue-500/10 rounded-full mb-3">
                <Gamepad2 className="text-blue-500 animate-pulse" size={24} />
              </div>
              {game.players[1] === currentUserData.id ? (
                <div className="text-center p-4">
                  <h3 className="text-lg font-black mb-1">Challenge Received!</h3>
                  <p className="text-[10px] text-zinc-500 mb-4 font-bold uppercase tracking-wider">Connect 4 from <span className="text-blue-500">{users.find(u => u.id === game.players[0])?.name || 'Friend'}</span></p>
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

          <div className={`grid grid-cols-7 gap-1.5 sm:gap-2 md:gap-3 col-span-7 transition-opacity duration-500 ${isMultiplayer && game?.status !== 'playing' ? 'opacity-30 grayscale pointer-events-none' : ''}`}>
            {board.map((row, r) => (
              row.map((cell, c) => (
                <div key={`${r}-${c}`} className="relative w-full aspect-square">
                  <div className="absolute inset-0 rounded-full bg-zinc-900/40 dark:bg-zinc-950/60 shadow-[inset_0_4px_8px_rgba(0,0,0,0.4)]" />
                  <button
                    onClick={() => handleClick(c)}
                    className={`absolute inset-0 w-full h-full rounded-full transition-all duration-500 ease-bounce outline-none
                      ${!cell ? "hover:bg-white/10"
                        : cell === "Red" ? "bg-red-500 shadow-[inset_-3px_-3px_10px_rgba(0,0,0,0.3),_0_4px_6px_rgba(0,0,0,0.4)] border border-red-400"
                          : "bg-amber-400 shadow-[inset_-3px_-3px_10px_rgba(0,0,0,0.3),_0_4px_6px_rgba(0,0,0,0.4)] border border-amber-300"}
                      ${cell ? "animate-drop-in scale-100 opacity-100" : "scale-100 opacity-0 hover:opacity-100"}`}
                    disabled={(isMultiplayer && game?.status !== 'playing') || won || draw || cell !== null}
                  >
                    {cell && <div className="absolute top-[10%] left-[15%] w-1/3 h-1/4 bg-white/40 rounded-full rotate-[-45deg]" />}
                  </button>
                </div>
              ))
            ))}
          </div>
        </div>
      </div>

      {/* Victory/Draw Modal Overlay */}
      {(won || draw || (isMultiplayer && game?.winnerIndex !== null && game?.winnerIndex !== undefined)) && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-sm animate-fade-in">
          <div className="card-surface p-8 max-w-sm w-full text-center shadow-2xl border-blue-500/20 animate-scale-in">
            <div className="w-20 h-20 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
              {draw || (isMultiplayer && game?.winnerIndex === "draw") ? (
                <Target size={40} className="text-zinc-500" />
              ) : (
                <Trophy size={40} className="text-blue-500 animate-bounce" />
              )}
            </div>

            <h2 className="text-2xl font-black mb-2 text-zinc-900 dark:text-white">
              {draw || (isMultiplayer && game?.winnerIndex === "draw") ? "Fair Match!" :
                (isMultiplayer && game?.players[game.winnerIndex] === currentUserData.id) || (!isMultiplayer && won) ? "VICTORY!" : "DEFEAT"}
            </h2>

            <p className="text-zinc-500 dark:text-zinc-400 mb-8 font-medium">
              {status}
            </p>

            <div className="flex flex-col gap-3">
              {isMultiplayer && game?.winnerIndex !== "draw" && game?.players[game.winnerIndex] === currentUserData.id && (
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
