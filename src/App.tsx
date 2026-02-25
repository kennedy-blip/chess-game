import { ChessGame } from './components/ChessGame';

export function App() {
  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-extrabold text-slate-900 sm:text-5xl md:text-6xl tracking-tight">
            Grandmaster <span className="text-indigo-600">Chess</span>
          </h1>
          <p className="mt-3 max-w-md mx-auto text-base text-slate-500 sm:text-lg md:mt-5 md:text-xl md:max-w-3xl">
            A beautiful, fully functional chess game. Play against a friend or challenge the computer.
          </p>
        </div>
        
        <ChessGame />
        
        <footer className="mt-20 text-center text-slate-400 text-sm">
          <p>Built with React, Tailwind CSS, and Chess.js</p>
        </footer>
      </div>
    </div>
  );
}
