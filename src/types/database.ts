import type { PrismaClient } from "@prisma/client";

export type PrismaClientLike = Pick<PrismaClient, "contact">;
