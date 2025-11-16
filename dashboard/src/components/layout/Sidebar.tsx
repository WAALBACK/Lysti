import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, BarChart2, Share2, Upload, Settings, CreditCard } from 'lucide-react';

const navItems = [
  { icon: Home, label: 'Home', href: '/dashboard' },
  { icon: BarChart2, label: 'Optimize', href: '/dashboard/optimize' },
  { icon: Share2, label: 'Compare', href: '/dashboard/compare' },
  { icon: Upload, label: 'Upload', href: '/dashboard/upload' },
  { icon: Settings, label: 'Settings', href: '/dashboard/settings' },
  { icon: CreditCard, label: 'Plans', href: '/dashboard/plans' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 hidden md:block bg-gradient-to-b from-[#050716] to-[#0a0d1a] border-r border-slate-800">
      <div className="flex h-full flex-col px-4 py-8">
        <div className="mb-8 flex items-center gap-2 px-2">
          <span className="text-xl font-bold text-white">Ecolist</span>
        </div>
        <nav className="flex-1 space-y-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:bg-purple-500/10 ${
                  isActive ? 'text-[#d946ef]' : 'text-slate-300'
                }`}
              >
                <item.icon className="h-4 w-4" />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
