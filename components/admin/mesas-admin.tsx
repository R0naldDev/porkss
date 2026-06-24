'use client';

import { useState, useEffect } from 'react';
import { Plus, Trash2, Settings, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FadeIn } from '@/components/ui/animate';
import { toast } from 'sonner';

interface TableData {
  id: string;
  number: number;
  capacity: number;
  status: string;
}

export default function MesasAdmin() {
  const [tables, setTables] = useState<TableData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ number: '', capacity: '4' });

  useEffect(() => { fetchTables(); }, []);

  const fetchTables = async () => {
    try {
      const res = await fetch('/api/tables');
      if (res.ok) setTables(await res.json());
    } catch {
      console.error('Error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    const num = parseInt(form.number);
    const cap = parseInt(form.capacity);
    if (!num) { toast.error('Número requerido'); return; }
    try {
      const res = await fetch('/api/tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ number: num, capacity: cap || 4 }),
      });
      if (res.ok) {
        toast.success('Mesa creada');
        setShowForm(false);
        setForm({ number: '', capacity: '4' });
        fetchTables();
      } else {
        const err = await res.json();
        toast.error(err?.error ?? 'Error');
      }
    } catch { toast.error('Error'); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar esta mesa?')) return;
    try {
      const res = await fetch(`/api/tables/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success('Mesa eliminada'); fetchTables(); }
      else { const err = await res.json(); toast.error(err?.error ?? 'Error'); }
    } catch { toast.error('Error'); }
  };

  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight">⚙️ Gestión de Mesas</h1>
            <p className="text-muted-foreground mt-1">Agrega o elimina mesas del restaurante</p>
          </div>
          <Button onClick={() => setShowForm(true)} className="bg-gradient-to-r from-orange-500 to-red-600 text-white" size="sm">
            <Plus className="w-4 h-4 mr-1" /> Nueva Mesa
          </Button>
        </div>
      </FadeIn>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="glass-card rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-xl font-bold">➕ Nueva Mesa</h3>
              <button onClick={() => setShowForm(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <Input type="number" placeholder="Número de mesa" value={form.number} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, number: e.target.value })} />
              <Input type="number" placeholder="Capacidad (personas)" value={form.capacity} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, capacity: e.target.value })} />
              <Button onClick={handleSubmit} className="w-full bg-gradient-to-r from-orange-500 to-red-600 text-white">
                Crear Mesa
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {loading ? (
          [...Array(8)].map((_, i: number) => <div key={i} className="h-32 bg-gray-100 rounded-2xl animate-pulse" />)
        ) : (
          (tables ?? []).map((t: TableData) => (
            <Card key={t.id} className="border-0 shadow-lg hover:shadow-xl transition-all">
              <CardContent className="p-5 text-center relative">
                <div className="text-3xl mb-2">🪑</div>
                <h3 className="font-display text-lg font-bold">Mesa {t?.number ?? '?'}</h3>
                <p className="text-xs text-muted-foreground">👥 {t?.capacity ?? 4} personas</p>
                <p className={`text-xs font-medium mt-1 ${t?.status === 'LIBRE' ? 'text-green-600' : 'text-red-600'}`}>
                  {t?.status === 'LIBRE' ? '✅ Libre' : '🔴 Ocupada'}
                </p>
                {t?.status === 'LIBRE' && (
                  <button
                    onClick={() => handleDelete(t.id)}
                    className="absolute top-2 right-2 text-red-400 hover:text-red-600 transition-colors p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
