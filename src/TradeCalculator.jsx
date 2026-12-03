import { useState, useEffect, useMemo } from "react";
import Papa from "papaparse";

const PLAYER_DATASETS = [
  { id: "dataset-1", label: "Dataset 1", file: "/players.csv" },
  { id: "dataset-2", label: "Dataset 2", file: "/players2.csv" },
  { id: "dataset-3", label: "Dataset 3", file: "/players3.csv" },
  { id: "dataset-4", label: "Dataset 4", file: "/players4.csv" },
];

function normalizeRows(rows, datasetId) {
  return rows
    .map((row, idx) => {
      const name = (row.NAME || row.name || row.Player || "").toString().trim();
      const team = (row.TEAM || row.team || row.Team || "FA").toString().trim() || "FA";
      const pos = (row.POS || row.pos || row.Pos || "—").toString().trim() || "—";
      const rawVorp = row.VORP ?? row.vorp ?? row.Vorp;
      const vorp = parseFloat(String(rawVorp ?? "").replace(/[^0-9.-]/g, ""));

      if (!name || Number.isNaN(vorp)) return null;

      return {
        id: `${datasetId}-${name}-${team}-${idx}`,
        name,
        team,
        pos,
        vorp,
      };
    })
    .filter(Boolean);
}

function formatVorp(val) {
  const sign = val > 0 ? "+" : "";
  return `${sign}${val.toFixed(1)}`;
}

function vorpColorClass(val) {
  if (val > 0) return "text-emerald-400";
  if (val < 0) return "text-red-400";
  return "text-slate-300";
}

