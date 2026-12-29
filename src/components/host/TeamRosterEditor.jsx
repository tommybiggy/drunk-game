import React, { useState, useEffect } from 'react';
import { Minus, Plus, X, Smartphone, Users } from 'lucide-react';

const MIN_ROSTER = 1;
const MAX_ROSTER = 8;

/**
 * Sezione compatta "Giocatori in Squadra (dal PC)" riutilizzabile
 * sia in Lobby ("1. Collega Dispositivi & Squadre") sia nel modale live "📱 Dispositivi / QR".
 */
export default function TeamRosterEditor({
  team,
  allTeams = [],
  onUpdateRoster,
  onMoveDevice,
  onRemoveDevice,
  compact = false,
}) {
  const initialNames =
    Array.isArray(team.rosterNames) && team.rosterNames.length > 0
      ? team.rosterNames
      : ['Giocatore 1'];

  const [localNames, setLocalNames] = useState(initialNames);
  const [newName, setNewName] = useState('');

  const syncSignature = `${team.id}:${(team.rosterNames || []).join('|')}`;
  useEffect(() => {
    setLocalNames(
      Array.isArray(team.rosterNames) && team.rosterNames.length > 0
        ? team.rosterNames
        : ['Giocatore 1']
    );
  }, [syncSignature]);

  const saveRoster = (nextList) => {
    const cleaned = nextList
      .map((n, idx) => n.trim() || `Giocatore ${idx + 1}`)
      .slice(0, MAX_ROSTER);
    const finalList = cleaned.length > 0 ? cleaned : ['Giocatore 1'];
    setLocalNames(finalList);
    onUpdateRoster(team.id, finalList);
  };

  const handleAdjustCount = (delta) => {
    const targetCount = Math.min(MAX_ROSTER, Math.max(MIN_ROSTER, localNames.length + delta));
    if (targetCount === localNames.length) return;
    if (targetCount > localNames.length) {
      const next = [...localNames];
      while (next.length < targetCount) {
        next.push(`Giocatore ${next.length + 1}`);
      }
      saveRoster(next);
    } else {
      saveRoster(localNames.slice(0, targetCount));
    }
  };

  const handleRenameLocal = (idx, value) => {
    setLocalNames((prev) => prev.map((n, i) => (i === idx ? value : n)));
  };

  const handleRemoveIndex = (idx) => {
    if (localNames.length <= MIN_ROSTER) return;
    const next = localNames.filter((_, i) => i !== idx);
    saveRoster(next);
  };

  const handleAddNamed = (e) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed || localNames.length >= MAX_ROSTER) return;
    setNewName('');
    saveRoster([...localNames, trimmed]);
  };

  const connectedRealDevices = (team.connectedDevices || []).filter((d) => !d.isDummy);
  const deviceCount = team.deviceCount ?? connectedRealDevices.length;

  return (
    <div className="space-y-2.5">
      {/* Intestazione Anagrafica PC + Contatore rapido - / + */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 font-pub-mono text-[11px] font-bold uppercase text-[#7c5a37]">
          <Users className="w-3.5 h-3.5 text-[#1a1714]" />
          Giocatori in Squadra (dal PC)
        </div>

        <div className="inline-flex items-center gap-1 bg-[#1a1714] text-[#f3e9d2] rounded-lg p-0.5 border border-[#1a1714]">
          <button
            type="button"
            disabled={localNames.length <= MIN_ROSTER}
            onClick={() => handleAdjustCount(-1)}
            className="w-6 h-6 rounded flex items-center justify-center hover:bg-[#d97706] hover:text-[#1a1714] disabled:opacity-35 transition"
            title="Rimuovi ultimo giocatore"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="font-pub-mono text-xs font-bold px-1.5 min-w-[24px] text-center text-[#fbbf24]">
            {localNames.length}
          </span>
          <button
            type="button"
            disabled={localNames.length >= MAX_ROSTER}
            onClick={() => handleAdjustCount(1)}
            className="w-6 h-6 rounded flex items-center justify-center hover:bg-[#d97706] hover:text-[#1a1714] disabled:opacity-35 transition"
            title="Aggiungi giocatore"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Lista nomi modificabili dal PC */}
      <div className="rounded-lg bg-[#f3e9d2] border-2 border-dashed border-[#1a1714]/30 p-2 space-y-1.5">
        {localNames.map((name, idx) => (
          <div
            key={`${team.id}_slot_${idx}`}
            className="flex items-center gap-1.5 bg-white border border-[#1a1714]/35 rounded-lg px-2 py-1"
          >
            <span className="font-pub-mono text-[10px] font-bold text-[#7c5a37] w-4 shrink-0">
              {idx + 1}.
            </span>
            <input
              type="text"
              maxLength={20}
              value={name}
              onChange={(e) => handleRenameLocal(idx, e.target.value)}
              onBlur={() => saveRoster(localNames)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                }
              }}
              placeholder={`Giocatore ${idx + 1}`}
              className="w-full bg-transparent font-pub-mono text-xs font-bold text-[#1a1714] focus:outline-none"
            />
            {localNames.length > MIN_ROSTER && (
              <button
                type="button"
                onClick={() => handleRemoveIndex(idx)}
                className="p-0.5 rounded text-[#c83e2b] hover:bg-[#c83e2b] hover:text-[#f3e9d2] transition shrink-0"
                title="Rimuovi questo nome"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}

        {/* Aggiunta rapida di un nome */}
        {localNames.length < MAX_ROSTER && (
          <form onSubmit={handleAddNamed} className="flex items-center gap-1.5 pt-1">
            <input
              type="text"
              maxLength={20}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="+ Aggiungi nome..."
              className="flex-1 bg-[#ebe0c5]/70 border border-[#1a1714]/30 rounded px-2 py-1 font-pub-mono text-[11px] font-bold text-[#1a1714] placeholder:text-[#1a1714]/45 focus:outline-none focus:border-[#d97706]"
            />
            <button
              type="submit"
              disabled={!newName.trim()}
              className="px-2 py-1 rounded bg-[#1a1714] text-[#f3e9d2] font-pub-mono text-[10px] font-bold uppercase disabled:opacity-40"
            >
              + Nome
            </button>
          </form>
        )}
      </div>

      {/* Badge separato Telefoni Collegati */}
      <div
        className={`rounded-lg px-2.5 py-1.5 border text-[11px] font-pub-mono font-bold ${
          deviceCount > 0
            ? 'bg-[#2f6f46]/15 border-[#2f6f46] text-[#1f4d30]'
            : 'bg-[#d97706]/15 border-[#d97706] text-[#7c4a03]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            {deviceCount === 0
              ? '📱 0 telefoni collegati (basta 1 per squadra!)'
              : deviceCount === 1
                ? '📱 1 telefono collegato — basta 1 per squadra!'
                : `📱 ${deviceCount} telefoni collegati`}
          </span>
        </div>

        {/* Lista dispositivi connessi con sposta/scollega */}
        {!compact && connectedRealDevices.length > 0 && (
          <div className="mt-1.5 pt-1.5 border-t border-[#1a1714]/15 space-y-1">
            {connectedRealDevices.map((dev) => (
              <div
                key={dev.id}
                className="flex items-center justify-between gap-1.5 text-[10px] text-[#1a1714]"
              >
                <span className="truncate">Dispositivo: {dev.nickname}</span>
                <div className="flex items-center gap-1 shrink-0">
                  {allTeams.length > 1 && onMoveDevice && (
                    <select
                      value={dev.teamId}
                      onChange={(e) => onMoveDevice(dev.id, e.target.value)}
                      className="text-[10px] font-pub-mono bg-[#f3e9d2] border border-[#1a1714]/40 rounded px-1 py-0.5 text-[#1a1714]"
                      title="Sposta telefono in un'altra squadra"
                    >
                      {allTeams.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          → {opt.name}
                        </option>
                      ))}
                    </select>
                  )}
                  {onRemoveDevice && (
                    <button
                      type="button"
                      onClick={() => onRemoveDevice(dev.id)}
                      className="p-0.5 rounded text-[#c83e2b] hover:bg-[#c83e2b] hover:text-[#f3e9d2]"
                      title="Scollega telefono"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
