import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { BoardState, ConnectFourEngine } from '@repo/engine';
import * as tf from '@tensorflow/tfjs-node';
import * as path from 'path';

@Injectable()
export class AiService implements OnModuleInit {
  private readonly logger = new Logger(AiService.name);
  private model: tf.LayersModel;

  async onModuleInit() {
    this.logger.log('Carregando o cerebro da IA (pesos matematicos)...');

    try {
      const modelPath = path.resolve(
        process.cwd(),
        '../../packages/ai-trainer/src/models/connect4-dqn/model.json',
      );

      this.model = await tf.loadLayersModel(`file://${modelPath}`);
      this.logger.log('IA carregada e pronta para a batalha');
    } catch (error) {
      this.logger.error(
        'Erro ao carregar a IA. voce rodou o treinamento?',
        error,
      );
    }
  }

  /**
   * Recebe um tabulerio e retorna a melhor coluna
   */
  predictMove(state: BoardState): number {
    if (!this.model) {
      throw new Error('O modelo de IA ainda nao foi carregado na memoria');
    }

    return tf.tidy(() => {
      const stateTensor = tf.tensor2d([state]);
      const qValues = this.model.predict(stateTensor) as tf.Tensor;
      const qValuesArray = qValues.dataSync();

      const validMoves = ConnectFourEngine.getValidMoves(state);

      let maxQ = -Infinity;
      let bestCol = validMoves[0];

      for (const col of validMoves) {
        if (qValuesArray[col] > maxQ) {
          maxQ = qValuesArray[col];
          bestCol = col;
        }
      }

      return bestCol;
    });
  }
}
