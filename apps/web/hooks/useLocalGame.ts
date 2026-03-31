import { useState, useCallback } from "react";
import {
  ConnectFourEngine,
  BoardState,
  PLAYER_ONE,
  PLAYER_TWO,
  // EMPTY,
} from "@repo/engine";

export function useLocalGame() {
  const [board, setBoard] = useState<BoardState>(
    ConnectFourEngine.createEmptyBoard(),
  );
  const [currentPlayer, setCurrentPlayer] = useState<number>(PLAYER_ONE);
  const [winner, setWinner] = useState<number | null>(null);
  const [isDraw, setIsDraw] = useState<boolean>(false);

  const handlePlay = useCallback(
    (colIndex: number) => {
      // Bloqueia jogadas se o jogo acabou
      if (winner !== null || isDraw) return;

      try {
        // O motor calcula o novo estado imutável
        const newBoard = ConnectFourEngine.applyMove(
          board,
          colIndex,
          currentPlayer,
        );
        setBoard(newBoard);

        // O motor checa se a jogada gerou vitória ou empate
        const status = ConnectFourEngine.checkGameStatus(newBoard);

        if (status.isGameOver) {
          setWinner(status.winner);
          setIsDraw(status.isDraw);
        } else {
          // Passa o turno
          setCurrentPlayer(
            currentPlayer === PLAYER_ONE ? PLAYER_TWO : PLAYER_ONE,
          );
        }
      } catch (error) {
        // O motor lança erro se a coluna estiver cheia
        console.warn("Coluna cheia, tente outra: ", error);
      }
    },
    [board, currentPlayer, winner, isDraw],
  );

  const resetGame = () => {
    setBoard(ConnectFourEngine.createEmptyBoard());
    setCurrentPlayer(PLAYER_ONE);
    setWinner(null);
    setIsDraw(false);
  };

  return { board, currentPlayer, winner, isDraw, handlePlay, resetGame };
}
