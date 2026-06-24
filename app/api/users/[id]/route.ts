export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

const userUpdateSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(190).optional(),
  name: z.string().trim().min(2).max(100).optional(),
  password: z.string().min(8).max(128).optional(),
  role: z.enum(['ADMIN', 'CAJERO', 'MESERO']).optional(),
  active: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, 'Sin cambios');

async function wouldRemoveLastAdmin(userId: string, nextRole?: string, nextActive?: boolean) {
  const current = await prisma.user.findUnique({ where: { id: userId } });
  if (!current || current.role !== 'ADMIN' || !current.active) return false;

  const removesAdmin = nextRole !== undefined && nextRole !== 'ADMIN';
  const deactivatesAdmin = nextActive === false;
  if (!removesAdmin && !deactivatesAdmin) return false;

  const otherAdmins = await prisma.user.count({
    where: { id: { not: userId }, role: 'ADMIN', active: true },
  });
  return otherAdmins === 0;
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    if (session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Permisos insuficientes' }, { status: 403 });
    }

    const parsed = userUpdateSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Datos de usuario inválidos' }, { status: 400 });
    }

    if (id === session.user.id && (parsed.data.active === false || (parsed.data.role && parsed.data.role !== 'ADMIN'))) {
      return NextResponse.json({ error: 'No puedes desactivar ni quitar tu propio rol de administrador' }, { status: 409 });
    }

    if (await wouldRemoveLastAdmin(id, parsed.data.role, parsed.data.active)) {
      return NextResponse.json({ error: 'Debe existir al menos un administrador activo' }, { status: 409 });
    }

    const data = { ...parsed.data };
    if (data.password) data.password = await bcrypt.hash(data.password, 12);

    const user = await prisma.user.update({
      where: { id: id },
      data,
      select: { id: true, email: true, name: true, role: true, active: true },
    });
    return NextResponse.json(user);
  } catch {
    return NextResponse.json({ error: 'Error al actualizar usuario' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    if (session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Permisos insuficientes' }, { status: 403 });
    }
    if (id === session.user.id) {
      return NextResponse.json({ error: 'No puedes desactivar tu propia cuenta' }, { status: 409 });
    }
    if (await wouldRemoveLastAdmin(id, undefined, false)) {
      return NextResponse.json({ error: 'Debe existir al menos un administrador activo' }, { status: 409 });
    }

    await prisma.user.update({ where: { id: id }, data: { active: false } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Error al desactivar usuario' }, { status: 500 });
  }
}
