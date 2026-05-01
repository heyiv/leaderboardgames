import React, { useEffect, useMemo, useState } from 'react';
import {
  Trophy,
  Calendar as CalendarIcon,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Award,
  Crown,
  Flame,
  Sparkles,
  Medal,
  RotateCcw
} from 'lucide-react';

const STORAGE_KEY = 'high-games-leaderboard-v1';

const JOGOS = [
  { id: 'termo', nome: 'Termo', icon: '📝' },
  { id: 'stop', nome: 'Stop', icon: '⏱️' },
  { id: 'conexo', nome: 'Conexo', icon: '🔗' },
  { id: 'letroso', nome: 'Letroso', icon: '🔤' },
  { id: 'palavras-cruzadas', nome: 'Palavras Cruzadas', icon: '🧩' },
  { id: 'sudoku', nome: 'Sudoku', icon: '🔢' },
  { id: 'silabanexo', nome: 'Silabanexo', icon: '🗣️' },
  { id: 'contexto', nome: 'Contexto', icon: '🔍' }
];

const TIPOS_TORNEIO = [
  { id: 'copinha', nome: 'Copinha', cor: 'bronze', icon: '🏺' },
  { id: 'copa', nome: 'Copa', cor: 'silver', icon: '🏆' },
  { id: 'supercopa', nome: 'Super Copa', cor: 'gold', icon: '👑🏆' }
];

const AVATARES = [
  { id: 'p1', nome: 'Caio', emoji: '🧑🏻', cor: '#3b82f6' },
  { id: 'p2', nome: 'Vitoria', emoji: '👱🏻‍♀️', cor: '#ec4899' },
  { id: 'p3', nome: 'Isis', emoji: '👩🏻', cor: '#10b981' }
];

function todayISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().split('T')[0];
}

function shiftDate(date, amount) {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + amount);
  return d.toISOString().split('T')[0];
}

function formatDate(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
}

function loadStore() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.vitorias) && Array.isArray(saved.torneios)) return saved;
  } catch {
    return { vitorias: [], torneios: [] };
  }
  return { vitorias: [], torneios: [] };
}

