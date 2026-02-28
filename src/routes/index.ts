import { Router } from "express";
import { identifyRouter } from "./identify";

export const healthRouter = Router();

healthRouter.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

export { identifyRouter };
