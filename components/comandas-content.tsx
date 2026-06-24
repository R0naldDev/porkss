'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ClipboardList, Clock, User, DollarSign } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { FadeIn, SlideIn } from '@/components/ui/animate';

interface OrderData {
  id: string;
  table: { number: number };
  waiter: { name: string };
  totalUsd: number;
  items: any[];
  createdAt: string;
}

export default function ComandasContent() {
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/orders');
      if (res.ok) {
        const data = await res.json();
        setOrders(data ?? []);
      }
    } catch {
      console.error('Error fetching orders');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <FadeIn>
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">📋 Comandas Abiertas</h1>
          <p className="text-muted-foreground mt-1">
            {(orders?.length ?? 0)} comanda{(orders?.length ?? 0) !== 1 ? 's' : ''} abierta{(orders?.length ?? 0) !== 1 ? 's' : ''}
          </p>
        </div>
      </FadeIn>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i: number) => (
            <div key={i} className="h-48 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (orders?.length ?? 0) === 0 ? (
        <FadeIn>
          <Card className="border-0 shadow-lg">
            <CardContent className="p-12 text-center">
              <div className="text-6xl mb-4">😊</div>
              <h3 className="font-display text-xl font-bold">No hay comandas abiertas</h3>
              <p className="text-muted-foreground mt-1">Ve a Mesas para abrir una nueva comanda</p>
            </CardContent>
          </Card>
        </FadeIn>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(orders ?? []).map((order: OrderData, i: number) => (
            <SlideIn key={order?.id ?? i} from="bottom" delay={i * 0.05}>
              <Link href={`/comandas/${order?.id ?? ''}`}>
                <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 cursor-pointer bg-gradient-to-br from-white to-orange-50">
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-2xl">🍽️</span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-orange-700 bg-orange-100 px-3 py-1 rounded-full">
                        <ClipboardList className="w-3 h-3" /> Mesa {order?.table?.number ?? '?'}
                      </span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <User className="w-4 h-4 text-muted-foreground" />
                        <span>{order?.waiter?.name ?? 'Mesero'}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <ClipboardList className="w-4 h-4 text-muted-foreground" />
                        <span>{order?.items?.length ?? 0} productos</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <DollarSign className="w-4 h-4 text-green-600" />
                        <span className="font-mono font-bold text-green-600">
                          ${(order?.totalUsd ?? 0)?.toFixed?.(2) ?? '0.00'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        <span>
                          {order?.createdAt
                            ? new Date(order.createdAt).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Caracas' })
                            : '--:--'}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </SlideIn>
          ))}
        </div>
      )}
    </div>
  );
}
