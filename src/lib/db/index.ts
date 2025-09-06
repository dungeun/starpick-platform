// StarPick Database utilities - Mock implementation
import { redis } from "./redis";

// StarPick Mock Prisma implementation
const mockPrisma = {
  user: {
    findMany: () => Promise.resolve([]),
    findFirst: () => Promise.resolve(null),
    findUnique: () => Promise.resolve(null),
    create: () => Promise.reject(new Error("StarPick: Database not implemented")),
    update: () => Promise.reject(new Error("StarPick: Database not implemented")),
    delete: () => Promise.reject(new Error("StarPick: Database not implemented")),
    count: () => Promise.resolve(0),
  },
  campaign: {
    findMany: () => Promise.resolve([]),
    findFirst: () => Promise.resolve(null),
    findUnique: () => Promise.resolve(null),
    create: () => Promise.reject(new Error("StarPick: Database not implemented")),
    update: () => Promise.reject(new Error("StarPick: Database not implemented")),
    delete: () => Promise.reject(new Error("StarPick: Database not implemented")),
    count: () => Promise.resolve(0),
  },
  $disconnect: () => Promise.resolve(),
  $connect: () => Promise.resolve(),
  $transaction: () => Promise.reject(new Error("StarPick: Transaction not implemented")),
};

const prisma = mockPrisma;

export function getRedis() {
  return redis;
}

export async function withTransaction<T>(
  fn: (tx: any) => Promise<T>,
): Promise<T> {
  throw new Error("StarPick: Transactions not implemented in mock mode");
}

export { prisma };

// Mock database for development if no database is configured
export const mockDb = {
  users: [],
  campaigns: [],
  applications: [],
  payments: [],
};

export default prisma;