function Avatar({ p, size = 'medium' }) {
  return (
    <div className={`avatar ${size}`} style={{ backgroundColor: p.cor }}>
      <span>{p.emoji}</span>
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState('calendario');
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [historicoVitorias, setHistoricoVitorias] = useState([]);
  const [historicoTorneios, setHistoricoTorneios] = useState([]);
  const [showWinnerModal, setShowWinnerModal] = useState(null);
  const [showFinishModal, setShowFinishModal] = useState(false);

  useEffect(() => {
    const saved = loadStore();
    setHistoricoVitorias(saved.vitorias);
    setHistoricoTorneios(saved.torneios);
  }, []);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ vitorias: historicoVitorias, torneios: historicoTorneios })
    );
  }, [historicoVitorias, historicoTorneios]);

  const registrarVitoria = (gameId, winnerId) => {
    const docId = `${selectedDate}_${gameId}`;
    setHistoricoVitorias((current) => [
      ...current.filter((v) => v.id !== docId),
      { id: docId, data: selectedDate, gameId, winnerId, timestamp: Date.now() }
    ]);
    setShowWinnerModal(null);
  };

  const encerrarDia = (tipoTorneio) => {
    const vitoriasDoDia = historicoVitorias.filter((v) => v.data === selectedDate);
    if (vitoriasDoDia.length === 0) return;

    const placar = {};
    vitoriasDoDia.forEach((v) => {
      placar[v.winnerId] = (placar[v.winnerId] || 0) + 1;
    });

    const ordenado = Object.entries(placar).sort((a, b) => b[1] - a[1]);
    const vencedorId = ordenado[0][0];
    const segundoId = ordenado[1] ? ordenado[1][0] : null;
    const torneioId = `${selectedDate}_${tipoTorneio}_${Date.now()}`;

    setHistoricoTorneios((current) => [
      ...current,
      {
        id: torneioId,
        data: selectedDate,
        vencedorId,
        segundoId,
        tipo: tipoTorneio,
        totalJogos: vitoriasDoDia.length,
        timestamp: Date.now()
      }
    ]);
    setShowFinishModal(false);
    setActiveTab('trofeus');
  };

  const limparDia = () => {
    setHistoricoVitorias((current) => current.filter((v) => v.data !== selectedDate));
    setHistoricoTorneios((current) => current.filter((t) => t.data !== selectedDate));
  };

  const stats = useMemo(() => {
    const pStats = AVATARES.reduce((acc, p) => {
      acc[p.id] = {
        ...p,
        vitoriasTotais: 0,
        copinhas: 0,
        copas: 0,
        supercopas: 0,
        pratas: 0,
        winRates: {}
      };
      JOGOS.forEach((j) => {
        acc[p.id].winRates[j.id] = 0;
      });
      return acc;
    }, {});

    const totalPorJogo = JOGOS.reduce((acc, j) => {
      acc[j.id] = 0;
      return acc;
    }, {});

    historicoVitorias.forEach((v) => {
      if (pStats[v.winnerId]) {
        pStats[v.winnerId].vitoriasTotais += 1;
        pStats[v.winnerId].winRates[v.gameId] += 1;
      }
      if (Object.hasOwn(totalPorJogo, v.gameId)) totalPorJogo[v.gameId] += 1;
    });

    historicoTorneios.forEach((t) => {
      if (pStats[t.vencedorId]) {
        if (t.tipo === 'copinha') pStats[t.vencedorId].copinhas += 1;
        if (t.tipo === 'copa') pStats[t.vencedorId].copas += 1;
        if (t.tipo === 'supercopa') pStats[t.vencedorId].supercopas += 1;
      }
      if (t.segundoId && pStats[t.segundoId]) pStats[t.segundoId].pratas += 1;
    });

    Object.values(pStats).forEach((p) => {
      JOGOS.forEach((j) => {
        const total = totalPorJogo[j.id];
        const wins = p.winRates[j.id];
        p.winRates[j.id] = total > 0 ? Math.round((wins / total) * 100) : 0;
      });
    });

    return Object.values(pStats).sort((a, b) => b.vitoriasTotais - a.vitoriasTotais);
  }, [historicoVitorias, historicoTorneios]);

  const vitoriasDoDia = historicoVitorias.filter((v) => v.data === selectedDate);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <Trophy className="brand-icon" size={28} />
            <div>
              <h1>HIGH GAMES</h1>
              <p>Leaderboard da turma</p>
            </div>
          </div>
          <div className="avatar-stack">
            {AVATARES.map((p) => (
              <Avatar key={p.id} p={p} size="small" />
            ))}
          </div>
        </div>
      </header>

      <main className="content">
        {activeTab === 'calendario' && (
          <section className="panel-list fade-in">
            <div className="date-card">
              <button onClick={() => setSelectedDate(shiftDate(selectedDate, -1))} className="icon-btn">
                <ChevronLeft size={26} />
              </button>
              <div>
                <span>Rodada</span>
                <strong>{formatDate(selectedDate)}</strong>
              </div>
              <button onClick={() => setSelectedDate(shiftDate(selectedDate, 1))} className="icon-btn">
                <ChevronRight size={26} />
              </button>
            </div>

            <div className="game-grid">
              {JOGOS.map((jogo) => {
                const vitoria = historicoVitorias.find(
                  (v) => v.data === selectedDate && v.gameId === jogo.id
                );
                const vencedor = vitoria ? AVATARES.find((p) => p.id === vitoria.winnerId) : null;
                return (
                  <button
                    key={jogo.id}
                    onClick={() => setShowWinnerModal(jogo)}
                    className={`game-card ${vencedor ? 'won' : ''}`}
                  >
                    <span className="game-icon">{jogo.icon}</span>
                    <span className="game-name">{jogo.nome}</span>
                    {vencedor && (
                      <div className="winner-badge">
                        <Avatar p={vencedor} size="badge" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="actions-row">
              <button
                onClick={() => setShowFinishModal(true)}
                disabled={vitoriasDoDia.length === 0}
                className="primary-action"
              >
                Encerrar o dia <CheckCircle2 size={23} />
              </button>
              <button onClick={limparDia} disabled={vitoriasDoDia.length === 0} className="ghost-action">
                <RotateCcw size={18} /> Limpar dia
              </button>
            </div>
          </section>
        )}

        {activeTab === 'resultados' && (
          <section className="panel-list fade-in">
            {stats.map((p, idx) => (
              <article key={p.id} className="ranking-card">
                <div className="ranking-header">
                  <div className="avatar-wrap">
                    <Avatar p={p} size="hero" />
                    {idx === 0 && <Crown className="crown" size={28} />}
                  </div>
                  <div className="ranking-info">
                    <div className="ranking-title">
                      <h2>{p.nome}</h2>
                      <span>#{idx + 1}</span>
                    </div>
                    <div className="trophy-grid">
                      <MiniStat label="Super" value={p.supercopas} tone="gold-text" />
                      <MiniStat label="Copa" value={p.copas} />
                      <MiniStat label="Copinha" value={p.copinhas} tone="bronze-text" />
                      <MiniStat label="Pratas" value={p.pratas} tone="silver-text" />
                    </div>
                  </div>
                </div>

                <div className="winrate-area">
                  <p>Win Rate por Jogo</p>
                  <div className="winrate-grid">
                    {JOGOS.map((j) => (
                      <div key={j.id} className="winrate-tile">
                        <span>{j.icon}</span>
                        <strong>{p.winRates[j.id]}%</strong>
                        <div className="bar">
                          <i style={{ width: `${p.winRates[j.id]}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}

        {activeTab === 'trofeus' && (
          <section className="panel-list fade-in">
            <div className="hall-title">
              <Flame size={50} />
              <h2>Hall da Glória</h2>
              <p>Os grandes campeões</p>
            </div>
            {historicoTorneios.length === 0 && (
              <div className="empty-state">
                <Trophy size={44} />
                <p>Nenhuma taça registrada ainda.</p>
              </div>
            )}
            {historicoTorneios
              .slice()
              .sort((a, b) => b.timestamp - a.timestamp)
              .map((t) => {
                const vencedor = AVATARES.find((p) => p.id === t.vencedorId);
                const segundo = AVATARES.find((p) => p.id === t.segundoId);
                const torneio = TIPOS_TORNEIO.find((type) => type.id === t.tipo);
                return (
                  <article key={t.id} className="hall-card">
                    <div className={`champion-side ${torneio.cor}`}>
                      <div className="champion-avatar">
                        <Avatar p={vencedor} size="large" />
                        {torneio.id === 'supercopa' && <Sparkles className="spark" size={24} />}
                      </div>
                      <div>
                        <div className="cup-line">
                          <span>{torneio.icon}</span>
                          <p>{torneio.nome}</p>
                        </div>
                        <h3>{vencedor.nome}</h3>
                        <small>{formatDate(t.data)}</small>
                      </div>
                    </div>
                    {segundo && (
                      <div className="silver-side">
                        <div className="medal-dot">
                          <Medal size={21} />
                        </div>
                        <Avatar p={segundo} size="small" />
                        <div>
                          <strong>{segundo.nome}</strong>
                          <span>Vice-campeão</span>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
          </section>
        )}
      </main>

      <nav className="bottom-nav">
        <button onClick={() => setActiveTab('calendario')} className={activeTab === 'calendario' ? 'active' : ''}>
          <CalendarIcon size={27} />
          <span>Rodada</span>
        </button>
        <button onClick={() => setActiveTab('resultados')} className={activeTab === 'resultados' ? 'active' : ''}>
          <BarChart3 size={27} />
          <span>Ranking</span>
        </button>
        <button onClick={() => setActiveTab('trofeus')} className={activeTab === 'trofeus' ? 'active' : ''}>
          <Trophy size={27} />
          <span>Troféus</span>
        </button>
      </nav>

      {showWinnerModal && (
        <div className="modal-backdrop">
          <div className="modal-card compact">
            <span className="modal-emoji">{showWinnerModal.icon}</span>
            <h2>Quem ganhou o {showWinnerModal.nome}?</h2>
            <div className="choice-list">
              {AVATARES.map((p) => (
                <button key={p.id} onClick={() => registrarVitoria(showWinnerModal.id, p.id)}>
                  <Avatar p={p} size="large" />
                  <span>{p.nome}</span>
                  <Plus size={24} />
                </button>
              ))}
            </div>
            <button onClick={() => setShowWinnerModal(null)} className="cancel-btn">Cancelar</button>
          </div>
        </div>
      )}

      {showFinishModal && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="award-icon">
              <Award size={58} />
            </div>
            <h2>Grande Final</h2>
            <p>Qual taça será erguida?</p>
            <div className="choice-list cups">
              {TIPOS_TORNEIO.map((torneio) => (
                <button key={torneio.id} onClick={() => encerrarDia(torneio.id)}>
                  <span className={`cup-icon ${torneio.cor}`}>{torneio.icon}</span>
                  <strong>{torneio.nome}</strong>
                </button>
              ))}
            </div>
            <button onClick={() => setShowFinishModal(false)} className="cancel-btn">Voltar</button>
          </div>
        </div>
      )}
    </div>
  );
}

function MiniStat({ label, value, tone = '' }) {
  return (
    <div className="mini-stat">
      <p>{label}</p>
      <strong className={tone}>{value}</strong>
    </div>
  );
}
