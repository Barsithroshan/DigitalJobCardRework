import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

export async function getDatabaseStatus() {
  const startedAt = Date.now();

  try {
    await prisma.$queryRaw`SELECT 1`;
    return {
      status: 'connected',
      ok: true,
      latencyMs: Date.now() - startedAt
    };
  } catch (error) {
    return {
      status: 'disconnected',
      ok: false,
      latencyMs: Date.now() - startedAt,
      error: error.message
    };
  }
}