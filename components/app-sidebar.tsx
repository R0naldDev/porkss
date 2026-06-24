'use client';

import { useSession, signOut } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ClipboardList,
  ShoppingBag,
  DollarSign,
  Users,
  Settings,
  LogOut,
  Flame,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

const menuItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, emoji: '📊', roles: ['ADMIN', 'CAJERO', 'MESERO'] },
  { href: '/mesas', label: 'Mesas', icon: UtensilsCrossed, emoji: '🍽️', roles: ['ADMIN', 'CAJERO', 'MESERO'] },
  { href: '/comandas', label: 'Comandas', icon: ClipboardList, emoji: '📋', roles: ['ADMIN', 'CAJERO', 'MESERO'] },
  { href: '/ventas', label: 'Ventas', icon: DollarSign, emoji: '💰', roles: ['ADMIN', 'CAJERO'] },
  { href: '/admin/productos', label: 'Productos', icon: ShoppingBag, emoji: '🍖', roles: ['ADMIN'] },
  { href: '/admin/usuarios', label: 'Usuarios', icon: Users, emoji: '👥', roles: ['ADMIN'] },
  { href: '/admin/mesas', label: 'Gestionar Mesas', icon: Settings, emoji: '⚙️', roles: ['ADMIN'] },
];

export default function AppSidebar() {
  const { data: session } = useSession() || {};
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const role = (session?.user as any)?.role ?? 'MESERO';
  const filteredMenu = menuItems.filter((item: any) => item?.roles?.includes?.(role));

  const roleLabel: Record<string, string> = {
    ADMIN: '👑 Admin',
    CAJERO: '💵 Cajero',
    MESERO: '🍽️ Mesero',
  };

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed top-4 left-4 z-50 lg:hidden bg-white/90 backdrop-blur-sm rounded-xl p-2.5 shadow-lg border border-gray-200"
      >
        {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Overlay */}
      {open && (
        <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={cn(
        'fixed left-0 top-0 h-full w-64 z-40 transition-transform duration-300 lg:translate-x-0 flex flex-col',
        'bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 text-white shadow-2xl',
        open ? 'translate-x-0' : '-translate-x-full'
      )}>
        {/* Logo */}
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center shadow-lg">
              <Flame className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg leading-tight">Pork Addictions</h1>
              <p className="text-xs text-gray-400">Sistema de Gestión</p>
            </div>
          </div>
        </div>

        {/* User info */}
        <div className="px-6 py-4 border-b border-white/10">
          <p className="text-sm font-medium text-white truncate">{session?.user?.name ?? 'Usuario'}</p>
          <p className="text-xs text-gray-400 truncate">{session?.user?.email ?? ''}</p>
          <span className="inline-block mt-1.5 text-xs px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300 font-medium">
            {roleLabel[role] ?? role}
          </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {filteredMenu.map((item: any) => {
            const isActive = pathname === item?.href || pathname?.startsWith?.(item?.href + '/');
            const Icon = item?.icon;
            return (
              <Link
                key={item?.href}
                href={item?.href}
                onClick={() => setOpen(false)}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-gradient-to-r from-orange-500/20 to-red-500/20 text-orange-300 shadow-inner'
                    : 'text-gray-300 hover:bg-white/5 hover:text-white'
                )}
              >
                <span className="text-base">{item?.emoji}</span>
                <Icon className="w-4 h-4" />
                <span>{item?.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-white/10">
          <button
            onClick={() => signOut({ callbackUrl: '/' })}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium text-gray-300 hover:bg-red-500/20 hover:text-red-300 transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>
    </>
  );
}
