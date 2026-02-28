import express, { Express, Request, Response, NextFunction } from "express";
import { healthRouter, identifyRouter } from "./routes";

const app: Express = express();

app.use(express.json());
app.use("/", healthRouter);
app.use("/", identifyRouter);

// Express error handler requires 4 parameters
app.use((_err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  res.status(500).json({ error: "Internal server error" });
});
export default app;
