export const ROWS = 6;
export const COLS = 7;
export const EMPTY = 0;
export const PLAYER_ONE = 1;
export const PLAYER_TWO = -1;

export type BoardState = number[];
export type GameStatus = {
  isGameOver: boolean;
  winner: number | null;
  isDraw: boolean;
};

export class ConnectFourEngine {
  static createEmptyBoard(): BoardState {
    return new Array(ROWS * COLS).fill(EMPTY);
  }

  static getValidMoves(board: BoardState): number[] {
    const validMoves: number[] = [];
    // CORREÇÃO: c < COLS (apenas colunas 0 a 6)
    for (let c = 0; c < COLS; c++) {
      if (board[c] === EMPTY) {
        validMoves.push(c);
      }
    }
    return validMoves;
  }

  static applyMove(board: BoardState, col: number, player: number): BoardState {
    const newBoard: BoardState = [...board];

    for (let r = ROWS - 1; r >= 0; r--) {
      const index = r * COLS + col;
      if (newBoard[index] === EMPTY) {
        newBoard[index] = player;
        return newBoard;
      }
    }

    throw new Error(`Jogada inválida: A coluna: ${col} já está cheia`);
  }

  static checkGameStatus(board: BoardState): GameStatus {
    const checkLine = (a: number, b: number, c: number, d: number) => {
      return (
        board[a] !== EMPTY &&
        board[a] === board[b] &&
        board[a] === board[c] &&
        board[a] === board[d]
      );
    };

    // 1. Horizontal (-)
    // CORREÇÃO: c < COLS - 3 para evitar wrap-around
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS - 3; c++) {
        const i = r * COLS + c;
        if (checkLine(i, i + 1, i + 2, i + 3)) {
          return { isGameOver: true, winner: board[i]!, isDraw: false };
        }
      }
    }

    // 2. Vertical (|)
    // CORREÇÃO: Limites corretos e pulo apenas de linha (+ COLS)
    for (let r = 0; r < ROWS - 3; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        if (checkLine(i, i + COLS, i + 2 * COLS, i + 3 * COLS)) {
          return { isGameOver: true, winner: board[i]!, isDraw: false };
        }
      }
    }

    // 3. Diagonal Principal (\)
    // CORREÇÃO: Bloco recriado com limites e matemática corretos
    for (let r = 0; r < ROWS - 3; r++) {
      for (let c = 0; c < COLS - 3; c++) {
        const i = r * COLS + c;
        if (checkLine(i, i + COLS + 1, i + 2 * COLS + 2, i + 3 * COLS + 3)) {
          return { isGameOver: true, winner: board[i]!, isDraw: false };
        }
      }
    }

    // 4. Diagonal Secundária (/)
    for (let r = 3; r < ROWS; r++) {
      for (let c = 0; c < COLS - 3; c++) {
        const i = r * COLS + c;
        if (checkLine(i, i - COLS + 1, i - 2 * COLS + 2, i - 3 * COLS + 3)) {
          return { isGameOver: true, winner: board[i]!, isDraw: false };
        }
      }
    }

    // 5. Verifica Empate
    if (this.getValidMoves(board).length === 0) {
      return { isGameOver: true, winner: null, isDraw: true };
    }

    return { isGameOver: false, winner: null, isDraw: false };
  }
}
