'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

function toRoomSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-_]/g, '');
}

function createRandomRoomId(): string {
  return `sala-${Math.random().toString(36).slice(2, 8)}`;
}

export default function HomePage() {
  const router = useRouter();
  const [roomInput, setRoomInput] = useState('');

  const roomId = useMemo(() => toRoomSlug(roomInput), [roomInput]);
  const canStartOnline = roomId.length > 0;

  const goToOnline = (againstAi: boolean) => {
    const targetRoom = roomId || createRandomRoomId();
    const baseUrl = `/play/${targetRoom}`;
    router.push(againstAi ? `${baseUrl}?ai=true` : baseUrl);
  };

  return (
    <main className="min-h-screen bg-slate-900 text-white p-6 flex items-center justify-center">
      <div className="w-full max-w-2xl bg-slate-800/70 border border-slate-700 rounded-2xl p-6 md:p-8 shadow-2xl">
        <h1 className="text-3xl md:text-4xl font-bold text-center">Resta Quatro AI</h1>
        <p className="mt-3 text-slate-300 text-center">
          Escolha como quer jogar.
        </p>

        <section className="mt-8">
          <h2 className="text-lg font-semibold mb-3">1x1 no mesmo computador</h2>
          <button
            onClick={() => router.push('/play/local')}
            className="w-full px-4 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 transition-colors font-semibold"
          >
            Jogar localmente
          </button>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold mb-3">Partida online</h2>
          <label htmlFor="room-id" className="block text-sm text-slate-300 mb-2">
            Nome da sala (ex: sala-amigos)
          </label>
          <input
            id="room-id"
            type="text"
            value={roomInput}
            onChange={(e) => setRoomInput(e.target.value)}
            placeholder="Digite o nome da sala"
            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-600 outline-none focus:border-indigo-400"
          />
          <p className="text-xs text-slate-400 mt-2">
            Pessoas em computadores diferentes devem usar o mesmo nome de sala.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
            <button
              onClick={() => goToOnline(false)}
              disabled={!canStartOnline}
              className="px-4 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-semibold"
            >
              1x1 em computadores diferentes
            </button>
            <button
              onClick={() => goToOnline(true)}
              disabled={!canStartOnline}
              className="px-4 py-3 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-semibold"
            >
              Contra IA
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}