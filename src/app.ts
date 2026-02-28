import express, { Express } from "express";
import { healthRouter } from "./routes";

const app: Express = express();

app.use(express.json());
app.use("/", healthRouter);

export default app;
