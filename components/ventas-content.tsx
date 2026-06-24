'use client';

import { useState, useEffect, useCallback } from 'react';
import { DollarSign, Calendar, User, CreditCard, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { FadeIn, SlideIn } from '@/components/ui/animate';

interface SaleData {
  id: string;
  totalUsd: number;
  totalBs: number;
  dollarRate: number;
  paymentMethod: string;
  createdAt: string;
  order: {
    table: { number: number };
    waiter: { name: string };
    items: { product: { name: string }; quantity: number; priceUsd: number }[];
  };
  cashier: { name: string };
}

export default function VentasContent() {
  const [sales, setSales] = useState<SaleData[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState(() => {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Caracas' }).format(new Date());
  });

  const fetchSales = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/sales?date=${dateFilter}`);
      if (res.ok) {
        const data = await res.json();
        setSales(data ?? []);
      }
    } catch {
      console.error('Error');
    } finally {
      setLoading(false);
    }
  }, [dateFilter]);

  useEffect(() => {
    void fetchSales();
  }, [fetchSales]);

  const totalUsd = (sales ?? []).reduce((s: number, sale: SaleData) => s + (sale?.totalUsd ?? 0), 0);
  const totalBs = (sales ?? []).reduce((s: number, sale: SaleData) => s + (sale?.totalBs ?? 0), 0);

  const paymentLabels: Record<string, string> = {
    DOLARES_EFECTIVO: '💵 Dólares',
    BOLIVARES_EFECTIVO: '💶 Bolívares',
    PAGO_MOVIL: '📱 Pago Móvil',
  };

  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight">💰 Registro de Ventas</h1>
            <p className="text-muted-foreground mt-1">Historial y resumen de ventas del día</p>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <Input
              type="date"
              value={dateFilter}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDateFilter(e.target.value)}
              className="w-auto"
            />
          </div>
        </div>
      </FadeIn>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SlideIn from="bottom" delay={0}>
          <Card className="border-0 shadow-lg bg-[#064e3b] text-white">
            <CardContent className="p-5">
              <p className="text-white text-sm">💵 Total USD</p>
              <p className="text-3xl font-bold font-mono mt-1">${totalUsd?.toFixed?.(2) ?? '0.00'}</p>
            </CardContent>
          </Card>
        </SlideIn>
        <SlideIn from="bottom" delay={0.1}>
          <Card className="border-0 shadow-lg bg-[#1e1b4b] text-white">
            <CardContent className="p-5">
              <p className="text-white text-sm">💶 Total Bs</p>
              <p className="text-3xl font-bold font-mono mt-1">Bs {totalBs?.toFixed?.(2) ?? '0.00'}</p>
            </CardContent>
          </Card>
        </SlideIn>
        <SlideIn from="bottom" delay={0.2}>
          <Card className="border-0 shadow-lg bg-[#7f1d1d] text-white">
            <CardContent className="p-5">
              <p className="text-white text-sm">📈 Nº de Ventas</p>
              <p className="text-3xl font-bold font-mono mt-1">{sales?.length ?? 0}</p>
            </CardContent>
          </Card>
        </SlideIn>
      </div>

      {/* Sales List */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            📝 Detalle de Ventas
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i: number) => (
                <div key={i} className="h-20 bg-gray-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (sales?.length ?? 0) === 0 ? (
            <div className="text-center py-12">
              <div className="text-5xl mb-3">📊</div>
              <p className="text-muted-foreground">No hay ventas para esta fecha</p>
            </div>
          ) : (
            <div className="space-y-3">
              {(sales ?? []).map((sale: SaleData, i: number) => (
                <div
                  key={sale?.id ?? i}
                  className="p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">Mesa {sale?.order?.table?.number ?? '?'}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-700">
                          {paymentLabels[sale?.paymentMethod] ?? sale?.paymentMethod}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>🍽️ Mesero: {sale?.order?.waiter?.name ?? '-'}</span>
                        <span>💵 Cajero: {sale?.cashier?.name ?? '-'}</span>
                        <span>⏰ {sale?.createdAt ? new Date(sale.createdAt).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Caracas' }) : '--:--'}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {(sale?.order?.items ?? []).map((item: any, j: number) => (
                          <span key={j}>
                            {item?.product?.name ?? 'Producto'} x{item?.quantity ?? 1}
                            {j < (sale?.order?.items?.length ?? 0) - 1 ? ' · ' : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-bold text-green-600 text-lg">${(sale?.totalUsd ?? 0)?.toFixed?.(2) ?? '0.00'}</p>
                      <p className="font-mono text-sm text-blue-600">Bs {(sale?.totalBs ?? 0)?.toFixed?.(2) ?? '0.00'}</p>
                      <p className="text-xs text-muted-foreground">Tasa: {sale?.dollarRate ?? '-'}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
