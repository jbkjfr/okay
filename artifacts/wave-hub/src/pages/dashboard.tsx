import { useState, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  useListAssets,
  getListAssetsQueryKey,
  useDeleteAsset,
  useCreateAsset,
} from '@workspace/api-client-react';
import { RefreshCw, Trash2, ExternalLink, MessageSquare, ArrowRight, X, Clock } from 'lucide-react';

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

  const [refreshingIds, setRefreshingIds] = useState<Set<number>>(new Set());
  // Use a ref so intervals always call the latest version without stale closures
  const refreshingIdsRef = useRef(refreshingIds);
  refreshingIdsRef.current = refreshingIds;
  const queryClientRef = useRef(queryClient);
  queryClientRef.current = queryClient;

  const handleRefresh = useRef(async (id: number) => {
    if (refreshingIdsRef.current.has(id)) return;
    setRefreshingIds(prev => new Set([...prev, id]));
    try {
      const base = (import.meta.env.BASE_URL as string).replace(/\/$/, '');
      await fetch(`${base}/api/assets/${id}/refresh`, { method: 'POST' });
      await queryClientRef.current.refetchQueries({ queryKey: getListAssetsQueryKey() });
    } catch {
      // silent fail — will retry next interval
    } finally {
      setRefreshingIds(prev => { const s = new Set(prev); s.delete(id); return s; });
    }
  }).current;

  // Per-card auto-refresh every 5 s, staggered by index so they don't all fire at once
  const assetIdKey = assets.map(a => a.id).join(',');
  useEffect(() => {
    const ids = assetIdKey ? assetIdKey.split(',').map(Number) : [];
    const timers: ReturnType<typeof setTimeout>[] = [];
    const intervals: ReturnType<typeof setInterval>[] = [];

    ids.forEach((id, i) => {
      const t = setTimeout(() => {
        handleRefresh(id);
        const iv = setInterval(() => handleRefresh(id), 5000);
        intervals.push(iv);
      }, i * 1200);
      timers.push(t);
    });

    return () => {
      timers.forEach(clearTimeout);
      intervals.forEach(clearInterval);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetIdKey]);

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

  function handleAdd() {
    setAddError('');
    if (!robloxUrl.trim()) { setAddError('ROBLOX URL IS REQUIRED'); return; }
    createMutation.mutate({
      data: { robloxUrl: robloxUrl.trim(), discordInvite: discordInvite.trim() || null },
    });
  }

  return (
    <div className="max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h1 className="text-2xl font-bold tracking-widest text-primary">MONITOR</h1>
            <p className="text-[11px] mt-1.5 tracking-widest opacity-60 text-primary">
              {assets.length} ASSETS MONITORED
            </p>
          </div>
          <button
            onClick={() => { setShowAdd(v => !v); setAddError(''); }}
            className={`flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold tracking-widest rounded-sm border border-primary transition-all ${
              showAdd 
                ? 'bg-primary text-primary-foreground' 
                : 'bg-transparent text-primary hover:bg-primary hover:text-primary-foreground'
            }`}
          >
            {showAdd ? <X size={14} /> : <ArrowRight size={14} />}
            {showAdd ? 'CANCEL' : 'ADD GAME'}
          </button>
        </div>
        <div className="w-full h-px bg-primary opacity-30"></div>
      </div>

      {/* Add game panel */}
      {showAdd && (
        <div className="p-5 mb-8 relative bg-[#101412] border-l-2 border-primary shadow-lg">
          <div className="flex flex-col sm:flex-row gap-5 items-end">
            <div className="flex-1 min-w-0 w-full">
              <label className="block text-xs tracking-wider mb-2 text-primary opacity-70">
                ROBLOX URL <span className="text-primary opacity-100">*</span>
              </label>
              <input
                type="text"
                value={robloxUrl}
                onChange={e => setRobloxUrl(e.target.value)}
                placeholder="https://www.roblox.com/games/123456/..."
                onKeyDown={e => e.key === 'Enter' && handleAdd()}
                className="w-full px-2 py-2 text-sm font-mono bg-transparent border-b border-b-primary/30 outline-none focus:border-b-primary transition-colors text-primary placeholder:opacity-30"
              />
            </div>
            <div className="flex-1 min-w-0 w-full">
              <label className="block text-xs tracking-wider mb-2 text-primary opacity-70">
                DISCORD INVITE <span className="opacity-50">(OPTIONAL)</span>
              </label>
              <input
                type="text"
                value={discordInvite}
                onChange={e => setDiscordInvite(e.target.value)}
                placeholder="https://discord.gg/..."
                onKeyDown={e => e.key === 'Enter' && handleAdd()}
                className="w-full px-2 py-2 text-sm font-mono bg-transparent border-b border-b-primary/30 outline-none focus:border-b-primary transition-colors text-primary placeholder:opacity-30"
              />
            </div>
            <div className="flex flex-col justify-end w-full sm:w-auto mt-4 sm:mt-0">
              <button
                onClick={handleAdd}
                disabled={createMutation.isPending}
                className="px-6 py-2 text-xs font-bold tracking-widest rounded-sm transition-all bg-primary text-primary-foreground hover:opacity-80 disabled:opacity-40 whitespace-nowrap h-[37px]"
              >
                {createMutation.isPending ? 'FETCHING...' : 'ADD GAME'}
              </button>
            </div>
          </div>
          {addError && (
            <p className="text-xs mt-3 tracking-wider text-destructive">{addError}</p>
          )}
        </div>
      )}

      {isLoading ? (
        <div className="text-xs tracking-widest text-primary opacity-50">LOADING...</div>
      ) : assets.length === 0 ? (
        <div className="p-16 text-center bg-[#101412] border border-[#12231f] text-primary opacity-60">
          <p className="text-sm tracking-widest mb-2 font-bold">NO ASSETS MONITORED</p>
          <p className="text-xs tracking-wider">CLICK ADD GAME ABOVE TO BEGIN.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...assets].sort((a, b) => b.playing - a.playing).map((asset) => {
            const isOnline = asset.status === 'online';
            const isOffline = asset.status === 'offline';
            
            const statusColorClass = isOnline 
              ? 'text-primary border-primary/30 bg-primary/10' 
              : isOffline 
                ? 'text-destructive border-destructive/30 bg-destructive/10' 
                : 'text-muted-foreground border-muted-foreground/30 bg-muted-foreground/10';
            const dotColorClass = isOnline ? 'bg-primary pulse-online' : isOffline ? 'bg-destructive' : 'bg-muted-foreground';
            const barColorClass = isOnline ? 'bg-primary' : isOffline ? 'bg-destructive' : 'bg-muted-foreground';

            return (
              <div 
                key={asset.id} 
                className="relative overflow-hidden bg-[#101412] p-5 pl-[24px] flex flex-col transition-all duration-300 hover:border-primary/40 hover:[box-shadow:0_0_20px_rgba(0,229,204,0.06)] border border-[#12231f]"
              >
                {/* Accent bar */}
                <div className={`absolute left-0 top-0 bottom-0 w-[3px] ${barColorClass}`} />

                {/* Card header */}
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold tracking-wider truncate text-white">
                      {asset.name.toUpperCase()}
                    </div>
                    <div className="text-[10px] mt-1 tracking-wider text-primary opacity-60">
                      BY {asset.creator.toUpperCase()}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className={`flex items-center gap-1.5 px-2 py-0.5 text-[10px] tracking-widest border rounded-full font-bold ${statusColorClass}`}>
                      <span className={`w-1.5 h-1.5 rounded-full inline-block ${dotColorClass}`} />
                      {asset.status.toUpperCase()}
                    </div>
                    <button
                      onClick={() => handleRefresh(asset.id)}
                      disabled={refreshingIds.has(asset.id)}
                      className="p-1.5 transition-all text-primary opacity-40 hover:opacity-100 rounded-full hover:bg-primary/10"
                      title="REFRESH"
                    >
                      <RefreshCw size={13} className={refreshingIds.has(asset.id) ? 'animate-spin' : ''} />
                    </button>
                    <button
                      onClick={() => deleteMutation.mutate({ id: asset.id })}
                      disabled={deleteMutation.isPending}
                      className="p-1.5 transition-all text-destructive opacity-40 hover:opacity-100 hover:bg-destructive/10 rounded-full"
                      title="REMOVE"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {/* Separator line */}
                <div className="w-full h-px mb-5" style={{ background: 'hsl(173 60% 12%)' }} />

                {/* Stats grid */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-5 mb-6 flex-1">
                  <div>
                    <div className="stat-label mb-1">PLAYING</div>
                    <div className="stat-value">{formatNum(asset.playing)}</div>
                  </div>
                  <div>
                    <div className="stat-label mb-1">MAX PLAYERS</div>
                    <div className="stat-value">{formatNum(asset.maxPlayers)}</div>
                  </div>
                  <div>
                    <div className="stat-label mb-1">VISITS</div>
                    <div className="stat-value">{formatNum(asset.visits)}</div>
                  </div>
                  <div>
                    <div className="stat-label mb-1">FAVORITES</div>
                    <div className="stat-value">{formatNum(asset.favorites)}</div>
                  </div>
                </div>

                {/* Footer metadata */}
                <div className="flex items-center justify-between text-[10px] tracking-wider mb-4 text-primary opacity-60">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse-dot" />
                    LIVE
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock size={11} />
                    {formatTime(asset.updatedAt)}
                  </div>
                </div>

                {/* Links separator */}
                <div className="w-full h-px mb-4" style={{ background: 'hsl(173 60% 12%)' }} />

                {/* Links */}
                <div className="flex items-center gap-3">
                  <a
                    href={asset.robloxUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-pill flex-1"
                  >
                    OPEN IN ROBLOX <ExternalLink size={12} />
                  </a>
                  {asset.discordInvite && (
                    <a
                      href={asset.discordInvite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link-pill flex-1"
                    >
                      DISCORD INVITE <MessageSquare size={12} />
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
