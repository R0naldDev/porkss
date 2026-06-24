import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function requiredEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Falta la variable ${name} para ejecutar el seed.`);
  return value;
}

async function main() {
  const adminEmail = requiredEnv('SEED_ADMIN_EMAIL').toLowerCase();
  const adminName = requiredEnv('SEED_ADMIN_NAME');
  const adminPassword = requiredEnv('SEED_ADMIN_PASSWORD');

  if (adminPassword.length < 8) {
    throw new Error('SEED_ADMIN_PASSWORD debe tener al menos 8 caracteres.');
  }

  const password = await bcrypt.hash(adminPassword, 12);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { name: adminName, role: 'ADMIN', active: true },
    create: {
      email: adminEmail,
      name: adminName,
      password,
      role: 'ADMIN',
    },
  });

  for (let number = 1; number <= 8; number += 1) {
    await prisma.restaurantTable.upsert({
      where: { number },
      update: {},
      create: { number, capacity: number <= 4 ? 4 : 6 },
    });
  }

  const categories = [
    { name: 'Entradas', emoji: '🥗', sortOrder: 1 },
    { name: 'Platos Principales', emoji: '🍖', sortOrder: 2 },
    { name: 'Bebidas', emoji: '🥤', sortOrder: 3 },
    { name: 'Postres', emoji: '🍰', sortOrder: 4 },
  ];

  const categoryIds: Record<string, string> = {};
  for (const categoryData of categories) {
    const category = await prisma.category.upsert({
      where: { name: categoryData.name },
      update: { emoji: categoryData.emoji, sortOrder: categoryData.sortOrder },
      create: categoryData,
    });
    categoryIds[category.name] = category.id;
  }

  const products = [
    { name: 'Tequeños (6 unid.)', description: 'Tequeños crujientes con salsa rosada', priceUsd: 4.5, category: 'Entradas' },
    { name: 'Nachos con Cerdo', description: 'Nachos con pulled pork, queso y jalapeños', priceUsd: 7, category: 'Entradas' },
    { name: 'Costillas BBQ', description: 'Costillas de cerdo bañadas en salsa BBQ artesanal', priceUsd: 15, category: 'Platos Principales' },
    { name: 'Pulled Pork Sandwich', description: 'Sándwich de cerdo desmechado con ensalada coleslaw', priceUsd: 10, category: 'Platos Principales' },
    { name: 'Chuleta Ahumada', description: 'Chuleta de cerdo ahumada con puré y vegetales', priceUsd: 12, category: 'Platos Principales' },
    { name: 'Pernil Criollo', description: 'Pernil al horno con yuca y ensalada', priceUsd: 13.5, category: 'Platos Principales' },
    { name: 'Limonada de la Casa', description: 'Limonada natural con hierbabuena', priceUsd: 2.5, category: 'Bebidas' },
    { name: 'Refresco', description: 'Refresco disponible', priceUsd: 1.5, category: 'Bebidas' },
    { name: 'Tres Leches', description: 'Torta tres leches con canela', priceUsd: 5, category: 'Postres' },
    { name: 'Quesillo', description: 'Quesillo casero con caramelo', priceUsd: 4, category: 'Postres' },
  ];

  for (const productData of products) {
    const categoryId = categoryIds[productData.category];
    if (!categoryId) throw new Error(`Categoría no encontrada: ${productData.category}`);

    const existing = await prisma.product.findFirst({
      where: { name: productData.name, categoryId },
    });
    if (!existing) {
      await prisma.product.create({
        data: {
          name: productData.name,
          description: productData.description,
          priceUsd: productData.priceUsd,
          categoryId,
        },
      });
    }
  }

  console.log(`Seed completado. Administrador creado/actualizado: ${adminEmail}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
