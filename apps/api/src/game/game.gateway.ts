import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import {
  ConnectFourEngine,
  BoardState,
  PLAYER_ONE,
  PLAYER_TWO,
} from '@repo/engine';
import { AiService } from 'src/ai/ai.service';

// Agora usamos o 'playerId' (gerado no front) em vez do 'socket.id' volátil
interface GameSession {
  board: BoardState;
  currentPlayer: number;
  winner: number | null;
  isDraw: boolean;
  isAiGame: boolean;
  players: Record<string, number>; // Mapeia: playerId -> PLAYER_ONE ou PLAYER_TWO
}

@WebSocketGateway({ cors: { origin: '*' } })
export class GameGateway {
  @WebSocketServer()
  server: Server;

  private rooms: Map<string, GameSession> = new Map();

  // injecao de dependencia do cerebro da IA
  constructor(private readonly aiService: AiService) {}

  @SubscribeMessage('joinRoom')
  handleJoinRoom(
    // Recebemos o roomId (da URL) e o playerId (do localStorage do front)
    @MessageBody()
    data: { roomId: string; playerId: string; playAgainstAi?: boolean },
    @ConnectedSocket() client: Socket,
  ) {
    const { roomId, playerId, playAgainstAi } = data;
    client.join(roomId); // Insere a conexão do socket no canal do Socket.io

    if (!this.rooms.has(roomId)) {
      // CENÁRIO 1: A sala não existe. O primeiro a acessar a URL cria a sala.
      this.rooms.set(roomId, {
        board: ConnectFourEngine.createEmptyBoard(),
        currentPlayer: PLAYER_ONE,
        winner: null,
        isDraw: false,
        isAiGame: !!playAgainstAi,
        players: { [playerId]: PLAYER_ONE },
      });
      console.log(`Sala ${roomId} criada. Player 1: ${playerId}`);
    } else {
      const session = this.rooms.get(roomId)!;

      if (session.isAiGame) {
        client.emit('error', { message: 'Esta sala é um jogo contra a IA.' });
        return;
      }

      const registeredPlayers = Object.keys(session.players);

      // CENÁRIO 3 (Reconexão): O jogador deu F5, mas o ID dele já está na sala
      if (session.players[playerId]) {
        console.log(`Player ${playerId} reconectou na sala ${roomId}`);
      }
      // O jogador é novo e a sala tem vaga
      else if (registeredPlayers.length === 1) {
        session.players[playerId] = PLAYER_TWO;
        console.log(`Player 2: ${playerId} entrou na sala ${roomId}`);
      }
      // CENÁRIO 2: A sala já tem 2 pessoas e um terceiro tentou entrar
      else {
        client.emit('error', {
          message: 'A sala está cheia. Você está como espectador.',
        });
        // Ele continua no client.join(roomId), então receberá os updates visuais, mas não pode jogar.
      }
    }

    // Emite o estado para a sala
    this.server.to(roomId).emit('gameStateSync', this.rooms.get(roomId));
  }

  @SubscribeMessage('makeMove')
  async handleMakeMove(
    @MessageBody() data: { roomId: string; playerId: string; colIndex: number },
    @ConnectedSocket() client: Socket,
  ) {
    const session = this.rooms.get(data.roomId);
    if (!session || session.winner !== null || session.isDraw) return;

    const playerRole = session.players[data.playerId];

    // Valida se quem enviou a ação realmente é um dos 2 jogadores da sala
    if (!playerRole) {
      client.emit('error', { message: 'Espectadores não podem jogar.' });
      return;
    }

    // Valida se é o turno da pessoa
    if (playerRole !== session.currentPlayer) {
      client.emit('error', { message: 'Não é o seu turno!' });
      return;
    }

    try {
      // Step 1 & 2: Validate Data and Check for Match usando o motor
      session.board = ConnectFourEngine.applyMove(
        session.board,
        data.colIndex,
        session.currentPlayer,
      );

      const status = ConnectFourEngine.checkGameStatus(session.board);
      session.winner = status.winner;
      session.isDraw = status.isDraw;

      if (!status.isGameOver) {
        session.currentPlayer =
          session.currentPlayer === PLAYER_ONE ? PLAYER_TWO : PLAYER_ONE;
      }

      // Primeiro publica a jogada humana para o frontend renderizar imediatamente.
      this.rooms.set(data.roomId, session);
      this.server.to(data.roomId).emit('gameStateSync', session);

      if (session.isAiGame && session.currentPlayer === PLAYER_TWO) {
        // Simula atraso de pensamento para nao ser instantaneo
        await new Promise((resolve) => setTimeout(resolve, 500));

        const aiAction = this.aiService.predictMove(session.board);

        session.board = ConnectFourEngine.applyMove(
          session.board,
          aiAction,
          PLAYER_TWO,
        );

        const aiStatus = ConnectFourEngine.checkGameStatus(session.board);
        session.winner = aiStatus.winner;
        session.isDraw = aiStatus.isDraw;

        if (!aiStatus.isGameOver) {
          session.currentPlayer = PLAYER_ONE;
        }

        this.rooms.set(data.roomId, session);
        this.server.to(data.roomId).emit('gameStateSync', session);
      }
    } catch (error: any) {
      // O fluxo trata o erro localmente sem quebrar o lote/sala inteira
      client.emit('error', { message: (error as Error).message });
    }
  }
}
