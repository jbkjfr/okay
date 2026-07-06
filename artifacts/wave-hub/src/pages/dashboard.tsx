import { useQueryClient } from '@tanstack/react-query';
import {
  useListAssets,
  getListAssetsQueryKey,
  useDeleteAsset,
  useRefreshAsset,
} from '@workspace/api-client-react';
import { RefreshCw, Trash2, ExternalLink, MessageSquare } from 'lucide-react';

function formatNum(n: number) {
  return n.toLocaleString('en-US');
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { data: assets = [], isLoading } = useListAssets({
    query: {
      queryKey: getListAssetsQueryKey(),
      refetchInterval: 60000,
    },
  });

  const deleteMutation = useDeleteAsset({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListAssetsQueryKey() }),
    },
  });

  const refreshMutation = useRefreshAsset({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListAssetsQueryKey() }),
    },
  });

  const teal = 'hsl(173 100% 45%)';
  const dim = 'hsl(173 40% 45%)';

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-bold tracking-widest" style={{ color: teal }}>
          / MONITOR
        </h1>
        <p className="text-xs mt-1 tracking-widest" style={{ color: dim }}>
          {assets.length} ASSETS MONITORED
        </p>
      </div>

      {isLoading ? (
        <div className="text-xs tracking-widest" style={{ color: dim }}>
          LOADING...
        </div>
      ) : assets.length === 0 ? (
        <div
          className="p-12 text-center card-dashed"
          style={{ color: dim }}
        >
          <p className="text-sm tracking-widest">NO ASSETS MONITORED</p>
          <p className="text-xs mt-2 tracking-wider">ADD GAMES VIA SETTINGS OR DATABASE.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...assets].sort((a, b) => b.playing - a.playing).map((asset) => {
            const isOnline = asset.status === 'online';
            const isOffline = asset.status === 'offline';
            const statusColor = isOnline ? teal : isOffline ? '#ff4444' : dim;

            return (
              <div key={asset.id} className="card-dashed p-4 transition-colors">
                {/* Card header */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0 flex-1">
                    <div
                      className="text-sm font-bold tracking-wider truncate"
                      style={{ color: teal }}
                    >
                      {'> '}
                      {asset.name.toUpperCase()}
                    </div>
                    <div className="text-xs mt-0.5 tracking-wider" style={{ color: dim }}>
                      BY [{asset.creator.toUpperCase()}]
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Status badge */}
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

                    {/* Refresh */}
                    <button
                      onClick={() => refreshMutation.mutate({ id: asset.id })}
                      disabled={refreshMutation.isPending}
                      className="p-1 transition-opacity hover:opacity-60"
                      style={{ color: dim }}
                      title="Refresh"
                    >
                      <RefreshCw size={12} className={refreshMutation.isPending ? 'animate-spin' : ''} />
                    </button>

                    {/* Delete */}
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
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 mb-4">
                  <div>
                    <div className="text-xs tracking-widest mb-0.5" style={{ color: dim }}>
                      PLAYING
                    </div>
                    <div className="text-lg font-bold tracking-wider" style={{ color: teal }}>
                      {formatNum(asset.playing)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs tracking-widest mb-0.5" style={{ color: dim }}>
                      MAX PLAYERS
                    </div>
                    <div className="text-lg font-bold tracking-wider" style={{ color: teal }}>
                      {formatNum(asset.maxPlayers)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs tracking-widest mb-0.5" style={{ color: dim }}>
                      VISITS
                    </div>
                    <div className="text-base font-bold tracking-wider" style={{ color: teal }}>
                      {formatNum(asset.visits)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs tracking-widest mb-0.5" style={{ color: dim }}>
                      FAVORITES
                    </div>
                    <div className="text-base font-bold tracking-wider" style={{ color: teal }}>
                      {formatNum(asset.favorites)}
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div
                  className="flex items-center justify-between text-xs tracking-wider mb-3 pt-2"
                  style={{ color: dim, borderTop: '1px dashed hsl(173 60% 18%)' }}
                >
                  <span>□ AUTO REFRESH: ON</span>
                  <span>LST_UPD: {formatTime(asset.updatedAt)}</span>
                </div>

                {/* Links */}
                <div className="flex items-center gap-4 text-xs tracking-wider" style={{ color: teal }}>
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
