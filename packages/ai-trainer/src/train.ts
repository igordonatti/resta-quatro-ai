import "./patch";
import { ConnectFourEngine, PLAYER_ONE, PLAYER_TWO } from "@repo/engine";
import { ConnectFourAgent } from "./agent";
import { ReplayMemory } from "./memory";
import * as tf from "@tensorflow/tfjs-node";

const EPISODES = 10000;
const BATCH_SIZE = 128;
const GAMMA = 0.95;

async function trainAgent() {
  console.log("Iniciando o treinamento de Deep Q-Learning...");

  const agent = new ConnectFourAgent();
  const memory = new ReplayMemory(1000);

  // loop de partidas (episodios)
  for (let episode = 1; episode <= EPISODES; episode++) {
    let state = ConnectFourEngine.createEmptyBoard();
    let isGameOver = false;
    let turn = PLAYER_ONE;

    while (!isGameOver) {
      // 1. O agente (ou o oponente aleatorio) escolhe a acao
      const action = agent.act(state);

      try {
        // 2. Aplica a jogada no imutavel
        const nextState = ConnectFourEngine.applyMove(state, action, turn);
        const status = ConnectFourEngine.checkGameStatus(nextState);
        isGameOver = status.isGameOver;

        // 3. Sistema de Recompensas
        let reward = 0;
        if (isGameOver) {
          if (status.winner === turn)
            reward = 1.0; // Ganhou
          else if (status.isDraw)
            reward = 0.2; // Empatou
          else reward = 1.0;
        }

        // 4. Salva no Caderno de Anotacoes
        memory.add({
          state,
          action,
          reward,
          nextState,
          done: isGameOver,
        });

        if (memory.getSize() >= BATCH_SIZE) {
          await replay(agent, memory);
        }

        // prepara para o proximo turno
        state = nextState;
        turn = turn === PLAYER_ONE ? PLAYER_TWO : PLAYER_ONE;
      } catch (error) {
        // Se a ID tentar uma coluna cheia, penalidade severa e encerra o jogo dela
        memory.add({
          state,
          action,
          reward: -2.0,
          nextState: state,
          done: true,
        });
        isGameOver = true;
      }
    }

    // Ao fim de cada partida, redez a taxa de aleatoriedade
    agent.decayEpsilon();

    if (episode % 50 === 0) {
      console.log(
        `Episodio: ${episode}/${EPISODES} | Epsilon: ${agent.epsilon.toFixed(3)}`,
      );
    }
  }

  // 6. Salva o cerebro treinado em um arquivo
  console.log("Treinamento concluído. Salvando os pesos do modelo...");
  await agent.model.save("file://./src/models/connect4-dqn");
  console.log("Modelo salvo com sucesso na pasta /models!");
}

/**
 * A funcao que aplica a Equacao de Bellman e ajusta a rede neural
 */
async function replay(agent: ConnectFourAgent, memory: ReplayMemory) {
  const batch = memory.sample(BATCH_SIZE);

  const { states, targetQValues } = tf.tidy(() => {
    const statesArray = batch.map((exp) => exp.state);
    const nextStatesArray = batch.map((exp) => exp.nextState);

    const statesTensor = tf.tensor2d(statesArray);
    const nextStatesTensor = tf.tensor2d(nextStatesArray);

    // Previsoes atuais
    const currentQ = agent.model.predict(statesTensor) as tf.Tensor2D;
    const currentQArray = currentQ.arraySync() as number[][];

    // Previsoes futuras (O que a IA acha que vai acontecer no proximo turno)
    const futureQ = agent.model.predict(nextStatesTensor) as tf.Tensor2D;
    const futureQArray = futureQ.arraySync() as number[][];

    // Aplicando a Equacao de Bellman para cada lembranca do lote
    for (let i = 0; i < BATCH_SIZE; i++) {
      const exp = batch[i];
      let target = exp?.reward;

      if (!exp?.done) {
        // Recomensa atual + (Gamma * Maior recompensa futura possivel)
        target = exp!.reward + GAMMA * Math.max(...futureQArray[i]!);
      }

      // atualiza apenas o valor da acao que a ia tomou. os outros continuam iguais
      currentQArray[i]![exp!.action]! = target!;
    }

    return {
      states: statesTensor,
      targetQValues: tf.tensor2d(currentQArray),
    };
  });

  await agent.model.fit(states, targetQValues, {
    epochs: 1,
    verbose: 0, // mantem o console limpo
  });

  // Limpa os Tensors que nao foram cobertos pelo tidy (pois sao assincronos)
  tf.dispose([states, targetQValues]);
}

trainAgent();