function PlayerSelector({ players, sideLabel, onAdd, selectedIds }) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return players
      .filter((p) => !selectedIds.has(p.id))
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.team.toLowerCase().includes(q) ||
          p.pos.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [players, query, selectedIds]);

  return (
    <div className="relative mb-4">
      <input
        type="text"
        value={query}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setTimeout(() => setIsOpen(false), 150)}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
        }}
        placeholder={`Add player to ${sideLabel} (name, team, pos)...`}
        className="w-full bg-slate-900/80 border border-slate-700/80 focus:border-amber-400/70 rounded px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-600 outline-none transition-colors"
      />

      {isOpen && filtered.length > 0 && (
        <div className="absolute z-20 mt-1 w-full bg-slate-900 border border-slate-700 rounded-md shadow-xl overflow-hidden">
          {filtered.map((p) => (
            <button
              key={p.id}
              type="button"
              onMouseDown={() => {
                onAdd(p);
                setQuery("");
                setIsOpen(false);
              }}
              className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-slate-800/90 border-b border-slate-800/80 last:border-b-0 transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src={`/logos/${p.team}.png`}
                  alt={p.team}
                  className="w-5 h-5 object-contain shrink-0"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
                <span className="font-mono text-xs text-slate-100 truncate">{p.name}</span>
                <span className="font-mono text-[10px] text-slate-500 uppercase">
                  {p.team} · {p.pos}
                </span>
              </div>
              <span className={`font-mono text-xs font-medium ml-3 shrink-0 ${vorpColorClass(p.vorp)}`}>
                {formatVorp(p.vorp)} VORP
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function TradeSideCard({
  title,
  accentClass,
  players,
  sidePlayers,
  onAddPlayer,
  onRemovePlayer,
  onClearSide,
  totalVorp,
  isAdvantage,
}) {
  const selectedIds = useMemo(() => new Set(sidePlayers.map((p) => p.id)), [sidePlayers]);

  return (
    <div
      className={`bg-slate-800/40 border rounded-md p-5 flex flex-col justify-between transition-colors ${
        isAdvantage ? "border-emerald-500/40" : "border-slate-700/60"
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-4 pb-4 mb-4 border-b border-slate-700/60">
          <div>
            <h2 className={`font-display text-2xl tracking-widest uppercase ${accentClass}`}>
              {title}
            </h2>
            <p className="font-mono text-[10px] text-slate-500 uppercase tracking-widest mt-0.5">
              {sidePlayers.length} {sidePlayers.length === 1 ? "player" : "players"} selected
            </p>
          </div>
          <div className="text-right">
            <div className="font-mono text-[10px] text-slate-500 uppercase tracking-widest">
              Total VORP
            </div>
            <div className={`font-mono text-2xl font-semibold ${vorpColorClass(totalVorp)}`}>
              {formatVorp(totalVorp)}
            </div>
          </div>
        </div>

        <PlayerSelector
          players={players}
          sideLabel={title}
          onAdd={onAddPlayer}
          selectedIds={selectedIds}
        />

        {sidePlayers.length === 0 ? (
          <div className="border border-dashed border-slate-700/60 rounded-md py-10 px-4 text-center">
            <p className="font-mono text-xs text-slate-500">No players added to {title}</p>
            <p className="font-mono text-[10px] text-slate-600 mt-1">
              Search above to include players in this side of the trade
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {sidePlayers.map((player) => (
              <div
                key={player.id}
                className="flex items-center justify-between bg-slate-900/60 border border-slate-700/50 rounded px-3 py-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={`/logos/${player.team}.png`}
                    alt={player.team}
                    className="w-6 h-6 object-contain shrink-0"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  <div className="truncate">
                    <div className="font-mono text-xs text-slate-100 truncate">{player.name}</div>
                    <div className="font-mono text-[10px] text-slate-500 uppercase">
                      {player.team} · {player.pos}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 ml-2">
                  <div className="text-right">
                    <div className="font-mono text-[9px] text-slate-500 uppercase tracking-widest">
                      VORP
                    </div>
                    <div className={`font-mono text-sm font-medium ${vorpColorClass(player.vorp)}`}>
                      {formatVorp(player.vorp)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemovePlayer(player.id)}
                    aria-label={`Remove ${player.name}`}
                    className="font-mono text-xs text-slate-500 hover:text-red-400 px-1.5 py-1 rounded transition-colors"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {sidePlayers.length > 0 && (
        <div className="mt-4 pt-3 border-t border-slate-700/40 flex justify-end">
          <button
            type="button"
            onClick={onClearSide}
            className="font-mono text-[10px] text-slate-500 hover:text-slate-300 uppercase tracking-widest transition-colors"
          >
            Clear {title}
          </button>
        </div>
      )}
    </div>
  );
}

export default function TradeCalculator() {
  const [activeDataset, setActiveDataset] = useState(PLAYER_DATASETS[0]);
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [teamAPlayers, setTeamAPlayers] = useState([]);
  const [teamBPlayers, setTeamBPlayers] = useState([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);

    fetch(activeDataset.file)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((text) => {
        if (!active) return;
        const { data } = Papa.parse(text, { header: true, skipEmptyLines: true });
        setPlayers(normalizeRows(data, activeDataset.id));
        setTeamAPlayers([]);
        setTeamBPlayers([]);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setPlayers([]);
        setLoadError(true);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeDataset]);

  const totalA = useMemo(
    () => teamAPlayers.reduce((sum, p) => sum + p.vorp, 0),
    [teamAPlayers]
  );
  const totalB = useMemo(
    () => teamBPlayers.reduce((sum, p) => sum + p.vorp, 0),
    [teamBPlayers]
  );

  const rawDiff = totalA - totalB;
  const absDiff = Math.abs(rawDiff);

  const summary = useMemo(() => {
    if (teamAPlayers.length === 0 && teamBPlayers.length === 0) {
      return {
        leader: null,
        label: "EVEN / NO PLAYERS",
        diffText: "0.0",
        badgeClass: "text-slate-400 border-slate-700/60 bg-slate-800/50",
      };
    }
    if (absDiff < 0.05) {
      return {
        leader: null,
        label: "EVEN TRADE",
        diffText: "0.0",
        badgeClass: "text-slate-300 border-slate-600/60 bg-slate-800/70",
      };
    }
    if (rawDiff > 0) {
      return {
        leader: "A",
        label: "TEAM A HAS POSITIVE DIFFERENCE",
        diffText: `+${absDiff.toFixed(1)}`,
        badgeClass: "text-emerald-400 border-emerald-500/40 bg-emerald-950/30",
      };
    }
    return {
      leader: "B",
      label: "TEAM B HAS POSITIVE DIFFERENCE",
      diffText: `+${absDiff.toFixed(1)}`,
      badgeClass: "text-emerald-400 border-emerald-500/40 bg-emerald-950/30",
    };
  }, [rawDiff, absDiff, teamAPlayers.length, teamBPlayers.length]);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.025]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg,#fff,#fff 1px,transparent 1px,transparent 48px),repeating-linear-gradient(90deg,#fff,#fff 1px,transparent 1px,transparent 48px)",
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4 py-8 flex flex-col gap-8">
        <header className="pb-4 border-b border-slate-700/80 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="font-display text-5xl tracking-widest text-white">Trade Calculator</h1>
            <p className="font-mono text-xs text-slate-500 tracking-widest mt-1 uppercase">
              Compare side VORP totals &amp; net advantage
            </p>
          </div>
          <p className="font-mono text-xs text-slate-500 tracking-widest uppercase">
            {loading ? "Loading..." : `${activeDataset.label} · ${players.length} players`}
          </p>
        </header>

        {/* Dataset Picker (players.csv, players2.csv, players3.csv, players4.csv) */}
        <div className="bg-slate-800/40 border border-slate-700/60 rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] text-slate-400 uppercase tracking-widest mr-1">
              Player Sheet:
            </span>
            {PLAYER_DATASETS.map((ds) => {
              const isSelected = activeDataset.id === ds.id;
              return (
                <button
                  key={ds.id}
                  type="button"
                  onClick={() => setActiveDataset(ds)}
                  className={`px-3 py-1.5 rounded border font-mono text-xs uppercase tracking-widest transition-colors ${
                    isSelected
                      ? "bg-amber-500/15 border-amber-400/60 text-amber-300"
                      : "bg-slate-900/60 border-slate-700/60 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {ds.label}
                </button>
              );
            })}
          </div>
          <span className="font-mono text-[10px] text-slate-500 uppercase tracking-widest">
            {activeDataset.file}
          </span>
        </div>

        {loadError && !loading && (
          <div className="bg-red-950/30 border border-red-800/50 rounded-md p-4 font-mono text-xs text-red-300 text-center">
            Could not load <span className="text-amber-400">{activeDataset.file}</span>. Make sure it is placed in <span className="text-amber-400">public/</span>.
          </div>
        )}

        {/* Main 3-Column Trade Layout: Team A | VORP Difference | Team B */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5">
            <TradeSideCard
              title="Team A"
              accentClass="text-amber-400"
              players={players}
              sidePlayers={teamAPlayers}
              onAddPlayer={(p) => setTeamAPlayers((prev) => [...prev, p])}
              onRemovePlayer={(id) =>
                setTeamAPlayers((prev) => prev.filter((p) => p.id !== id))
              }
              onClearSide={() => setTeamAPlayers([])}
              totalVorp={totalA}
              isAdvantage={summary.leader === "A"}
            />
          </div>

          <div className="lg:col-span-2 flex flex-col justify-center">
            <div
              className={`rounded-md border p-5 text-center flex flex-col items-center justify-center gap-2 ${summary.badgeClass}`}
            >
              <span className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
                VORP Difference
              </span>
              <span className="font-mono text-3xl font-semibold tracking-tight">
                {summary.diffText}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-widest mt-1 leading-relaxed">
                {summary.label}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <TradeSideCard
              title="Team B"
              accentClass="text-violet-400"
              players={players}
              sidePlayers={teamBPlayers}
              onAddPlayer={(p) => setTeamBPlayers((prev) => [...prev, p])}
              onRemovePlayer={(id) =>
                setTeamBPlayers((prev) => prev.filter((p) => p.id !== id))
              }
              onClearSide={() => setTeamBPlayers([])}
              totalVorp={totalB}
              isAdvantage={summary.leader === "B"}
            />
          </div>
        </div>
      </div>
    </div>
  );
}