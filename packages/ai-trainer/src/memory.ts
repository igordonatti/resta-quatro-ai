import { BoardState } from "@repo/engine";

// A estrutura do dado que a IA precisa lembrar
export interface Experience {
  state: BoardState; // como estava o tabuleiro antes da ia jogar
  action: number; // em qual coluna foi feita a minha jogada
  reward: number; // eu ganhei ou perdi
  nextState: BoardState; // como ficou o tabuleiro apos a minha jogada
  done: boolean;
}

export class ReplayMemory {
  private buffer: Experience[] = [];
  private maxSize: number;

  /**
   * @param maxSize O limite de lembrancas
   * Se for muito pequeno, ela esquece o passado rapido
   * Se for muito grande (ex: 1 milhao), sua memoria RAM (node.js) vai estourar
   */
  constructor(maxSize: number = 1000) {
    this.maxSize = maxSize;
  }

  /**
   * Salvar uma nova experiencia no caderno
   */
  public add(experience: Experience): void {
    //Se o caderno encheu, apagamos a lembranca mais velha (indice 0)
    if (this.buffer.length >= this.maxSize) {
      this.buffer.shift();
    }
    this.buffer.push(experience);
  }

  /**
   * Pega um lote  aleatorio de lembrancas para IA estudar
   * @param batchSize O tamanho do lote (geralmente 32 ou 64)
   */
  public sample(batchSize: number): Experience[] {
    const sample: Experience[] = [];

    // Clonamos o array para poder arrancar itens aleatorios sem afetar a memoria real
    const bufferCopy = [...this.buffer];

    for (let i = 0; i < batchSize; i++) {
      if (bufferCopy.length === 0) break; // Seguranca

      // sorteia um indice aleatorio
      const randomIndex = Math.floor(Math.random() * bufferCopy.length);

      sample.push(bufferCopy.splice(randomIndex, 1)[0]!);
    }

    return sample;
  }

  /**
   * Utilitario para saber quantas lembrancas temos
   */
  public getSize(): number {
    return this.buffer.length;
  }
}
