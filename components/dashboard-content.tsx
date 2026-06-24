'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import {
  DollarSign,
  TrendingUp,
  Users,
  UtensilsCrossed,
  ClipboardList,
  ShoppingBag,
  BarChart3,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FadeIn, SlideIn } from '@/components/ui/animate';
import Link from 'next/link';

interface Stats {
  totalUsd: number;
  totalBs: number;
  salesCount: number;
  byWaiter: { name: string; total: number; count: number }[];
  byPayment: Record<string, number>;
  tablesTotal: number;
  tablesOccupied: number;
  openOrders: number;
}

export default function DashboardContent() {
  const { data: session } = useSession() || {};
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const role = (session?.user as any)?.role ?? 'MESERO';

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch {
      console.error('Error fetching stats');
    } finally {
      setLoading(false);
    }
  };

  const paymentLabels: Record<string, string> = {
    DOLARES_EFECTIVO: '💵 Dólares Efectivo',
    BOLIVARES_EFECTIVO: '💶 Bolívares Efectivo',
    PAGO_MOVIL: '📱 Pago Móvil',
  };

  const quickLinks = [
    { href: '/mesas', label: 'Ver Mesas', icon: UtensilsCrossed, emoji: '🍽️', color: 'from-blue-500 to-indigo-600' },
    { href: '/comandas', label: 'Comandas', icon: ClipboardList, emoji: '📋', color: 'from-purple-500 to-pink-600' },
    ...(role !== 'MESERO' ? [{ href: '/ventas', label: 'Ventas', icon: DollarSign, emoji: '💰', color: 'from-green-500 to-emerald-600' }] : []),
    ...(role === 'ADMIN' ? [{ href: '/admin/productos', label: 'Productos', icon: ShoppingBag, emoji: '🍖', color: 'from-orange-500 to-red-600' }] : []),
  ];

  return (
    <div className="space-y-6">
      <FadeIn>
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">
            👋 Hola, {session?.user?.name ?? 'Usuario'}
          </h1>
          <p className="text-muted-foreground mt-1">Bienvenido al panel de gestión de Pork Addictions</p>
        </div>
      </FadeIn>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SlideIn from="bottom" delay={0}>
          <Card className="border-0 shadow-lg bg-[#1e1b4b] text-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white text-sm">🍽️ Mesas</p>
                  <p className="text-3xl font-bold font-mono mt-1">
                    {stats?.tablesOccupied ?? 0}/{stats?.tablesTotal ?? 0}
                  </p>
                  <p className="text-white text-xs mt-1">Ocupadas / Total</p>
                </div>
                <UtensilsCrossed className="w-10 h-10 text-blue-200" />
              </div>
            </CardContent>
          </Card>
        </SlideIn>

        <SlideIn from="bottom" delay={0.1}>
          <Card className="border-0 shadow-lg bg-[#3b0764] text-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white text-sm">📋 Comandas</p>
                  <p className="text-3xl font-bold font-mono mt-1">{stats?.openOrders ?? 0}</p>
                  <p className="text-white text-xs mt-1">Abiertas ahora</p>
                </div>
                <ClipboardList className="w-10 h-10 text-purple-200" />
              </div>
            </CardContent>
          </Card>
        </SlideIn>

        <SlideIn from="bottom" delay={0.2}>
          <Card className="border-0 shadow-lg bg-[#064e3b] text-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white text-sm">💵 Ventas Hoy</p>
                  <p className="text-3xl font-bold font-mono mt-1">${(stats?.totalUsd ?? 0)?.toFixed?.(2) ?? '0.00'}</p>
                  <p className="text-white text-xs mt-1">{stats?.salesCount ?? 0} ventas</p>
                </div>
                <DollarSign className="w-10 h-10 text-green-200" />
              </div>
            </CardContent>
          </Card>
        </SlideIn>

        <SlideIn from="bottom" delay={0.3}>
          <Card className="border-0 shadow-lg bg-[#7f1d1d] text-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white text-sm">💶 Total Bs</p>
                  <p className="text-3xl font-bold font-mono mt-1">{(stats?.totalBs ?? 0)?.toFixed?.(2) ?? '0.00'}</p>
                  <p className="text-white text-xs mt-1">Bolívares hoy</p>
                </div>
                <TrendingUp className="w-10 h-10 text-orange-200" />
              </div>
            </CardContent>
          </Card>
        </SlideIn>
      </div>

      {/* Quick Actions */}
      <FadeIn delay={0.4}>
        <h2 className="font-display text-xl font-bold tracking-tight mb-4">⚡ Accesos Rápidos</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {quickLinks.map((link: any, i: number) => {
            const Icon = link?.icon;
            return (
              <Link key={link?.href ?? i} href={link?.href ?? '#'}>
                <Card className="border-0 shadow-md hover:shadow-xl transition-all duration-300 hover:scale-105 cursor-pointer group">
                  <CardContent className="p-5 text-center">
                    <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br ${link?.color ?? ''} shadow-lg mb-3 group-hover:scale-110 transition-transform`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <p className="text-sm font-semibold">{link?.label}</p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </FadeIn>

      {/* Sales by waiter & payment */}
      {(role === 'ADMIN' || role === 'CAJERO') && stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <FadeIn delay={0.5}>
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Users className="w-5 h-5 text-primary" />
                  👥 Ventas por Mesero
                </CardTitle>
              </CardHeader>
              <CardContent>
                {(stats?.byWaiter?.length ?? 0) === 0 ? (
                  <p className="text-muted-foreground text-sm">Sin ventas hoy aún</p>
                ) : (
                  <div className="space-y-3">
                    {(stats?.byWaiter ?? []).map((w: any, i: number) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                        <div>
                          <p className="font-medium">{w?.name ?? 'Desconocido'}</p>
                          <p className="text-xs text-muted-foreground">{w?.count ?? 0} ventas</p>
                        </div>
                        <span className="font-mono font-bold text-green-600">${(w?.total ?? 0)?.toFixed?.(2) ?? '0.00'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </FadeIn>

          <FadeIn delay={0.6}>
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <BarChart3 className="w-5 h-5 text-primary" />
                  💳 Por Método de Pago
                </CardTitle>
              </CardHeader>
              <CardContent>
                {Object.keys(stats?.byPayment ?? {})?.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Sin ventas hoy aún</p>
                ) : (
                  <div className="space-y-3">
                    {Object.entries(stats?.byPayment ?? {}).map(([method, total]: [string, any], i: number) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                        <p className="font-medium">{paymentLabels[method] ?? method}</p>
                        <span className="font-mono font-bold text-green-600">${(total ?? 0)?.toFixed?.(2) ?? '0.00'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </FadeIn>
        </div>
      )}
    </div>
  );
}
