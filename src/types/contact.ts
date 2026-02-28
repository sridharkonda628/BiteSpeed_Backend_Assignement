export type LinkPrecedence = "primary" | "secondary";

export interface CreateContactInput {
  email?: string | null;
  phoneNumber?: string | null;
  linkedId?: number | null;
  linkPrecedence: LinkPrecedence;
}

export interface UpdateContactInput {
  linkedId?: number | null;
  linkPrecedence?: LinkPrecedence;
}
