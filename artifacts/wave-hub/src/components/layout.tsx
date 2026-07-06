import { Link, useLocation } from 'wouter';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();

  const navItems = [
    { label: 'Monitor', path: '/' },
    { label: 'History', path: '/events' },
    { label: 'Settings', path: '/settings' },
  ];

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'hsl(155 18% 5%)' }}>
      {/* Top nav */}
      <nav
        className="flex items-center justify-between px-6 py-4 border-b relative z-10"
        style={{ 
          borderColor: 'hsl(173 60% 18%)', 
          background: 'hsl(155 20% 4%)',
          boxShadow: '0 4px 20px rgba(0,229,204,0.05)'
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-2 text-primary font-mono font-bold text-sm tracking-widest">
          <span className="text-primary">{'>_'}</span>
          <span>WAVE HUB</span>
        </div>

        {/* Nav links */}
        <div className="flex items-center gap-1">
          {navItems.map(({ label, path }) => {
            const active = path === '/' ? location === '/' : location.startsWith(path);
            return (
              <Link key={path} href={path}>
                <span
                  className="px-3 py-1 text-xs font-mono tracking-widest cursor-pointer transition-colors"
                  style={{
                    color: 'hsl(173 100% 45%)',
                    border: active ? '1px solid hsl(173 100% 45%)' : '1px solid transparent',
                    background: active ? 'hsl(173 100% 5%)' : 'transparent',
                  }}
                >
                  [{label.toUpperCase()}]
                </span>
              </Link>
            );
          })}
        </div>

        {/* Status indicator */}
        <div className="flex items-center gap-2 text-xs font-mono tracking-widest" style={{ color: 'hsl(173 100% 45%)' }}>
          <span
            className="w-2 h-2 rounded-full pulse-online inline-block"
            style={{ background: 'hsl(173 100% 45%)' }}
          />
          SYSTEM ONLINE
        </div>
      </nav>

      {/* Content */}
      <main className="flex-1 p-6">
        {children}
      </main>
    </div>
  );
}
