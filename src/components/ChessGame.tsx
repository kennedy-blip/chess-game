import React, { useState, useEffect } from 'react';
import { Chess, Square } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { Trophy, RotateCcw, ChevronLeft, User, Cpu, History as HistoryIcon, Swords } from 'lucide-react';

interface GameState {
  fen: string;
  turn: 'w' | 'b';
  isCheck: boolean;
  isCheckmate: boolean;
  isDraw: boolean;
  history: string[];
}

const ChessboardComponent = Chessboard as any;

export const ChessGame: React.FC = () => {
  const [game, setGame] = useState(new Chess());
  const [moveFrom, setMoveFrom] = useState<Square | null>(null);
  const [rightClickedSquares, setRightClickedSquares] = useState<Record<string, string | undefined>>({});
  const [optionSquares, setOptionSquares] = useState<Record<string, { background: string; borderRadius?: string }>>({});
  const [vsComputer, setVsComputer] = useState(false);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium'>('easy');

  const [gameState, setGameState] = useState<GameState>({
    fen: game.fen(),
    turn: 'w',
    isCheck: false,
    isCheckmate: false,
    isDraw: false,
    history: [],
  });

  function updateStatus(gameInstance: Chess) {
    setGameState({
      fen: gameInstance.fen(),
      turn: gameInstance.turn(),
      isCheck: gameInstance.inCheck(),
      isCheckmate: gameInstance.isCheckmate(),
      isDraw: gameInstance.isDraw(),
      history: gameInstance.history(),
    });
  }

  function makeAMove(move: string | { from: string; to: string; promotion?: string }) {
    try {
      const result = game.move(move);
      if (result) {
        setGame(new Chess(game.fen()));
        updateStatus(game);
        return result;
      }
    } catch (e) {
      return null;
    }
    return null;
  }

  function makeRandomMove() {
    const possibleMoves = game.moves();
    if (game.isGameOver() || possibleMoves.length === 0) return;
    const randomIndex = Math.floor(Math.random() * possibleMoves.length);
    makeAMove(possibleMoves[randomIndex]);
  }

  // Basic "smart" move for medium difficulty
  function makeBestMove() {
    const possibleMoves = game.moves({ verbose: true });
    if (game.isGameOver() || possibleMoves.length === 0) return;

    // Prioritize captures
    const captures = possibleMoves.filter(m => m.flags.includes('c'));
    if (captures.length > 0) {
      // Sort captures by value of captured piece if possible, but chess.js move verbose doesn't give captured piece value directly
      // Just take a random capture for "medium"
      makeAMove(captures[Math.floor(Math.random() * captures.length)]);
    } else {
      makeRandomMove();
    }
  }

  useEffect(() => {
    if (vsComputer && gameState.turn === 'b' && !gameState.isCheckmate && !gameState.isDraw) {
      const timer = setTimeout(() => {
        if (difficulty === 'easy') {
          makeRandomMove();
        } else {
          makeBestMove();
        }
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [vsComputer, gameState.turn, gameState.isCheckmate, gameState.isDraw, difficulty]);

  function onSquareClick(square: Square) {
    setRightClickedSquares({});

    function getMoveOptions(s: Square) {
      const moves = game.moves({
        square: s,
        verbose: true,
      });
      if (moves.length === 0) {
        setOptionSquares({});
        return false;
      }

      const newSquares: Record<string, { background: string; borderRadius?: string }> = {};
      moves.forEach((move) => {
        const targetPiece = game.get(move.to as Square);
        const sourcePiece = game.get(s);
        newSquares[move.to] = {
          background:
            targetPiece && sourcePiece && targetPiece.color !== sourcePiece.color
              ? 'radial-gradient(circle, rgba(0,0,0,.1) 85%, transparent 85%)'
              : 'radial-gradient(circle, rgba(0,0,0,.1) 25%, transparent 25%)',
          borderRadius: '50%',
        };
      });
      newSquares[s] = {
        background: 'rgba(255, 255, 0, 0.4)',
      };
      setOptionSquares(newSquares);
      return true;
    }

    if (!moveFrom) {
      const hasMoves = getMoveOptions(square);
      if (hasMoves) setMoveFrom(square);
      return;
    }

    const move = makeAMove({
      from: moveFrom,
      to: square,
      promotion: 'q',
    });

    if (move === null) {
      const hasMoves = getMoveOptions(square);
      if (hasMoves) setMoveFrom(square);
      else setMoveFrom(null);
      return;
    }

    setMoveFrom(null);
    setOptionSquares({});
  }

  function onPieceDrop(sourceSquare: Square, targetSquare: Square) {
    const move = makeAMove({
      from: sourceSquare,
      to: targetSquare,
      promotion: 'q',
    });

    if (move === null) return false;
    return true;
  }

  function onSquareRightClick(square: Square) {
    const colour = 'rgba(0, 0, 255, 0.4)';
    setRightClickedSquares({
      ...rightClickedSquares,
      [square]: rightClickedSquares[square] ? undefined : colour,
    });
  }

  function resetGame() {
    const newGame = new Chess();
    setGame(newGame);
    setMoveFrom(null);
    setOptionSquares({});
    setRightClickedSquares({});
    updateStatus(newGame);
  }

  function undoMove() {
    game.undo();
    if (vsComputer && game.turn() === 'b') {
        game.undo(); // Undo the computer's move too
    }
    setGame(new Chess(game.fen()));
    updateStatus(game);
  }

  return (
    <div className="flex flex-col lg:flex-row gap-8 items-start justify-center max-w-6xl mx-auto p-4 lg:p-8">
      {/* Board Section */}
      <div className="w-full lg:w-[600px] flex-shrink-0">
        <div className="bg-white rounded-xl shadow-2xl overflow-hidden border border-slate-200">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${gameState.turn === 'w' ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`} />
              <span className="font-semibold text-slate-700">
                {gameState.turn === 'w' ? "White's Turn" : "Black's Turn"}
              </span>
            </div>
            {gameState.isCheck && !gameState.isCheckmate && (
              <span className="px-3 py-1 bg-red-100 text-red-600 text-sm font-bold rounded-full animate-bounce">
                CHECK!
              </span>
            )}
            {gameState.isCheckmate && (
              <span className="px-3 py-1 bg-red-600 text-white text-sm font-bold rounded-full">
                CHECKMATE!
              </span>
            )}
          </div>
          
          <div className="relative aspect-square">
            <ChessboardComponent
              position={gameState.fen}
              onPieceDrop={onPieceDrop}
              onSquareClick={onSquareClick}
              onSquareRightClick={onSquareRightClick}
              customBoardStyle={{
                borderRadius: '4px',
                boxShadow: '0 2px 10px rgba(0, 0, 0, 0.1)',
              }}
              customDarkSquareStyle={{ backgroundColor: '#779556' }}
              customLightSquareStyle={{ backgroundColor: '#ebecd0' }}
              customSquareStyles={{
                ...optionSquares,
                ...rightClickedSquares,
              }}
              animationDuration={200}
            />
            
            {(gameState.isCheckmate || gameState.isDraw) && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/40 backdrop-blur-sm transition-all duration-500">
                <div className="bg-white p-8 rounded-2xl shadow-2xl text-center scale-110">
                  <Trophy className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
                  <h2 className="text-3xl font-bold text-slate-900 mb-2">
                    {gameState.isCheckmate ? 'Checkmate!' : 'Draw!'}
                  </h2>
                  <p className="text-slate-600 mb-6">
                    {gameState.isCheckmate 
                      ? `${gameState.turn === 'w' ? 'Black' : 'White'} wins the game!` 
                      : 'Game ended in a draw.'}
                  </p>
                  <button
                    onClick={resetGame}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-xl font-bold transition-all flex items-center gap-2 mx-auto"
                  >
                    <RotateCcw className="w-5 h-5" />
                    Play Again
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex gap-4">
          <button
            onClick={undoMove}
            disabled={gameState.history.length === 0}
            className="flex-1 flex items-center justify-center gap-2 bg-white hover:bg-slate-50 disabled:opacity-50 border border-slate-200 text-slate-700 py-3 rounded-xl font-semibold transition-all shadow-sm"
          >
            <ChevronLeft className="w-5 h-5" />
            Undo Move
          </button>
          <button
            onClick={resetGame}
            className="flex-1 flex items-center justify-center gap-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 py-3 rounded-xl font-semibold transition-all shadow-sm"
          >
            <RotateCcw className="w-5 h-5" />
            New Game
          </button>
        </div>
      </div>

      {/* Info Section */}
      <div className="flex-1 w-full space-y-6">
        {/* Opponent Selection */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Swords className="w-5 h-5 text-indigo-500" />
            Game Mode
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setVsComputer(false)}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                !vsComputer 
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700' 
                  : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
              }`}
            >
              <User className="w-6 h-6" />
              <span className="font-semibold text-sm">vs Local Human</span>
            </button>
            <button
              onClick={() => setVsComputer(true)}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                vsComputer 
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700' 
                  : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
              }`}
            >
              <Cpu className="w-6 h-6" />
              <span className="font-semibold text-sm">vs Computer</span>
            </button>
          </div>
          
          {vsComputer && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Difficulty</label>
              <div className="flex gap-2">
                {(['easy', 'medium'] as const).map((level) => (
                  <button
                    key={level}
                    onClick={() => setDifficulty(level)}
                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold capitalize transition-all ${
                      difficulty === level 
                        ? 'bg-slate-800 text-white' 
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Move History */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col max-h-[400px]">
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between sticky top-0">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <HistoryIcon className="w-4 h-4 text-indigo-500" />
              Move History
            </h3>
            <span className="text-xs font-medium text-slate-400">
              {Math.ceil(gameState.history.length / 2)} Rounds
            </span>
          </div>
          <div className="p-2 overflow-y-auto">
            {gameState.history.length === 0 ? (
              <div className="p-8 text-center text-slate-400 italic text-sm">
                No moves yet. Make your first move!
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1">
                {Array.from({ length: Math.ceil(gameState.history.length / 2) }).map((_, i) => (
                  <React.Fragment key={i}>
                    <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-50 border border-slate-100">
                      <span className="text-xs font-bold text-slate-300 w-4">{i + 1}.</span>
                      <span className="font-mono text-sm text-slate-700">{gameState.history[i * 2]}</span>
                    </div>
                    {gameState.history[i * 2 + 1] && (
                      <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-50 border border-slate-100">
                        <span className="text-xs font-bold text-slate-300 w-4"></span>
                        <span className="font-mono text-sm text-slate-700">{gameState.history[i * 2 + 1]}</span>
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        </div>
        
        {/* Captures / Status */}
        <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-6 rounded-xl shadow-lg text-white">
          <h4 className="font-bold mb-2">Game Summary</h4>
          <div className="space-y-2 text-indigo-50 text-sm">
            <div className="flex justify-between">
              <span>Status</span>
              <span className="font-bold">
                {gameState.isCheckmate ? 'Checkmate' : gameState.isDraw ? 'Draw' : 'Active'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Pieces on board</span>
              <span className="font-bold">
                {game.board().flat().filter(p => p !== null).length} / 32
              </span>
            </div>
            <div className="flex justify-between border-t border-white/20 pt-2 mt-2">
              <span>Last Move</span>
              <span className="font-mono font-bold">
                {gameState.history[gameState.history.length - 1] || 'None'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
