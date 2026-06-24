'use client';

import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, ShoppingBag, X } from 'lucide-react';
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
  available: boolean;
  categoryId: string;
  category: { id: string; name: string; emoji: string };
}

interface Category {
  id: string;
  name: string;
  emoji: string;
}

export default function ProductosAdmin() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', description: '', priceUsd: '', categoryId: '', available: true });
  const [showCatForm, setShowCatForm] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', emoji: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [pRes, cRes] = await Promise.all([fetch('/api/products'), fetch('/api/categories')]);
      if (pRes.ok) setProducts(await pRes.json());
      if (cRes.ok) setCategories(await cRes.json());
    } catch {
      console.error('Error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.name || !form.priceUsd || !form.categoryId) {
      toast.error('Completa los campos requeridos');
      return;
    }
    try {
      const url = editingId ? `/api/products/${editingId}` : '/api/products';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          description: form.description || null,
          priceUsd: parseFloat(form.priceUsd),
          categoryId: form.categoryId,
          available: form.available,
        }),
      });
      if (res.ok) {
        toast.success(editingId ? 'Producto actualizado' : 'Producto creado');
        resetForm();
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err?.error ?? 'Error');
      }
    } catch {
      toast.error('Error de conexión');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este producto?')) return;
    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Producto eliminado');
        fetchData();
      }
    } catch {
      toast.error('Error');
    }
  };

  const handleCatSubmit = async () => {
    if (!catForm.name) { toast.error('Nombre requerido'); return; }
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: catForm.name, emoji: catForm.emoji || '🍽️' }),
      });
      if (res.ok) {
        toast.success('Categoría creada');
        setCatForm({ name: '', emoji: '' });
        setShowCatForm(false);
        fetchData();
      }
    } catch {
      toast.error('Error');
    }
  };

  const editProduct = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      description: p.description ?? '',
      priceUsd: String(p.priceUsd),
      categoryId: p.categoryId,
      available: p.available,
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm({ name: '', description: '', priceUsd: '', categoryId: '', available: true });
  };

  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight">🍖 Gestión de Productos</h1>
            <p className="text-muted-foreground mt-1">Administra el menú del restaurante</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowCatForm(true)} size="sm">
              <Plus className="w-4 h-4 mr-1" /> Categoría
            </Button>
            <Button onClick={() => { resetForm(); setShowForm(true); }}
              className="bg-gradient-to-r from-orange-500 to-red-600 text-white" size="sm">
              <Plus className="w-4 h-4 mr-1" /> Producto
            </Button>
          </div>
        </div>
      </FadeIn>

      {/* Product Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="glass-card rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-xl font-bold">{editingId ? '✏️ Editar' : '➕ Nuevo'} Producto</h3>
              <button onClick={resetForm}><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <Input placeholder="Nombre del producto" value={form.name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, name: e.target.value })} />
              <Input placeholder="Descripción (opcional)" value={form.description} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, description: e.target.value })} />
              <Input type="number" step="0.01" placeholder="Precio en USD" value={form.priceUsd} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, priceUsd: e.target.value })} />
              <select
                value={form.categoryId}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Selecciona categoría</option>
                {(categories ?? []).map((c: Category) => (
                  <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>
                ))}
              </select>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.available}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, available: e.target.checked })}
                  className="rounded"
                />
                Disponible
              </label>
              <Button onClick={handleSubmit} className="w-full bg-gradient-to-r from-orange-500 to-red-600 text-white">
                {editingId ? 'Actualizar' : 'Crear'} Producto
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Category Form Modal */}
      {showCatForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="glass-card rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-xl font-bold">➕ Nueva Categoría</h3>
              <button onClick={() => setShowCatForm(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <Input placeholder="Nombre" value={catForm.name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCatForm({ ...catForm, name: e.target.value })} />
              <Input placeholder="Emoji (ej: 🍖)" value={catForm.emoji} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCatForm({ ...catForm, emoji: e.target.value })} />
              <Button onClick={handleCatSubmit} className="w-full bg-gradient-to-r from-orange-500 to-red-600 text-white">
                Crear Categoría
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Products List */}
      <Card className="border-0 shadow-lg">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              {[...Array(5)].map((_, i: number) => (
                <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="divide-y">
              {(products ?? []).map((p: Product) => (
                <div key={p.id} className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span>{p?.category?.emoji ?? '🍽️'}</span>
                      <span className="font-medium truncate">{p?.name ?? 'Producto'}</span>
                      {!p?.available && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">No disponible</span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{p?.description ?? ''}</p>
                    <p className="text-xs">
                      <span className="font-mono font-bold text-green-600">${(p?.priceUsd ?? 0)?.toFixed?.(2) ?? '0.00'}</span>
                      <span className="text-muted-foreground ml-2">{p?.category?.name ?? ''}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 ml-2">
                    <Button variant="ghost" size="icon-sm" onClick={() => editProduct(p)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => handleDelete(p.id)} className="text-red-500 hover:text-red-700">
                      <Trash2 className="w-4 h-4" />
                    </Button>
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
