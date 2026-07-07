import { useState, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  useListAssets,
  getListAssetsQueryKey,
  useDeleteAsset,
  useRefreshAsset,
  useCreateAsset,
} from '@workspace/api-client-react';
import { RefreshCw, Trash2, ExternalLink, MessageSquare, Plus, X } from 'lucide-react';

function formatNum(n: number) {
  return n.toLocaleString('en-US');
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-US', { hour12: true, hour: 'numeric', minute: '2-digit', second: '2-digit' });
}

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { data: assets = [], isLoading } = useListAssets({
    query: { queryKey: getListAssetsQueryKey(), refetchInterval: 5000, refetchOnWindowFocus: true },
  });

  const deleteMutation = useDeleteAsset({
    mutation: { onSuccess: () => queryClient.refetchQueries({ queryKey: getListAssetsQueryKey() }) },
  });
  const refreshMutation = useRefreshAsset();
  const [refreshingIds, setRefreshingIds] = useState<Set<number>>(new Set());

  const assetsRef = useRef(assets);
  assetsRef.current = assets;
  const refreshingIdsRef = useRef(refreshingIds);
  refreshingIdsRef.current = refreshingIds;

  async function handleRefresh(id: number) {
    setRefreshingIds(prev => new Set([...prev, id]));
    try {
      await refreshMutation.mutateAsync({ id });
      await queryClient.refetchQueries({ queryKey: getListAssetsQueryKey() });
    } finally {
      setRefreshingIds(prev => { const s = new Set(prev); s.delete(id); return s; });
    }
  }

  // Auto-refresh every card every 5 seconds, staggered by index
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const intervals: ReturnType<typeof setInterval>[] = [];

    function scheduleCard(id: number, delay: number) {
      const t = setTimeout(() => {
        const iv = setInterval(() => {
          if (!refreshingIdsRef.current.has(id)) {
            handleRefresh(id);
          }
        }, 5000);
        intervals.push(iv);
        // fire immediately after initial delay
        if (!refreshingIdsRef.current.has(id)) handleRefresh(id);
      }, delay);
      timers.push(t);
    }

    assetsRef.current.forEach((asset, i) => scheduleCard(asset.id, i * 1000));

    return () => {
      timers.forEach(clearTimeout);
      intervals.forEach(clearInterval);
    };
  // Re-run when the set of asset IDs changes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assets.map(a => a.id).join(',')]);

  const createMutation = useCreateAsset({
    mutation: {
      onSuccess: () => {
        queryClient.refetchQueries({ queryKey: getListAssetsQueryKey() });
        setRobloxUrl('');
        setDiscordInvite('');
        setAddError('');
        setShowAdd(false);
      },
      onError: (err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Failed to add game';
        setAddError(msg.toUpperCase());
      },
    },
  });

  const [showAdd, setShowAdd] = useState(false);
  const [robloxUrl, setRobloxUrl] = useState('');
  const [discordInvite, setDiscordInvite] = useState('');
  const [addError, setAddError] = useState('');

  const teal = 'hsl(173 100% 45%)';
  const dim = 'hsl(173 40% 45%)';

  function handleAdd() {
    setAddError('');
    if (!robloxUrl.trim()) { setAddError('ROBLOX URL IS REQUIRED'); return; }
    createMutation.mutate({
      data: { robloxUrl: robloxUrl.trim(), discordInvite: discordInvite.trim() || null },
    });
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold tracking-widest" style={{ color: teal }}>/ MONITOR</h1>
          <p className="text-xs mt-1 tracking-widest" style={{ color: dim }}>
            {assets.length} ASSETS MONITORED
          </p>
        </div>
        <button
          onClick={() => { setShowAdd(v => !v); setAddError(''); }}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs tracking-widest border transition-all hover:opacity-80"
          style={{ borderColor: teal, color: teal, background: showAdd ? 'hsl(173 100% 5%)' : 'transparent' }}
        >
          {showAdd ? <X size={11} /> : <Plus size={11} />}
          {showAdd ? 'CANCEL' : 'ADD GAME'}
        </button>
      </div>

      {/* Add game panel */}
      {showAdd && (
        <div className="card-dashed p-4 mb-5">
          <p className="text-xs tracking-widest mb-3" style={{ color: dim }}>
            {'> NEW ASSET'}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 items-start">
            <div className="flex-1 min-w-0">
              <label className="block text-xs tracking-wider mb-1" style={{ color: dim }}>
                ROBLOX URL <span style={{ color: teal }}>*</span>
              </label>
              <input
                type="text"
                value={robloxUrl}
                onChange={e => setRobloxUrl(e.target.value)}
                placeholder="https://www.roblox.com/games/123456/..."
                onKeyDown={e => e.key === 'Enter' && handleAdd()}
                className="w-full px-3 py-2 text-xs font-mono bg-transparent border outline-none focus:border-primary transition-colors"
                style={{ borderColor: 'hsl(173 60% 20%)', color: teal, background: 'hsl(155 18% 4%)' }}
              />
            </div>
            <div className="flex-1 min-w-0">
              <label className="block text-xs tracking-wider mb-1" style={{ color: dim }}>
                DISCORD INVITE <span style={{ color: dim }}>(OPTIONAL)</span>
              </label>
              <input
                type="text"
                value={discordInvite}
                onChange={e => setDiscordInvite(e.target.value)}
                placeholder="https://discord.gg/..."
                onKeyDown={e => e.key === 'Enter' && handleAdd()}
                className="w-full px-3 py-2 text-xs font-mono bg-transparent border outline-none focus:border-primary transition-colors"
                style={{ borderColor: 'hsl(173 60% 20%)', color: teal, background: 'hsl(155 18% 4%)' }}
              />
            </div>
            <div className="flex flex-col justify-end">
              <label className="block text-xs tracking-wider mb-1 opacity-0 select-none">ADD</label>
              <button
                onClick={handleAdd}
                disabled={createMutation.isPending}
                className="px-4 py-2 text-xs tracking-widest transition-all hover:opacity-80 disabled:opacity-40 whitespace-nowrap"
                style={{ background: teal, color: 'hsl(173 100% 5%)' }}
              >
                {createMutation.isPending ? 'FETCHING...' : 'ADD GAME'}
              </button>
            </div>
          </div>
          {addError && (
            <p className="text-xs mt-2 tracking-wider" style={{ color: '#ff4444' }}>{addError}</p>
          )}
        </div>
      )}

      {isLoading ? (
        <div className="text-xs tracking-widest" style={{ color: dim }}>LOADING...</div>
      ) : assets.length === 0 ? (
        <div className="p-12 text-center card-dashed" style={{ color: dim }}>
          <p className="text-sm tracking-widest">NO ASSETS MONITORED</p>
          <p className="text-xs mt-2 tracking-wider">CLICK + ADD GAME ABOVE TO BEGIN.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...assets].sort((a, b) => b.playing - a.playing).map((asset) => {
            const isOnline = asset.status === 'online';
            const isOffline = asset.status === 'offline';
            const statusColor = isOnline ? teal : isOffline ? '#ff4444' : dim;

            return (
              <div key={asset.id} className="card-dashed p-5 transition-all hover:shadow-[0_0_12px_rgba(0,229,204,0.08)] flex flex-col">
                {/* Card header */}
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold tracking-wider truncate" style={{ color: teal }}>
                      {'> '}{asset.name.toUpperCase()}
                    </div>
                    <div className="text-xs mt-0.5 tracking-wider" style={{ color: dim }}>
                      BY [{asset.creator.toUpperCase()}]
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div
                      className="flex items-center gap-1.5 px-2 py-0.5 text-xs tracking-widest border"
                      style={{ color: statusColor, borderColor: statusColor }}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full inline-block ${isOnline ? 'pulse-online' : ''}`}
                        style={{ background: statusColor }}
                      />
                      {asset.status.toUpperCase()}
                    </div>
                    <button
                      onClick={() => handleRefresh(asset.id)}
                      disabled={refreshingIds.has(asset.id)}
                      className="p-1 transition-opacity hover:opacity-60"
                      style={{ color: dim }}
                      title="Refresh"
                    >
                      <RefreshCw size={12} className={refreshingIds.has(asset.id) ? 'animate-spin' : ''} />
                    </button>
                    <button
                      onClick={() => deleteMutation.mutate({ id: asset.id })}
                      disabled={deleteMutation.isPending}
                      className="p-1 transition-opacity hover:opacity-60"
                      style={{ color: '#ff4444' }}
                      title="Remove"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>

                {/* Stats grid */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-4 mb-4 flex-1">
                  <div>
                    <div className="text-xs tracking-widest mb-1 opacity-70" style={{ color: dim }}>PLAYING</div>
                    <div className="text-xl font-bold tracking-wider" style={{ color: teal }}>{formatNum(asset.playing)}</div>
                  </div>
                  <div>
                    <div className="text-xs tracking-widest mb-1 opacity-70" style={{ color: dim }}>MAX PLAYERS</div>
                    <div className="text-xl font-bold tracking-wider" style={{ color: teal }}>{formatNum(asset.maxPlayers)}</div>
                  </div>
                  <div>
                    <div className="text-xs tracking-widest mb-1 opacity-70" style={{ color: dim }}>VISITS</div>
                    <div className="text-xl font-bold tracking-wider" style={{ color: teal }}>{formatNum(asset.visits)}</div>
                  </div>
                  <div>
                    <div className="text-xs tracking-widest mb-1 opacity-70" style={{ color: dim }}>FAVORITES</div>
                    <div className="text-xl font-bold tracking-wider" style={{ color: teal }}>{formatNum(asset.favorites)}</div>
                  </div>
                </div>

                {/* Footer */}
                <div
                  className="flex items-center justify-between text-xs tracking-wider mb-3 mt-6 pt-3"
                  style={{ color: dim, borderTop: '1px dashed hsl(173 60% 18%)' }}
                >
                  <span>□ AUTO REFRESH: ON</span>
                  <span>LST_UPD: {formatTime(asset.updatedAt)}</span>
                </div>

                {/* Links */}
                <div 
                  className="flex items-center gap-4 text-xs tracking-wider font-bold pt-3" 
                  style={{ color: teal, borderTop: '1px dashed hsl(173 60% 18%)' }}
                >
                  <a
                    href={asset.robloxUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 hover:opacity-60 transition-opacity"
                  >
                    OPEN IN ROBLOX <ExternalLink size={10} />
                  </a>
                  {asset.discordInvite && (
                    <a
                      href={asset.discordInvite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 hover:opacity-60 transition-opacity"
                    >
                      DISCORD INVITE <MessageSquare size={10} />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
