import "dotenv/config";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { adminRouter } from "./routes/admin";
import { publicRouter } from "./routes/public";

const app = express();
const PORT = Number(process.env.PORT || 4000);
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:3000";

app.use(
  cors({
    origin: FRONTEND_ORIGIN,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

const healthHandler = (_req: express.Request, res: express.Response) => {
  res.status(200).json({
    ok: true,
    service: "dermatrust-backend",
    timestamp: new Date().toISOString(),
  });
};

app.get("/", healthHandler);
app.get("/health", healthHandler);
app.get("/api/health", healthHandler);

app.use("/api", publicRouter);
app.use("/api/admin", adminRouter);

app.listen(PORT, () => {
  console.log(`DermaTrust backend running on http://localhost:${PORT}`);
});
