import { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  useGetSettings,
  useUpdateSettings,
  useListAssets,
  getGetSettingsQueryKey,
  getListAssetsQueryKey,
} from '@workspace/api-client-react';
import { Save, Zap, Info } from 'lucide-react';

type PayloadType = 'diagnostic' | 'online' | 'offline';

function formatNum(n: number) {
  return n.toLocaleString('en-US');
}

/** Renders a Discord embed exactly as it will appear */
function DiscordEmbedPreview({ type, asset }: {
  type: PayloadType;
  asset?: { name: string; creator: string; playing: number; robloxUrl: string; discordInvite?: string | null } | null;
}) {
  const isDiag = type === 'diagnostic';
  const isOnline = type === 'online';

  const accentColor = (type === 'offline') ? '#ff4444' : '#00e5cc';

  const title = isDiag
    ? '🌊 WAVE HUB — Webhook Test'
    : isOnline
      ? `✅ ${asset?.name ?? 'Game'} is back ONLINE`
      : `🔴 ${asset?.name ?? 'Game'} went OFFLINE`;

  const desc = isDiag
    ? 'Your webhook is configured correctly and working.'
    : isOnline
      ? 'The game is now playable. Players can join again.'
      : 'The game is currently not available.';

  const inlineFields = isDiag ? [] : [
    { name: 'Owner', value: asset?.creator ?? '—' },
    { name: 'Players', value: asset ? formatNum(asset.playing) : '—' },
  ];

  const blockFields = isDiag ? [] : [
    { name: 'Roblox', value: asset?.robloxUrl ?? 'https://roblox.com/games/...' },
    ...(asset?.discordInvite ? [{ name: 'Discord', value: asset.discordInvite }] : []),
  ];

  const now = new Date();
  const timeStr = now.toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });

  return (
    <div
      style={{
        background: '#36393f',
        borderRadius: 4,
        overflow: 'hidden',
        fontFamily: 'sans-serif',
        fontSize: 13,
        color: '#dcddde',
      }}
    >
      {/* @everyone */}
      <div style={{ padding: '8px 12px 4px', color: '#7289da', fontSize: 12, fontWeight: 600 }}>
        @everyone
      </div>

      {/* Embed */}
      <div style={{ display: 'flex', margin: '0 8px 8px' }}>
        {/* Color strip */}
        <div style={{ width: 4, borderRadius: 4, background: accentColor, flexShrink: 0 }} />

        <div style={{ padding: '8px 12px', flex: 1, background: '#2f3136', borderRadius: '0 4px 4px 0' }}>
          {/* Title */}
          <div style={{ fontWeight: 700, color: '#fff', marginBottom: 4, fontSize: 14 }}>
            {title}
          </div>

          {/* Description */}
          <div style={{ color: '#b9bbbe', marginBottom: inlineFields.length ? 8 : 0, fontSize: 12, lineHeight: 1.5 }}>
            {desc}
          </div>

          {/* Inline fields */}
          {inlineFields.length > 0 && (
            <div style={{ display: 'flex', gap: 16, marginBottom: blockFields.length ? 8 : 4 }}>
              {inlineFields.map(f => (
                <div key={f.name}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#fff', marginBottom: 2 }}>{f.name}</div>
                  <div style={{ fontSize: 12, color: '#b9bbbe' }}>{f.value}</div>
                </div>
              ))}
            </div>
          )}

          {/* Block fields */}
          {blockFields.map(f => (
            <div key={f.name} style={{ marginBottom: 4 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#fff', marginBottom: 2 }}>{f.name}</div>
              <div style={{ fontSize: 12, color: '#00b0f4' }}>{f.value}</div>
            </div>
          ))}

          {/* Footer + timestamp */}
          <div style={{ marginTop: 8, fontSize: 11, color: '#72767d', display: 'flex', gap: 4, alignItems: 'center' }}>
            WAVE HUB Monitor · {timeStr}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Settings() {
  const queryClient = useQueryClient();
  const { data: settings } = useGetSettings({
    query: { queryKey: getGetSettingsQueryKey() },
  });
  const { data: assets = [] } = useListAssets({
    query: { queryKey: getListAssetsQueryKey() },
  });

  const [webhookUrl, setWebhookUrl] = useState('');
  const [payloadType, setPayloadType] = useState<PayloadType>('diagnostic');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved' | 'error'>('idle');

  useEffect(() => {
    if (settings?.webhookUrl) setWebhookUrl(settings.webhookUrl);
  }, [settings?.webhookUrl]);

  const updateMutation = useUpdateSettings({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
      },
      onError: () => setSaveStatus('error'),
    },
  });

  const [testStatus, setTestStatus] = useState<'idle' | 'firing' | 'sent' | 'error'>('idle');

  const fireWebhook = useCallback(async () => {
    setTestStatus('firing');
    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, '');
      const res = await fetch(`${base}/api/settings/test-webhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: payloadType }),
      });
      if (!res.ok) throw new Error('failed');
      setTestStatus('sent');
      setTimeout(() => setTestStatus('idle'), 3000);
    } catch {
      setTestStatus('error');
      setTimeout(() => setTestStatus('idle'), 3000);
    }
  }, [payloadType]);

  const previewAsset = [...assets].sort((a, b) => b.playing - a.playing)[0] ?? null;

  return (
    <div className="max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="mb-3">
          <h1 className="text-2xl font-bold tracking-widest text-primary">SYSTEM CONFIGURATION</h1>
        </div>
        <div className="w-full h-px bg-primary opacity-30"></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* LEFT: Discord Integration */}
        <div className="bg-[#101412] p-6 border border-[#12231f]">
          <h2 className="text-sm font-bold tracking-widest mb-1 text-primary">
            {'> DISCORD INTEGRATION'}
          </h2>
          <p className="text-xs tracking-wider mb-8 text-primary opacity-60">
            CONFIGURE SYSTEM ALERTS DESTINATION
          </p>

          <div className="mb-8">
            <label className="block text-xs tracking-widest mb-3 text-primary opacity-70">
              DISCORD WEBHOOK URL
            </label>
            <input
              type="text"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://discord.com/api/webhooks/..."
              className="w-full px-2 py-3 text-sm font-mono bg-transparent border-b border-b-primary/30 outline-none focus:border-b-primary transition-colors text-primary placeholder:opacity-30"
            />
            <p className="text-[10px] mt-2 tracking-wider text-primary opacity-50">
              LEAVE BLANK TO DISABLE ALERTS
            </p>
          </div>

          <button
            onClick={() => {
              setSaveStatus('idle');
              updateMutation.mutate({ data: { webhookUrl: webhookUrl || null } });
            }}
            disabled={updateMutation.isPending}
            className="flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-bold tracking-widest rounded-sm border border-primary transition-all bg-transparent text-primary hover:bg-primary hover:text-primary-foreground disabled:opacity-40"
          >
            <Save size={14} />
            {updateMutation.isPending ? 'SAVING...' : saveStatus === 'saved' ? 'SAVED ✓' : saveStatus === 'error' ? 'ERROR ✗' : 'SAVE CONFIGURATION'}
          </button>

          <div className="mt-8 pt-6 border-t border-[#12231f]">
            <div className="flex gap-3 p-4 bg-[#141b18] border-l-2 border-primary">
              <Info size={16} className="text-primary shrink-0 mt-0.5" />
              <div className="text-xs tracking-wider leading-relaxed text-primary opacity-80">
                ALERTS ARE SENT WHEN A GAME CHANGES STATUS.<br />
                SET A DISCORD WEBHOOK URL FROM YOUR SERVER SETTINGS.
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Webhook Tester */}
        <div className="bg-[#101412] p-6 border border-[#12231f]">
          <h2 className="text-sm font-bold tracking-widest mb-1 text-primary">
            {'> WEBHOOK TESTER'}
          </h2>
          <p className="text-xs tracking-wider mb-8 text-primary opacity-60">
            PREVIEW EXACT DISCORD MESSAGE BEFORE FIRING
          </p>

          <div className="mb-6">
            <label className="block text-xs tracking-widest mb-3 text-primary opacity-70">
              TARGET WEBHOOK URL
            </label>
            <input
              type="text"
              value={settings?.webhookUrl ?? ''}
              readOnly
              className="w-full px-2 py-2 text-sm font-mono bg-transparent border-b border-b-primary/20 outline-none opacity-40 text-primary"
            />
          </div>

          <div className="mb-8">
            <label className="block text-xs tracking-widest mb-3 text-primary opacity-70">
              PAYLOAD TYPE
            </label>
            <div className="flex w-full rounded-sm border border-primary/40 overflow-hidden">
              {(['diagnostic', 'online', 'offline'] as PayloadType[]).map((pt, idx, arr) => (
                <button
                  key={pt}
                  onClick={() => setPayloadType(pt)}
                  className={`flex-1 py-2 text-xs tracking-widest font-bold transition-all ${
                    idx !== arr.length - 1 ? 'border-r border-primary/40' : ''
                  } ${
                    payloadType === pt 
                      ? 'bg-primary text-primary-foreground' 
                      : 'bg-transparent text-primary hover:bg-primary/10'
                  }`}
                >
                  {pt === 'diagnostic' ? 'DIAGNOSTIC' : pt === 'online' ? 'ONLINE ALERT' : 'OFFLINE ALERT'}
                </button>
              ))}
            </div>
          </div>

          {/* Exact Discord preview */}
          <div className="mb-8">
            <label className="block text-xs tracking-widest mb-3 text-primary opacity-70">
              EXACT DISCORD PREVIEW
            </label>
            <DiscordEmbedPreview type={payloadType} asset={previewAsset} />
          </div>

          <button
            onClick={fireWebhook}
            disabled={testStatus === 'firing' || !settings?.webhookUrl}
            className="w-full flex items-center justify-center gap-2 py-3.5 text-xs font-bold tracking-widest transition-all hover:opacity-80 disabled:opacity-30 bg-primary text-primary-foreground rounded-sm hover:[box-shadow:0_0_15px_rgba(0,229,204,0.4)]"
          >
            <Zap size={14} />
            {testStatus === 'firing' ? 'FIRING...' : testStatus === 'sent' ? 'SENT ✓' : 'FIRE WEBHOOK'}
          </button>

          {testStatus === 'error' && (
            <p className="text-xs mt-3 tracking-wider text-center text-destructive">
              FAILED — CHECK WEBHOOK URL
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
