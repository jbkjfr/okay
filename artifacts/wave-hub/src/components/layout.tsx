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
    <div className="min-h-[100dvh] flex flex-col" style={{ background: 'hsl(155 18% 5%)' }}>
      {/* Top nav */}
      <nav
        className="flex items-center justify-between px-6 h-16 border-b relative z-10"
        style={{ 
          borderColor: 'hsl(173 60% 18%)', 
          background: 'hsl(155 20% 4%)',
          boxShadow: '0 1px 0 hsl(173 100% 45% / 0.25), 0 2px 20px hsl(173 100% 45% / 0.06)'
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-2 text-white font-mono font-bold text-sm tracking-widest">
          <span style={{ color: 'hsl(173 100% 55%)' }}>{'>_'}</span>
          <span>WAVE HUB</span>
          <span className="w-2 h-4 bg-white cursor-blink inline-block" />
        </div>

        {/* Nav links */}
        <div className="flex items-center gap-6 h-full">
          {navItems.map(({ label, path }) => {
            const active = path === '/' ? location === '/' : location.startsWith(path);
            return (
              <Link key={path} href={path} className="h-full flex items-center group relative">
                <span
                  className="text-xs font-mono tracking-widest transition-colors h-full flex items-center relative"
                  style={{
                    color: active ? 'hsl(173 100% 45%)' : 'hsl(173 40% 45%)',
                  }}
                >
                  <span className="opacity-0 group-hover:opacity-50 transition-opacity mr-1">[</span>
                  {label.toUpperCase()}
                  <span className="opacity-0 group-hover:opacity-50 transition-opacity ml-1">]</span>
                  
                  {active && (
                    <span 
                      className="absolute bottom-0 left-0 right-0 h-[2px]" 
                      style={{ background: 'hsl(173 100% 45%)' }}
                    />
                  )}
                </span>
              </Link>
            );
          })}
        </div>

        {/* Status indicator */}
        <div className="flex items-center gap-2 text-xs font-mono tracking-widest" style={{ color: 'hsl(173 100% 45%)' }}>
          <span
            className="w-2 h-2 rounded-full pulse-online inline-block"
            style={{ 
              background: 'hsl(173 100% 45%)',
              boxShadow: '0 0 8px hsl(173 100% 45% / 0.8)'
            }}
          />
          SYSTEM ONLINE
        </div>
      </nav>

      {/* Content */}
      <main className="flex-1 p-6 lg:p-8">
        {children}
      </main>
    </div>
  );
}
