import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  useGetSettings,
  useUpdateSettings,
  useTestWebhook,
  getGetSettingsQueryKey,
} from '@workspace/api-client-react';
import { Save, Zap } from 'lucide-react';

const teal = 'hsl(173 100% 45%)';
const dim = 'hsl(173 40% 45%)';

type PayloadType = 'diagnostic' | 'online' | 'offline';

const PREVIEW: Record<PayloadType, { title: string; desc: string; color: string }> = {
  diagnostic: {
    title: '⚡ WAVE HUB: SYSTEM DIAGNOSTIC',
    desc: 'TEST PING FROM WAVE HUB CONFIGURATION PANEL. IF YOU ARE READING THIS, THE UPLINK IS SECURE.',
    color: teal,
  },
  online: {
    title: '✅ GAME IS BACK ONLINE',
    desc: 'THE GAME IS NOW PLAYABLE. PLAYERS CAN JOIN AGAIN.',
    color: teal,
  },
  offline: {
    title: '🔴 GAME WENT OFFLINE',
    desc: 'THE GAME IS CURRENTLY NOT AVAILABLE.',
    color: '#ff4444',
  },
};

export default function Settings() {
  const queryClient = useQueryClient();
  const { data: settings } = useGetSettings({
    query: { queryKey: getGetSettingsQueryKey() },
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

  const testMutation = useTestWebhook();

  const preview = PREVIEW[payloadType];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-xl font-bold tracking-widest" style={{ color: teal }}>
          / SYSTEM CONFIGURATION
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* LEFT: Discord Integration */}
        <div className="card-dashed p-6">
          <h2 className="text-sm font-bold tracking-widest mb-1" style={{ color: teal }}>
            {'> DISCORD INTEGRATION'}
          </h2>
          <p className="text-xs tracking-wider mb-6" style={{ color: dim }}>
            CONFIGURE SYSTEM ALERTS DESTINATION
          </p>

          <div className="mb-4">
            <label className="block text-xs tracking-widest mb-2" style={{ color: dim }}>
              DISCORD WEBHOOK URL
            </label>
            <input
              type="text"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://discord.com/api/webhooks/..."
              className="w-full px-3 py-2 text-xs font-mono bg-transparent border outline-none focus:border-primary transition-colors"
              style={{
                borderColor: 'hsl(173 60% 20%)',
                color: teal,
                background: 'hsl(155 18% 4%)',
              }}
            />
            <p className="text-xs mt-1.5 tracking-wider" style={{ color: dim }}>
              LEAVE BLANK TO DISABLE ALERTS
            </p>
          </div>

          <button
            onClick={() => {
              setSaveStatus('idle');
              updateMutation.mutate({ data: { webhookUrl: webhookUrl || null } });
            }}
            disabled={updateMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 text-xs tracking-widest border transition-all hover:opacity-80 disabled:opacity-40"
            style={{ borderColor: teal, color: teal, background: 'hsl(173 100% 5%)' }}
          >
            <Save size={12} />
            {updateMutation.isPending ? 'SAVING...' : saveStatus === 'saved' ? 'SAVED ✓' : saveStatus === 'error' ? 'ERROR ✗' : 'SAVE CONFIGURATION'}
          </button>
        </div>

        {/* RIGHT: Webhook Tester */}
        <div className="card-dashed p-6">
          <h2 className="text-sm font-bold tracking-widest mb-1" style={{ color: teal }}>
            {'> WEBHOOK TESTER'}
          </h2>
          <p className="text-xs tracking-wider mb-6" style={{ color: dim }}>
            DIRECT BROWSER-TO-DISCORD PAYLOAD INJECTION
          </p>

          <div className="mb-4">
            <label className="block text-xs tracking-widest mb-2" style={{ color: dim }}>
              TARGET WEBHOOK URL
            </label>
            <input
              type="text"
              value={settings?.webhookUrl ?? ''}
              readOnly
              className="w-full px-3 py-2 text-xs font-mono bg-transparent border outline-none opacity-60"
              style={{
                borderColor: 'hsl(173 60% 20%)',
                color: teal,
                background: 'hsl(155 18% 4%)',
              }}
            />
          </div>

          <div className="mb-4">
            <label className="block text-xs tracking-widest mb-2" style={{ color: dim }}>
              PAYLOAD TYPE
            </label>
            <div className="flex gap-2">
              {(['diagnostic', 'online', 'offline'] as PayloadType[]).map((pt) => (
                <button
                  key={pt}
                  onClick={() => setPayloadType(pt)}
                  className="px-3 py-1.5 text-xs tracking-widest border transition-all"
                  style={{
                    borderColor: payloadType === pt ? teal : 'hsl(173 60% 20%)',
                    color: payloadType === pt ? teal : dim,
                    background: payloadType === pt ? 'hsl(173 100% 5%)' : 'transparent',
                  }}
                >
                  {pt === 'diagnostic' ? 'DIAGNOSTIC' : pt === 'online' ? 'ONLINE ALERT' : 'OFFLINE ALERT'}
                </button>
              ))}
            </div>
          </div>

          {/* Preview embed */}
          <div className="mb-5">
            <label className="block text-xs tracking-widest mb-2" style={{ color: dim }}>
              PREVIEW EMBED
            </label>
            <div
              className="p-3 text-xs"
              style={{
                background: 'hsl(155 18% 4%)',
                borderLeft: `3px solid ${preview.color}`,
                border: '1px solid hsl(173 60% 15%)',
                borderLeftColor: preview.color,
              }}
            >
              <div className="font-bold tracking-wider mb-1" style={{ color: preview.color }}>
                {preview.title}
              </div>
              <div className="tracking-wide leading-relaxed" style={{ color: dim }}>
                {preview.desc}
              </div>
            </div>
          </div>

          <button
            onClick={() => testMutation.mutate()}
            disabled={testMutation.isPending || !settings?.webhookUrl}
            className="w-full flex items-center justify-center gap-2 py-3 text-sm font-bold tracking-widest transition-all hover:opacity-80 disabled:opacity-30"
            style={{
              background: teal,
              color: 'hsl(173 100% 5%)',
            }}
          >
            <Zap size={14} />
            {testMutation.isPending ? 'FIRING...' : testMutation.isSuccess ? 'SENT ✓' : 'FIRE WEBHOOK'}
          </button>

          {testMutation.isError && (
            <p className="text-xs mt-2 tracking-wider text-center" style={{ color: '#ff4444' }}>
              FAILED — CHECK WEBHOOK URL
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
