'use client';

import { useLocalGame } from '../../../hooks/useLocalGame';
import { COLS, PLAYER_ONE, PLAYER_TWO } from '@repo/engine';

export default function LocalGamePage() {
  const { board, currentPlayer, winner, isDraw, handlePlay, resetGame } = useLocalGame();

  const getCellColor = (value: number) => {
    if (value === PLAYER_ONE) return 'bg-red-500';
    if (value === PLAYER_TWO) return 'bg-yellow-400';
    return 'bg-slate-800';
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 font-sans text-white">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold mb-4">Resta Quatro AI</h1>
        <p className="text-slate-300 mb-4">Modo local: 1x1 no mesmo computador</p>

        {winner === null && !isDraw && (
          <h2 className="text-2xl">
            Turno:{' '}
            <span className={currentPlayer === PLAYER_ONE ? 'text-red-500' : 'text-yellow-400'}>
              {currentPlayer === PLAYER_ONE ? 'Jogador 1 (Vermelho)' : 'Jogador 2 (Amarelo)'}
            </span>
          </h2>
        )}

        {winner !== null && (
          <h2 className="text-3xl font-bold text-green-400 animate-bounce">
            Vitoria do Jogador {winner === PLAYER_ONE ? '1 (Vermelho)' : '2 (Amarelo)'}!
          </h2>
        )}

        {isDraw && <h2 className="text-3xl font-bold text-gray-400">Empate.</h2>}
      </div>

      <div className="bg-blue-600 p-4 rounded-xl shadow-2xl shadow-blue-900/50">
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}>
          {board.map((cellValue, index) => {
            const colIndex = index % COLS;
            return (
              <div
                key={index}
                onClick={() => handlePlay(colIndex)}
                className="w-12 h-12 md:w-16 md:h-16 bg-blue-700 rounded-full flex items-center justify-center cursor-pointer overflow-hidden transition-transform hover:scale-105 active:scale-95"
              >
                <div className={`w-10 h-10 md:w-14 md:h-14 rounded-full shadow-inner ${getCellColor(cellValue)} transition-colors duration-300`} />
              </div>
            );
          })}
        </div>
      </div>

      <button
        onClick={resetGame}
        className="mt-8 px-6 py-3 bg-slate-700 hover:bg-slate-600 rounded-lg font-semibold transition-colors"
      >
        Reiniciar partida
      </button>
    </div>
  );
}
