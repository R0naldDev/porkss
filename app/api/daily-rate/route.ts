export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { authOptions } from '@/lib/auth-options';
import { getRestaurantDate } from '@/lib/date';
import { prisma } from '@/lib/prisma';

const rateSchema = z.object({
  rate: z.coerce.number().finite().positive().max(1000000000),
});

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const today = getRestaurantDate();
    const rate = await prisma.dailyRate.findUnique({ where: { date: today } });
    return NextResponse.json({ rate: rate ?? null, today });
  } catch {
    return NextResponse.json({ error: 'Error del servidor' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    if (session.user.role !== 'ADMIN' && session.user.role !== 'CAJERO') {
      return NextResponse.json({ error: 'Solo Admin o Cajero pueden cambiar la tasa' }, { status: 403 });
    }

    const parsed = rateSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Tasa inválida' }, { status: 400 });
    }

    const today = getRestaurantDate();
    const dailyRate = await prisma.dailyRate.upsert({
      where: { date: today },
      update: { rate: parsed.data.rate, openedBy: session.user.id, openedAt: new Date() },
      create: { date: today, rate: parsed.data.rate, openedBy: session.user.id },
    });
    return NextResponse.json({ rate: dailyRate });
  } catch {
    return NextResponse.json({ error: 'Error del servidor' }, { status: 500 });
  }
}
