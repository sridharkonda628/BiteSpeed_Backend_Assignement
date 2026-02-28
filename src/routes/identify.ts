import { Router, Request, Response, NextFunction } from "express";
import { identify } from "../controllers/identifyController";

export const identifyRouter = Router();

function asyncHandler(
  fn: (req: Request, res: Response) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    void fn(req, res).catch(next);
  };
}

identifyRouter.post("/identify", asyncHandler(identify));
