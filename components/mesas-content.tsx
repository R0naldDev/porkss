'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { UtensilsCrossed, Users, Plus, Check } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FadeIn, SlideIn } from '@/components/ui/animate';
import { toast } from 'sonner';

interface TableData {
  id: string;
  number: number;
  capacity: number;
  status: string;
  orders: any[];
}

export default function MesasContent() {
  const router = useRouter();
  const [tables, setTables] = useState<TableData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTables();
    const interval = setInterval(fetchTables, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchTables = async () => {
    try {
      const res = await fetch('/api/tables');
      if (res.ok) {
        const data = await res.json();
        setTables(data ?? []);
      }
    } catch {
      console.error('Error fetching tables');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenOrder = async (tableId: string) => {
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tableId }),
      });
      if (res.ok) {
        const order = await res.json();
        toast.success('Comanda abierta exitosamente');
        router.push(`/comandas/${order?.id ?? ''}`);
      } else {
        const err = await res.json();
        toast.error(err?.error ?? 'Error al abrir comanda');
      }
    } catch {
      toast.error('Error de conexión');
    }
  };

  const freeCount = tables?.filter?.((t: any) => t?.status === 'LIBRE')?.length ?? 0;
  const occupiedCount = tables?.filter?.((t: any) => t?.status === 'OCUPADA')?.length ?? 0;

  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight">🍽️ Mesas</h1>
            <p className="text-muted-foreground mt-1">Estado actual de las mesas del restaurante</p>
          </div>
          <div className="flex gap-3">
            <div className="flex items-center gap-2 px-4 py-2 bg-green-50 border border-green-200 rounded-xl">
              <Check className="w-4 h-4 text-green-600" />
              <span className="text-sm font-medium text-green-700">{freeCount} Libres</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-red-50 border border-red-200 rounded-xl">
              <Users className="w-4 h-4 text-red-600" />
              <span className="text-sm font-medium text-red-700">{occupiedCount} Ocupadas</span>
            </div>
          </div>
        </div>
      </FadeIn>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i: number) => (
            <div key={i} className="h-40 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {(tables ?? []).map((table: TableData, i: number) => {
            const isFree = table?.status === 'LIBRE';
            const activeOrder = table?.orders?.[0];
            return (
              <SlideIn key={table?.id ?? i} from="bottom" delay={i * 0.05}>
                <Card
                  className={`border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 cursor-pointer overflow-hidden ${
                    isFree ? 'table-free' : 'table-occupied'
                  }`}
                  onClick={() => {
                    if (isFree) {
                      handleOpenOrder(table?.id);
                    } else if (activeOrder?.id) {
                      router.push(`/comandas/${activeOrder.id}`);
                    }
                  }}
                >
                  <CardContent className="p-5 text-center">
                    <div className="text-4xl mb-2">{isFree ? '🪑' : '🍽️'}</div>
                    <h3 className="font-display text-xl font-bold">Mesa {table?.number ?? '?'}</h3>
                    <p className="text-xs mt-1 font-medium">
                      {isFree ? '✅ Disponible' : '🔴 Ocupada'}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      👥 {table?.capacity ?? 4} personas
                    </p>
                    {activeOrder && (
                      <div className="mt-2 text-xs bg-white/60 rounded-lg p-2">
                        <p className="font-medium">📋 {(activeOrder?.items?.length ?? 0)} productos</p>
                        <p className="font-mono font-bold text-green-700">${(activeOrder?.totalUsd ?? 0)?.toFixed?.(2) ?? '0.00'}</p>
                      </div>
                    )}
                    <div className="mt-3">
                      {isFree ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 bg-green-100 px-3 py-1 rounded-full">
                          <Plus className="w-3 h-3" /> Abrir comanda
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-orange-700 bg-orange-100 px-3 py-1 rounded-full">
                          👁️ Ver comanda
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </SlideIn>
            );
          })}
        </div>
      )}
    </div>
  );
}
