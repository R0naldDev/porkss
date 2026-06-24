'use client';

import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Users, X, Shield, ShieldCheck, UtensilsCrossed } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FadeIn } from '@/components/ui/animate';
import { toast } from 'sonner';

interface UserData {
  id: string;
  email: string;
  name: string;
  role: string;
  active: boolean;
  createdAt: string;
}

export default function UsuariosAdmin() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ email: '', name: '', password: '', role: 'MESERO' });

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      if (res.ok) setUsers(await res.json());
    } catch {
      console.error('Error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.name || !form.email || (!editingId && !form.password)) {
      toast.error('Completa los campos requeridos'); return;
    }
    try {
      const url = editingId ? `/api/users/${editingId}` : '/api/users';
      const method = editingId ? 'PATCH' : 'POST';
      const body: any = { name: form.name, email: form.email, role: form.role };
      if (form.password) body.password = form.password;
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (res.ok) {
        toast.success(editingId ? 'Usuario actualizado' : 'Usuario creado');
        resetForm(); fetchUsers();
      } else {
        const err = await res.json();
        toast.error(err?.error ?? 'Error');
      }
    } catch { toast.error('Error'); }
  };

  const handleDeactivate = async (id: string) => {
    if (!confirm('¿Desactivar este usuario?')) return;
    try {
      await fetch(`/api/users/${id}`, { method: 'DELETE' });
      toast.success('Usuario desactivado'); fetchUsers();
    } catch { toast.error('Error'); }
  };

  const editUser = (u: UserData) => {
    setEditingId(u.id);
    setForm({ email: u.email, name: u.name, password: '', role: u.role });
    setShowForm(true);
  };

  const resetForm = () => {
    setShowForm(false); setEditingId(null);
    setForm({ email: '', name: '', password: '', role: 'MESERO' });
  };

  const roleIcons: Record<string, string> = { ADMIN: '👑', CAJERO: '💵', MESERO: '🍽️' };
  const roleColors: Record<string, string> = {
    ADMIN: 'bg-purple-100 text-purple-700',
    CAJERO: 'bg-blue-100 text-blue-700',
    MESERO: 'bg-green-100 text-green-700',
  };

  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight">👥 Gestión de Usuarios</h1>
            <p className="text-muted-foreground mt-1">Administra los empleados del restaurante</p>
          </div>
          <Button onClick={() => { resetForm(); setShowForm(true); }}
            className="bg-gradient-to-r from-orange-500 to-red-600 text-white" size="sm">
            <Plus className="w-4 h-4 mr-1" /> Nuevo Usuario
          </Button>
        </div>
      </FadeIn>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="glass-card rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-xl font-bold">{editingId ? '✏️ Editar' : '➕ Nuevo'} Usuario</h3>
              <button onClick={resetForm}><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <Input placeholder="Nombre completo" value={form.name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, name: e.target.value })} />
              <Input type="email" placeholder="Correo electrónico" value={form.email} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, email: e.target.value })} />
              <Input type="password" placeholder={editingId ? 'Nueva contraseña (dejar vacío para no cambiar)' : 'Contraseña'} value={form.password} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, password: e.target.value })} />
              <select
                value={form.role}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm({ ...form, role: e.target.value })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="ADMIN">👑 Administrador</option>
                <option value="CAJERO">💵 Cajero</option>
                <option value="MESERO">🍽️ Mesero</option>
              </select>
              <Button onClick={handleSubmit} className="w-full bg-gradient-to-r from-orange-500 to-red-600 text-white">
                {editingId ? 'Actualizar' : 'Crear'} Usuario
              </Button>
            </div>
          </div>
        </div>
      )}

      <Card className="border-0 shadow-lg">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              {[...Array(4)].map((_, i: number) => <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />)}
            </div>
          ) : (
            <div className="divide-y">
              {(users ?? []).map((u: UserData) => (
                <div key={u.id} className={`flex items-center justify-between p-4 hover:bg-gray-50 transition-colors ${!u.active ? 'opacity-50' : ''}`}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{u?.name ?? 'Usuario'}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${roleColors[u?.role] ?? ''}`}>
                        {roleIcons[u?.role] ?? ''} {u?.role}
                      </span>
                      {!u?.active && <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">Inactivo</span>}
                    </div>
                    <p className="text-xs text-muted-foreground">{u?.email ?? ''}</p>
                  </div>
                  <div className="flex items-center gap-2 ml-2">
                    <Button variant="ghost" size="icon-sm" onClick={() => editUser(u)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    {u?.active && (
                      <Button variant="ghost" size="icon-sm" onClick={() => handleDeactivate(u.id)} className="text-red-500 hover:text-red-700">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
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
