import { Contact } from "@prisma/client";
import { prisma } from "../config/database";
import type { CreateContactInput, UpdateContactInput } from "../types/contact";

const excludeDeleted = { deletedAt: null };

export async function findByEmailOrPhone(
  email: string | null,
  phoneNumber: string | null
): Promise<Contact[]> {
  if (!email && !phoneNumber) {
    return [];
  }

  const conditions = [];
  if (email) {
    conditions.push({ email, ...excludeDeleted });
  }
  if (phoneNumber) {
    conditions.push({ phoneNumber, ...excludeDeleted });
  }

  const contacts = await prisma.contact.findMany({
    where: {
      OR: conditions,
    },
    orderBy: { createdAt: "asc" },
  });

  return contacts;
}

export async function findByIds(ids: number[]): Promise<Contact[]> {
  if (ids.length === 0) return [];

  return prisma.contact.findMany({
    where: {
      id: { in: ids },
      ...excludeDeleted,
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function findSecondariesByPrimaryId(
  primaryId: number
): Promise<Contact[]> {
  return prisma.contact.findMany({
    where: {
      linkedId: primaryId,
      ...excludeDeleted,
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function createContact(
  data: CreateContactInput
): Promise<Contact> {
  return prisma.contact.create({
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
  data: UpdateContactInput
): Promise<Contact> {
  return prisma.contact.update({
    where: { id },
    data: {
      linkedId: data.linkedId ?? undefined,
      linkPrecedence: data.linkPrecedence ?? undefined,
    },
  });
}
