/**
 * StarPick - Prisma 목업 (빌드 에러 방지용)
 * 실제 데이터베이스 없이 빌드가 가능하도록 하는 임시 목업
 */

// 기본 에러 반환 함수
const throwNotImplemented = () => {
  throw new Error("StarPick: Database operations are not implemented in this version");
};

// Prisma 목업 객체
export const prisma = {
  user: {
    findMany: throwNotImplemented,
    findFirst: throwNotImplemented,
    findUnique: throwNotImplemented,
    create: throwNotImplemented,
    update: throwNotImplemented,
    delete: throwNotImplemented,
    count: throwNotImplemented,
  },
  campaign: {
    findMany: throwNotImplemented,
    findFirst: throwNotImplemented,
    findUnique: throwNotImplemented,
    create: throwNotImplemented,
    update: throwNotImplemented,
    delete: throwNotImplemented,
    count: throwNotImplemented,
  },
  application: {
    findMany: throwNotImplemented,
    findFirst: throwNotImplemented,
    findUnique: throwNotImplemented,
    create: throwNotImplemented,
    update: throwNotImplemented,
    delete: throwNotImplemented,
    count: throwNotImplemented,
  },
  business: {
    findMany: throwNotImplemented,
    findFirst: throwNotImplemented,
    findUnique: throwNotImplemented,
    create: throwNotImplemented,
    update: throwNotImplemented,
    delete: throwNotImplemented,
    count: throwNotImplemented,
  },
  profile: {
    findMany: throwNotImplemented,
    findFirst: throwNotImplemented,
    findUnique: throwNotImplemented,
    create: throwNotImplemented,
    update: throwNotImplemented,
    delete: throwNotImplemented,
    count: throwNotImplemented,
  },
  businessProfile: {
    findMany: throwNotImplemented,
    findFirst: throwNotImplemented,
    findUnique: throwNotImplemented,
    create: throwNotImplemented,
    update: throwNotImplemented,
    delete: throwNotImplemented,
    count: throwNotImplemented,
  },
  category: {
    findMany: throwNotImplemented,
    findFirst: throwNotImplemented,
    findUnique: throwNotImplemented,
    create: throwNotImplemented,
    update: throwNotImplemented,
    delete: throwNotImplemented,
    count: throwNotImplemented,
  },
  languagePack: {
    findMany: throwNotImplemented,
    findFirst: throwNotImplemented,
    findUnique: throwNotImplemented,
    create: throwNotImplemented,
    update: throwNotImplemented,
    delete: throwNotImplemented,
    count: throwNotImplemented,
  },
  uiSection: {
    findMany: throwNotImplemented,
    findFirst: throwNotImplemented,
    findUnique: throwNotImplemented,
    create: throwNotImplemented,
    update: throwNotImplemented,
    delete: throwNotImplemented,
    count: throwNotImplemented,
  },
  siteConfig: {
    findMany: throwNotImplemented,
    findFirst: throwNotImplemented,
    findUnique: throwNotImplemented,
    create: throwNotImplemented,
    update: throwNotImplemented,
    delete: throwNotImplemented,
    count: throwNotImplemented,
  },
  payment: {
    findMany: throwNotImplemented,
    findFirst: throwNotImplemented,
    findUnique: throwNotImplemented,
    create: throwNotImplemented,
    update: throwNotImplemented,
    delete: throwNotImplemented,
    count: throwNotImplemented,
  },
  post: {
    findMany: throwNotImplemented,
    findFirst: throwNotImplemented,
    findUnique: throwNotImplemented,
    create: throwNotImplemented,
    update: throwNotImplemented,
    delete: throwNotImplemented,
    count: throwNotImplemented,
  },
  report: {
    findMany: throwNotImplemented,
    findFirst: throwNotImplemented,
    findUnique: throwNotImplemented,
    create: throwNotImplemented,
    update: throwNotImplemented,
    delete: throwNotImplemented,
    count: throwNotImplemented,
  },
  settlement: {
    findMany: throwNotImplemented,
    findFirst: throwNotImplemented,
    findUnique: throwNotImplemented,
    create: throwNotImplemented,
    update: throwNotImplemented,
    delete: throwNotImplemented,
    count: throwNotImplemented,
  },
  translation: {
    findMany: throwNotImplemented,
    findFirst: throwNotImplemented,
    findUnique: throwNotImplemented,
    create: throwNotImplemented,
    update: throwNotImplemented,
    delete: throwNotImplemented,
    count: throwNotImplemented,
  },
  withdrawal: {
    findMany: throwNotImplemented,
    findFirst: throwNotImplemented,
    findUnique: throwNotImplemented,
    create: throwNotImplemented,
    update: throwNotImplemented,
    delete: throwNotImplemented,
    count: throwNotImplemented,
  },
  // 기타 필요한 메소드들
  $disconnect: async () => {
    console.log("StarPick: Prisma mock disconnect");
  },
  $connect: async () => {
    console.log("StarPick: Prisma mock connect");
  },
  $transaction: throwNotImplemented,
  $queryRaw: throwNotImplemented,
  $executeRaw: throwNotImplemented,
};

export default prisma;