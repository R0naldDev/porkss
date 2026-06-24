import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const seedFile = path.resolve(process.cwd(), 'scripts/seed.ts');
const content = fs.readFileSync(seedFile, 'utf-8');
const forbiddenPatterns = [
  /prisma\.\w+\.delete\(/,
  /prisma\.\w+\.deleteMany\(/,
];

if (forbiddenPatterns.some((pattern) => pattern.test(content))) {
  throw new Error('Seed cancelado: scripts/seed.ts contiene operaciones destructivas.');
}

execFileSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['tsx', '--require', 'dotenv/config', seedFile],
  { stdio: 'inherit' },
);
