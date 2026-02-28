import { Request, Response } from "express";
import { z } from "zod";
import * as identifyService from "../services/identifyService";

const identifyBodySchema = z.object({
  email: z.string().email().optional().nullable(),
  phoneNumber: z.string().optional().nullable(),
}).refine(
  (data) => data.email != null || data.phoneNumber != null,
  { message: "At least one of email or phoneNumber is required" }
);

export async function identify(req: Request, res: Response): Promise<void> {
  const parsed = identifyBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "Validation failed",
      details: parsed.error.flatten(),
    });
    return;
  }

  const { email, phoneNumber } = parsed.data;
  try {
    const result = await identifyService.reconcile(
      email ?? null,
      phoneNumber ?? null
    );
    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({
      error: "Internal server error",
    });
  }
}
