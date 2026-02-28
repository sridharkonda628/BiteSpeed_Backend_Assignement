import { Contact } from "@prisma/client";
import { prisma } from "../config/database";
import * as contactRepo from "../repositories/contactRepository";
import type { IdentifyResponse } from "../types/identify";

function getPrimaryId(contact: Contact): number {
  return contact.linkPrecedence === "primary" ? contact.id : (contact.linkedId ?? contact.id);
}

/**
 * Deterministic primary selection: oldest by createdAt, then by id for tie-break.
 */
function getCanonicalPrimary(contacts: Contact[]): Contact {
  const primaries = contacts.filter((c) => c.linkPrecedence === "primary");
  const candidates = primaries.length > 0 ? primaries : contacts;
  const sorted = [...candidates].sort((a, b) => {
    const t = a.createdAt.getTime() - b.createdAt.getTime();
    return t !== 0 ? t : a.id - b.id;
  });
  return sorted[0];
}

function collectEmailsPrimaryFirst(primary: Contact, secondaries: Contact[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  if (primary.email && !seen.has(primary.email)) {
    seen.add(primary.email);
    result.push(primary.email);
  }
  for (const s of secondaries) {
    if (s.email && !seen.has(s.email)) {
      seen.add(s.email);
      result.push(s.email);
    }
  }
  return result;
}

function collectPhonesPrimaryFirst(primary: Contact, secondaries: Contact[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  if (primary.phoneNumber && !seen.has(primary.phoneNumber)) {
    seen.add(primary.phoneNumber);
    result.push(primary.phoneNumber);
  }
  for (const s of secondaries) {
    if (s.phoneNumber && !seen.has(s.phoneNumber)) {
      seen.add(s.phoneNumber);
      result.push(s.phoneNumber);
    }
  }
  return result;
}

function graphHasEmail(primary: Contact, secondaries: Contact[], email: string | null): boolean {
  if (!email) return true;
  if (primary.email === email) return true;
  return secondaries.some((s) => s.email === email);
}

function graphHasPhone(primary: Contact, secondaries: Contact[], phone: string | null): boolean {
  if (!phone) return true;
  if (primary.phoneNumber === phone) return true;
  return secondaries.some((s) => s.phoneNumber === phone);
}

export async function reconcile(
  email: string | null,
  phoneNumber: string | null
): Promise<IdentifyResponse> {
  return prisma.$transaction(async (tx) => {
    const matched = await contactRepo.findByEmailOrPhone(email, phoneNumber, tx);
    if (matched.length === 0) {
      const primary = await contactRepo.createContact(
        {
          email: email ?? undefined,
          phoneNumber: phoneNumber ?? undefined,
          linkPrecedence: "primary",
        },
        tx
      );
      const emails: string[] = [];
      const phones: string[] = [];
      if (primary.email) emails.push(primary.email);
      if (primary.phoneNumber) phones.push(primary.phoneNumber);
      return {
        contact: {
          primaryContactId: primary.id,
          emails,
          phoneNumbers: phones,
          secondaryContactIds: [],
        },
      };
    }

    const primaryIds = [...new Set(matched.map((c) => getPrimaryId(c)))];
    const allInGraph = await contactRepo.findByIds(primaryIds, tx);
    const canonicalPrimary = getCanonicalPrimary(allInGraph);

    const primariesToConvert = allInGraph.filter(
      (c) =>
        c.linkPrecedence === "primary" &&
        c.id !== canonicalPrimary.id
    );
    for (const p of primariesToConvert) {
      await contactRepo.updateContact(
        p.id,
        { linkPrecedence: "secondary", linkedId: canonicalPrimary.id },
        tx
      );
    }

    const secondaries = await contactRepo.findSecondariesByPrimaryId(
      canonicalPrimary.id,
      tx
    );
    const allSecondaries = [
      ...primariesToConvert,
      ...secondaries,
    ];

    const hasNewEmail = !graphHasEmail(canonicalPrimary, allSecondaries, email);
    const hasNewPhone = !graphHasPhone(canonicalPrimary, allSecondaries, phoneNumber);
    const shouldCreateSecondary = hasNewEmail || hasNewPhone;
    if (shouldCreateSecondary) {
      const created = await contactRepo.createContact(
        {
          email: email ?? undefined,
          phoneNumber: phoneNumber ?? undefined,
          linkedId: canonicalPrimary.id,
          linkPrecedence: "secondary",
        },
        tx
      );
      allSecondaries.push(created);
    }

    const primaryEmails = collectEmailsPrimaryFirst(canonicalPrimary, allSecondaries);
    const primaryPhones = collectPhonesPrimaryFirst(canonicalPrimary, allSecondaries);

    const secondaryIds = allSecondaries.map((s) => s.id);

    return {
      contact: {
        primaryContactId: canonicalPrimary.id,
        emails: primaryEmails,
        phoneNumbers: primaryPhones,
        secondaryContactIds: secondaryIds,
      },
    };
  });
}
