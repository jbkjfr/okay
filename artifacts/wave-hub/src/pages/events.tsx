import {
  useListEvents,
  getListEventsQueryKey,
} from '@workspace/api-client-react';
import type { Event } from '@workspace/api-client-react';
import { ArrowUp, ArrowDown, Plus, Minus, Send, Zap } from 'lucide-react';

const teal = 'hsl(173 100% 45%)';
const dim = 'hsl(173 40% 45%)';

type EventType = Event['eventType'];

const EVENT_CONFIG: Record<EventType, { icon: React.ReactNode; color: string }> = {
  status_online: { icon: <ArrowUp size={14} />, color: teal },
  status_offline: { icon: <ArrowDown size={14} />, color: '#ff4444' },
  asset_added: { icon: <Plus size={14} />, color: '#4488ff' },
  asset_removed: { icon: <Minus size={14} />, color: '#ff8844' },
  webhook_sent: { icon: <Send size={14} />, color: '#aa44ff' },
  test_webhook: { icon: <Zap size={14} />, color: dim },
};

function formatTimestamp(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString('en-US', {
    month: '2-digit', day: '2-digit', year: 'numeric',
    hour: 'numeric', minute: '2-digit', second: '2-digit',
    hour12: true,
  }).replace(',', '');
}

export default function Events() {
  const { data: events = [], isLoading } = useListEvents({
    query: {
      queryKey: getListEventsQueryKey(),
      refetchInterval: 5000,
      refetchOnWindowFocus: true,
    },
  });

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-bold tracking-widest" style={{ color: teal }}>
          / SYSTEM LOG
        </h1>
        <p className="text-xs mt-1 tracking-widest" style={{ color: dim }}>
          {events.length} EVENTS RECORDED
        </p>
      </div>

      {isLoading ? (
        <div className="text-xs tracking-widest" style={{ color: dim }}>LOADING...</div>
      ) : events.length === 0 ? (
        <div className="card-dashed p-12 text-center" style={{ color: dim }}>
          <p className="text-sm tracking-widest">NO EVENTS RECORDED</p>
        </div>
      ) : (
        <div className="card-dashed overflow-hidden">
          {/* Table header */}
          <div
            className="grid gap-3 text-xs tracking-widest px-[18px] py-3"
            style={{
              color: dim,
              borderBottom: '1px dashed hsl(173 60% 18%)',
              gridTemplateColumns: '60px 220px 200px 1fr',
            }}
          >
            <span>TYPE</span>
            <span>TIMESTAMP (UTC)</span>
            <span>ASSET</span>
            <span>MESSAGE</span>
          </div>

          {/* Rows */}
          <div>
            {events.map((event, idx) => {
              const cfg = EVENT_CONFIG[event.eventType] ?? {
                icon: <Zap size={14} />,
                color: dim,
              };
              return (
                <div
                  key={event.id}
                  className="grid gap-3 px-[18px] py-4 text-xs tracking-wider items-center transition-colors hover:bg-white/5"
                  style={{
                    gridTemplateColumns: '60px 220px 200px 1fr',
                    borderBottom: idx < events.length - 1 ? '1px solid hsl(173 60% 10%)' : 'none',
                    color: teal,
                  }}
                >
                  <span style={{ color: cfg.color }}>{cfg.icon}</span>
                  <span style={{ color: dim }}>{formatTimestamp(event.createdAt)}</span>
                  <span>{event.assetName ? event.assetName.toUpperCase() : '-'}</span>
                  <span style={{ color: cfg.color }}>{event.message.toUpperCase()}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
