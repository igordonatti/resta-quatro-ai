'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { COLS, PLAYER_ONE, PLAYER_TWO, EMPTY, BoardState } from '@repo/engine';

// Tipagem do estado que recebemos do backend
interface GameSession {
  board: BoardState;
  currentPlayer: number;
  winner: number | null;
  isDraw: boolean;
  isAiGame: boolean;
  players: Record<string, number>;
}

export default function PlayRoom() {
  const params = useParams();
  const searchParams = useSearchParams();
  const roomId = params.roomId as string;
  const isAiRequest = searchParams.get('ai') === 'true';

  const [socket, setSocket] = useState<Socket | null>(null);
  const [playerId, setPlayerId] = useState<string>('');
  const [gameState, setGameState] = useState<GameSession | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // 1. Inicializa a Identidade do Jogador (Idempotência no Client)
  useEffect(() => {
    let storedId = localStorage.getItem('resta_quatro_player_id');
    if (!storedId) {
      storedId = Math.random().toString(36).substring(2, 10); // Gera um ID aleatório simples
      localStorage.setItem('resta_quatro_player_id', storedId);
    }
    setPlayerId(storedId);
  }, []);

  // 2. Gerencia a Conexão WebSocket
  useEffect(() => {
    if (!playerId || !roomId) return;

    // Assumindo que o NestJS vai rodar na porta 3001
    const newSocket = io('http://localhost:3004');
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Conectado ao servidor!');
      // Entra na sala enviando a intenção
      newSocket.emit('joinRoom', { roomId, playerId, playAgainstAi: isAiRequest });
    });

    // Escuta as atualizações de estado vindas da Fonte da Verdade
    newSocket.on('gameStateSync', (session: GameSession) => {
      setGameState(session);
      setErrorMessage(''); // Limpa erros anteriores
    });

    // Tratamento de Erros elegante (ex: "Não é seu turno")
    newSocket.on('error', (err: { message: string }) => {
      setErrorMessage(err.message);
      setTimeout(() => setErrorMessage(''), 3000); // Some após 3s
    });

    return () => {
      newSocket.disconnect();
    };
  }, [roomId, playerId, isAiRequest]);

  // 3. Envia a intenção de jogada
  const handlePlay = useCallback((colIndex: number) => {
    if (!socket || !gameState) return;
    if (gameState.winner !== null || gameState.isDraw) return;

    socket.emit('makeMove', { roomId, playerId, colIndex });
  }, [socket, gameState, roomId, playerId]);

  // UI Loaders
  if (!gameState || !playerId) {
    return <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">Conectando à sala...</div>;
  }

  // Descobre qual é o meu papel nesta partida
  const myRole = gameState.players[playerId];
  const isMyTurn = myRole === gameState.currentPlayer;
  const isSpectator = !myRole;

  // Helpers Visuais
  const getCellColor = (value: number) => {
    if (value === PLAYER_ONE) return 'bg-red-500';
    if (value === PLAYER_TWO) return 'bg-yellow-400';
    return 'bg-slate-800';
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 font-sans text-white">
      
      {/* HUD de Status */}
      <div className="mb-6 text-center">
        <h1 className="text-3xl font-bold mb-2">Sala: {roomId}</h1>
        
        {/* Identificação do Jogador */}
        <div className="mb-4">
          {isSpectator ? (
            <span className="px-4 py-1 bg-gray-600 rounded-full text-sm">Você é um Espectador 👀</span>
          ) : (
            <span className={`px-4 py-1 rounded-full text-sm font-bold text-slate-900 ${myRole === PLAYER_ONE ? 'bg-red-500' : 'bg-yellow-400'}`}>
              Você é o Jogador {myRole === PLAYER_ONE ? '1 (Vermelho)' : '2 (Amarelo)'}
            </span>
          )}
          {gameState.isAiGame && (
            <span className="ml-2 px-4 py-1 bg-purple-600 rounded-full text-sm font-bold">
              🤖 vs IA
            </span>
          )}
        </div>

        {/* Status do Jogo */}
        {gameState.winner === null && !gameState.isDraw && (
          <h2 className="text-xl">
            {isSpectator
              ? 'Partida em andamento...'
              : isMyTurn
                ? 'Sua vez de jogar!'
                : gameState.isAiGame
                  ? 'A IA está pensando...'
                  : 'Aguardando o oponente...'}
          </h2>
        )}

        {gameState.winner !== null && (
          <h2 className="text-3xl font-bold text-green-400 animate-bounce mt-4">
            Vitória do Jogador {gameState.winner === PLAYER_ONE ? '1' : '2'}!
          </h2>
        )}

        {/* Alertas de Erro (Ex: Não é seu turno) */}
        {errorMessage && (
          <div className="mt-4 px-4 py-2 bg-red-900/50 border border-red-500 text-red-200 rounded animate-pulse">
            {errorMessage}
          </div>
        )}
      </div>

      {/* Tabuleiro */}
      <div className={`bg-blue-600 p-4 rounded-xl shadow-2xl transition-opacity ${!isMyTurn && !isSpectator && !gameState.winner ? 'opacity-80' : 'opacity-100'}`}>
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}>
          {gameState.board.map((cellValue, index) => {
            const colIndex = index % COLS;
            return (
              <div 
                key={index}
                onClick={() => handlePlay(colIndex)}
                className={`w-12 h-12 md:w-16 md:h-16 bg-blue-700 rounded-full flex items-center justify-center overflow-hidden transition-transform ${isMyTurn && cellValue === EMPTY ? 'cursor-pointer hover:scale-105 active:scale-95' : 'cursor-not-allowed'}`}
              >
                <div className={`w-10 h-10 md:w-14 md:h-14 rounded-full shadow-inner ${getCellColor(cellValue)} transition-colors duration-300`} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}