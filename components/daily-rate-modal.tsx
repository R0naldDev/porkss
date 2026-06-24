'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { DollarSign, TrendingUp, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function DailyRateModal() {
  const { data: session } = useSession();
  const [rate, setRate] = useState('');
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [show, setShow] = useState(false);
  const [currentRate, setCurrentRate] = useState<number | null>(null);

  const role = session?.user?.role ?? 'MESERO';
  const canEdit = role === 'ADMIN' || role === 'CAJERO';

  const checkRate = useCallback(async () => {
    try {
      const res = await fetch('/api/daily-rate');
      const data = await res.json();
      if (res.ok && data?.rate) {
        setCurrentRate(data.rate.rate);
      } else if (canEdit) {
        setShow(true);
      }
    } catch {
      if (canEdit) setShow(true);
    } finally {
      setChecking(false);
    }
  }, [canEdit]);

  useEffect(() => {
    void checkRate();
  }, [checkRate]);

  const handleSubmit = async () => {
    const rateNum = Number.parseFloat(rate);
    if (!Number.isFinite(rateNum) || rateNum <= 0) {
      toast.error('Ingresa una tasa válida');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/daily-rate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rate: rateNum }),
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentRate(rateNum);
        setShow(false);
        toast.success(`Tasa del día establecida: ${rateNum} Bs = 1$`);
      } else {
        toast.error(data?.error ?? 'No se pudo guardar la tasa');
      }
    } catch {
      toast.error('Error al guardar tasa');
    } finally {
      setLoading(false);
    }
  };

  if (checking) return null;

  if (!currentRate && !canEdit) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-lg text-sm">
        <AlertTriangle className="w-4 h-4 text-amber-600" />
        <span className="text-amber-700 font-medium">Tasa del día pendiente</span>
      </div>
    );
  }

  if (!show && currentRate) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded-lg text-sm">
        <TrendingUp className="w-4 h-4 text-green-600" />
        <span className="text-green-700 font-medium">Tasa: {currentRate} Bs = 1$</span>
        {canEdit && (
          <button
            onClick={() => setShow(true)}
            className="ml-1 text-xs text-green-600 underline hover:text-green-800"
          >
            Cambiar
          </button>
        )}
      </div>
    );
  }

  if (!show || !canEdit) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="glass-card rounded-2xl p-8 max-w-md w-full shadow-2xl">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 shadow-lg mb-4">
            <DollarSign className="w-8 h-8 text-white" />
          </div>
          <h2 className="font-display text-2xl font-bold tracking-tight">💵 Tasa del Día</h2>
          <p className="text-muted-foreground mt-1">Ingresa la tasa del dólar para hoy</p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1.5 block">1 USD = ? Bs</label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="Ej: 600"
                value={rate}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) => setRate(event.target.value)}
                className="pl-10 text-lg"
                autoFocus
              />
            </div>
            <p className="text-xs text-muted-foreground mt-1">Ejemplo: si 1$ = 600 Bs, escribe 600</p>
          </div>
          <Button
            onClick={handleSubmit}
            className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold"
            disabled={loading}
            loading={loading}
          >
            ✅ Guardar Tasa
          </Button>
          {currentRate && (
            <Button variant="ghost" onClick={() => setShow(false)} className="w-full">
              Cancelar
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
