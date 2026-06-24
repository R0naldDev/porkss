'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  ArrowLeft,
  Plus,
  Minus,
  Trash2,
  DollarSign,
  CreditCard,
  Search,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FadeIn } from '@/components/ui/animate';
import { toast } from 'sonner';

interface Product {
  id: string;
  name: string;
  description: string | null;
  priceUsd: number;
  category: { id: string; name: string; emoji: string };
  available: boolean;
}

interface OrderItem {
  id: string;
  product: Product;
  quantity: number;
  priceUsd: number;
  notes: string | null;
}

interface Order {
  id: string;
  table: { number: number };
  waiter: { id: string; name: string };
  status: string;
  totalUsd: number;
  items: OrderItem[];
  createdAt: string;
}

export default function ComandaDetail({ orderId }: { orderId: string }) {
  const router = useRouter();
  const { data: session } = useSession() || {};
  const [order, setOrder] = useState<Order | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [showPayment, setShowPayment] = useState(false);
  const [dailyRate, setDailyRate] = useState(0);
  const role = session?.user?.role ?? 'MESERO';

  const fetchOrder = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/${orderId}`);
      if (res.ok) {
        const data = await res.json();
        setOrder(data);
      }
    } catch {
      console.error('Error');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  const fetchProducts = useCallback(async () => {
    try {
      const res = await fetch('/api/products');
      if (res.ok) {
        const data = await res.json();
        setProducts((data ?? []).filter((p: Product) => p?.available));
      }
    } catch {
      console.error('Error');
    }
  }, []);

  const fetchRate = useCallback(async () => {
    try {
      const res = await fetch('/api/daily-rate');
      if (res.ok) {
        const data = await res.json();
        setDailyRate(data?.rate?.rate ?? 0);
      }
    } catch {
      console.error('Error');
    }
  }, []);

  useEffect(() => {
    void fetchOrder();
    void fetchProducts();
    void fetchRate();
  }, [fetchOrder, fetchProducts, fetchRate]);

  const addItem = async (productId: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, quantity: 1 }),
      });
      if (res.ok) {
        toast.success('Producto agregado');
        fetchOrder();
      }
    } catch {
      toast.error('Error al agregar');
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/items`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId }),
      });
      if (res.ok) {
        toast.success('Producto eliminado');
        fetchOrder();
      }
    } catch {
      toast.error('Error al eliminar');
    }
  };

  const closeSale = async (paymentMethod: string) => {
    try {
      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, paymentMethod }),
      });
      if (res.ok) {
        toast.success('¡Venta registrada exitosamente!');
        router.push('/mesas');
      } else {
        const err = await res.json();
        toast.error(err?.error ?? 'Error al cerrar venta');
      }
    } catch {
      toast.error('Error de conexión');
    }
  };

  const categories = [...new Set((products ?? []).map((p: Product) => p?.category?.name).filter(Boolean))];

  const filteredProducts = (products ?? []).filter((p: Product) => {
    const matchesSearch = (p?.name ?? '').toLowerCase().includes((search ?? '').toLowerCase());
    const matchesCat = selectedCat === 'all' || p?.category?.name === selectedCat;
    return matchesSearch && matchesCat;
  });

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div></div>;
  }

  if (!order) {
    return (
      <div className="text-center py-12">
        <p className="text-xl">Comanda no encontrada</p>
        <Button onClick={() => router.push('/mesas')} className="mt-4" variant="outline">
          <ArrowLeft className="w-4 h-4 mr-2" /> Volver a Mesas
        </Button>
      </div>
    );
  }

  const totalBs = (order?.totalUsd ?? 0) * dailyRate;

  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => router.push('/mesas')}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight">
                🍽️ Mesa {order?.table?.number ?? '?'} - Comanda
              </h1>
              <p className="text-sm text-muted-foreground">
                Mesero: {order?.waiter?.name ?? 'Desconocido'} · Estado: {order?.status === 'ABIERTA' ? '🟢 Abierta' : '🔴 Cerrada'}
              </p>
            </div>
          </div>
          {order?.status === 'ABIERTA' && (role === 'ADMIN' || role === 'CAJERO') && (
            <Button
              onClick={() => setShowPayment(true)}
              className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white shadow-lg"
              disabled={(order?.items?.length ?? 0) === 0}
            >
              <CreditCard className="w-4 h-4 mr-2" /> Cerrar Venta
            </Button>
          )}
        </div>
      </FadeIn>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Order items */}
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              📋 Productos en la comanda ({order?.items?.length ?? 0})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(order?.items?.length ?? 0) === 0 ? (
              <p className="text-muted-foreground text-center py-8">Aún no hay productos. Agrega desde el menú ➡️</p>
            ) : (
              <div className="space-y-3">
                {(order?.items ?? []).map((item: OrderItem) => (
                  <div
                    key={item?.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-sm">{item?.product?.name ?? 'Producto'}</p>
                      <p className="text-xs text-muted-foreground">
                        x{item?.quantity ?? 1} · ${(item?.priceUsd ?? 0)?.toFixed?.(2) ?? '0.00'} c/u
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-green-600">
                        ${((item?.priceUsd ?? 0) * (item?.quantity ?? 1))?.toFixed?.(2) ?? '0.00'}
                      </span>
                      {order?.status === 'ABIERTA' && (
                        <button
                          onClick={() => removeItem(item?.id)}
                          className="text-red-400 hover:text-red-600 transition-colors p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                <div className="border-t pt-3 mt-3">
                  <div className="flex justify-between items-center">
                    <span className="font-bold">Total USD:</span>
                    <span className="font-mono text-xl font-bold text-green-600">
                      ${(order?.totalUsd ?? 0)?.toFixed?.(2) ?? '0.00'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-sm text-muted-foreground">Total Bs (tasa {dailyRate}):</span>
                    <span className="font-mono text-lg font-bold text-blue-600">
                      Bs {totalBs?.toFixed?.(2) ?? '0.00'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Product menu */}
        {order?.status === 'ABIERTA' && (
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                🍖 Menú - Agregar Productos
              </CardTitle>
              <div className="relative mt-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Buscar producto..."
                  value={search}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <button
                  onClick={() => setSelectedCat('all')}
                  className={`text-xs px-3 py-1.5 rounded-full font-medium transition-all ${
                    selectedCat === 'all'
                      ? 'bg-orange-500 text-white shadow-md'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Todos
                </button>
                {categories.map((cat: string) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCat(cat)}
                    className={`text-xs px-3 py-1.5 rounded-full font-medium transition-all ${
                      selectedCat === cat
                        ? 'bg-orange-500 text-white shadow-md'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                {filteredProducts.map((product: Product) => (
                  <div
                    key={product?.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-orange-50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">
                        {product?.category?.emoji ?? '🍽️'} {product?.name ?? 'Producto'}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{product?.description ?? ''}</p>
                      <p className="text-xs font-mono font-bold text-green-600 mt-0.5">
                        ${(product?.priceUsd ?? 0)?.toFixed?.(2) ?? '0.00'}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => addItem(product?.id)}
                      className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white ml-2 shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Payment Modal */}
      {showPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="glass-card rounded-2xl p-8 max-w-md w-full shadow-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-center mb-2">
              💳 Cerrar Venta
            </h2>
            <p className="text-center text-muted-foreground mb-6">
              Mesa {order?.table?.number ?? '?'} · Total: <span className="font-bold text-green-600">${(order?.totalUsd ?? 0)?.toFixed?.(2)}</span>
              {' '}/ <span className="font-bold text-blue-600">Bs {totalBs?.toFixed?.(2)}</span>
            </p>

            <div className="space-y-3">
              <p className="text-sm font-medium text-center mb-2">Selecciona método de pago:</p>
              <Button
                onClick={() => closeSale('DOLARES_EFECTIVO')}
                className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white py-6 text-base"
              >
                💵 Dólares Efectivo
              </Button>
              <Button
                onClick={() => closeSale('BOLIVARES_EFECTIVO')}
                className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white py-6 text-base"
              >
                💶 Bolívares Efectivo
              </Button>
              <Button
                onClick={() => closeSale('PAGO_MOVIL')}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white py-6 text-base"
              >
                📱 Pago Móvil
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowPayment(false)}
                className="w-full"
              >
                Cancelar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
