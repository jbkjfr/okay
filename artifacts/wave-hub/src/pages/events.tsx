import {
  useListEvents,
  getListEventsQueryKey,
} from '@workspace/api-client-react';
import type { Event } from '@workspace/api-client-react';
import { ArrowUp, ArrowDown, Plus, Minus, Send, Zap } from 'lucide-react';

type EventType = Event['eventType'];

const EVENT_CONFIG: Record<EventType, { icon: React.ReactNode; colorClass: string; textClass: string }> = {
  status_online: { icon: <ArrowUp size={14} />, colorClass: 'text-primary bg-primary/10', textClass: 'text-[#e6a144]' },
  status_offline: { icon: <ArrowDown size={14} />, colorClass: 'text-destructive bg-destructive/10', textClass: 'text-[#e6a144]' },
  asset_added: { icon: <Plus size={14} />, colorClass: 'text-[#4488ff] bg-[#4488ff]/10', textClass: 'text-[#7be888]' },
  asset_removed: { icon: <Minus size={14} />, colorClass: 'text-[#ff8844] bg-[#ff8844]/10', textClass: 'text-destructive' },
  webhook_sent: { icon: <Send size={14} />, colorClass: 'text-[#aa44ff] bg-[#aa44ff]/10', textClass: 'text-primary/70' },
  test_webhook: { icon: <Zap size={14} />, colorClass: 'text-muted-foreground bg-muted-foreground/10', textClass: 'text-[#4488ff]' },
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
    <div className="max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="mb-3">
          <h1 className="text-2xl font-bold tracking-widest text-primary">
            SYSTEM LOG
          </h1>
          <p className="text-[11px] mt-1.5 tracking-widest text-primary opacity-60">
            {events.length} EVENTS RECORDED
          </p>
        </div>
        <div className="w-full h-px bg-primary opacity-30"></div>
      </div>

      {isLoading ? (
        <div className="text-xs tracking-widest text-primary opacity-50">LOADING...</div>
      ) : events.length === 0 ? (
        <div className="p-16 text-center bg-[#101412] border border-[#12231f] text-primary opacity-60">
          <p className="text-sm font-bold tracking-widest">NO EVENTS RECORDED</p>
        </div>
      ) : (
        <div className="overflow-hidden bg-[#101412] border border-[#12231f]">
          {/* Table header */}
          <div
            className="grid gap-4 text-[10px] font-bold tracking-widest px-6 py-3 bg-[#111614] border-b border-primary/20 text-primary opacity-60"
            style={{
              gridTemplateColumns: '80px 220px 220px 1fr',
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
                colorClass: 'text-muted-foreground bg-muted-foreground/10',
                textClass: 'text-primary/70',
              };
              
              const isEven = idx % 2 === 0;
              
              return (
                <div
                  key={event.id}
                  className={`grid gap-4 px-6 py-3.5 text-xs tracking-wider items-center transition-colors hover:bg-primary/5 border-b border-[#12231f] ${
                    isEven ? 'bg-transparent' : 'bg-[#121815]'
                  }`}
                  style={{
                    gridTemplateColumns: '80px 220px 220px 1fr',
                  }}
                >
                  <div className={`w-[30px] h-[30px] rounded-full flex items-center justify-center ${cfg.colorClass}`}>
                    {cfg.icon}
                  </div>
                  <span className="text-primary opacity-50 font-mono text-[11px]">{formatTimestamp(event.createdAt)}</span>
                  <span className={event.assetName ? 'text-primary font-bold drop-shadow-[0_0_8px_rgba(0,229,204,0.4)]' : 'text-primary opacity-30'}>
                    {event.assetName ? event.assetName.toUpperCase() : '-'}
                  </span>
                  <span className={`font-mono text-[11px] ${cfg.textClass}`}>
                    {event.message.toUpperCase()}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
