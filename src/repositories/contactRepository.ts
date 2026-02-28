import { Contact } from "@prisma/client";
import { prisma } from "../config/database";
import type { CreateContactInput, UpdateContactInput } from "../types/contact";
import type { PrismaClientLike } from "../types/database";

const excludeDeleted = { deletedAt: null };

function getClient(client?: PrismaClientLike) {
  return client ?? prisma;
}

export async function findByEmailOrPhone(
  email: string | null,
  phoneNumber: string | null,
  client?: PrismaClientLike
): Promise<Contact[]> {
  if (!email && !phoneNumber) {
    return [];
  }

  const db = getClient(client);
  const conditions = [];
  if (email) {
    conditions.push({ email, ...excludeDeleted });
  }
  if (phoneNumber) {
    conditions.push({ phoneNumber, ...excludeDeleted });
  }

  const contacts = await db.contact.findMany({
    where: { OR: conditions },
    orderBy: { createdAt: "asc" },
  });

  return contacts;
}

export async function findByIds(
  ids: number[],
  client?: PrismaClientLike
): Promise<Contact[]> {
  if (ids.length === 0) return [];

  const db = getClient(client);
  return db.contact.findMany({
    where: { id: { in: ids }, ...excludeDeleted },
    orderBy: { createdAt: "asc" },
  });
}

export async function findSecondariesByPrimaryId(
  primaryId: number,
  client?: PrismaClientLike
): Promise<Contact[]> {
  const db = getClient(client);
  return db.contact.findMany({
    where: { linkedId: primaryId, ...excludeDeleted },
    orderBy: { createdAt: "asc" },
  });
}

export async function createContact(
  data: CreateContactInput,
  client?: PrismaClientLike
): Promise<Contact> {
  const db = getClient(client);
  return db.contact.create({
    data: {
      email: data.email ?? undefined,
      phoneNumber: data.phoneNumber ?? undefined,
      linkedId: data.linkedId ?? undefined,
      linkPrecedence: data.linkPrecedence,
    },
  });
}

export async function updateContact(
  id: number,
  data: UpdateContactInput,
  client?: PrismaClientLike
): Promise<Contact> {
  const db = getClient(client);
  return db.contact.update({
    where: { id },
    data: {
      linkedId: data.linkedId ?? undefined,
      linkPrecedence: data.linkPrecedence ?? undefined,
    },
  });
}
