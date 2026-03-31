import "./patch";
import * as tf from "@tensorflow/tfjs-node";
import { COLS, ROWS, BoardState, ConnectFourEngine } from "@repo/engine";

export class ConnectFourAgent {
  public model: tf.Sequential;
  public epsilon: number;
  public epsilonDecay: number;
  public epsilonMin: number;

  constructor() {
    this.epsilon = 1.0; // comeca 100% aleatorio
    this.epsilonDecay = 0.9999; // Multiplicador de decaimento por episódio
    this.epsilonMin = 0.05; // Nunca deixa de explorar 5% do temmpo

    this.model = this.buildModel();
  }

  /**
   * Constroi a arquitetura da Rede Neura (Deep Learning)
   */
  private buildModel(): tf.Sequential {
    const model = tf.sequential();

    // Camada Oculta 1: Recebe os 42 espacos do tabuleiro
    model.add(
      tf.layers.dense({
        units: 128,
        inputShape: [ROWS * COLS],
        activation: "relu", // Ativavao nao linear crucial para aprendizado complexo
      }),
    );

    // Camada Oculta 2: Extrai padroes mais profundos (ex: garfos, bloqueios duplos)
    model.add(
      tf.layers.dense({
        units: 64,
        activation: "relu",
      }),
    );

    // Camada Oculta 3:
    model.add(
      tf.layers.dense({
        units: COLS,
        activation: "relu",
      }),
    );

    model.compile({
      optimizer: tf.train.adam(0.001), // A taxa de aprendizado
      loss: "meanSquaredError",
    });

    return model;
  }

  /**
   * Decide a próxima jogada usando a política Epsilon-Greedy
   */
  public act(state: BoardState): number {
    const validMoves = ConnectFourEngine.getValidMoves(state);

    if (validMoves.length === 0) throw new Error("Não há jogadas válidas.");

    // EXPLORACAO: joga aleatorio com base na probabilidade de Epsilos
    if (Math.random() <= this.epsilon) {
      const randomIndex = Math.floor(Math.random() * validMoves.length);
      return validMoves[randomIndex] as number;
    }

    // EXPLOTACAO: Usa a rede neura para prever a melhor jogada
    // td.tidy limpa a memoria da GPU/CPU apos a execuao para evitar memory leaks
    const bestMove = tf.tidy(() => {
      // o modelo exige que a entrada seja um tensor 2d, mesmo sendo apenas 1 exemplo: [1, 42]
      const stateTensor = tf.tensor2d([state]);

      // Faz a previsao (Retorna os 7 Q-values)
      const qValues = this.model.predict(stateTensor) as tf.Tensor;
      const qValuesArray = qValues.dataSync(); // Extrai os dados do Tensor para um array JS normal

      // Encontra a coluna válida com o maior Q-Value
      let maxQ = -Infinity;
      let bestCol = validMoves[0];

      for (const col of validMoves) {
        if (qValuesArray[col] && qValuesArray[col] > maxQ) {
          maxQ = qValuesArray[col];
          bestCol = col;
        }
      }

      return bestCol;
    });

    return bestMove || 0;
  }

  /**
   * Reduz o Epsilon ao final de cada partida para a IA comecar e usar mais a inteligencia
   */
  public decayEpsilon(): void {
    if (this.epsilon > this.epsilonMin) {
      this.epsilon *= this.epsilonDecay;
    }
  }
}
