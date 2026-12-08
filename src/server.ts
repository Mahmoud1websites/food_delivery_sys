import express from "express";
import authRoutes from "./routes/auth.routes.ts";
import CookieParser from "cookie-parser";
import cors from "cors";
import { env } from "./config/env";

const app = express();

app.use(express.json());
app.use(CookieParser());
app.use(
  cors({
    origin: ["http://localhost:5173"],
    credentials: true,
  }),
);
app.use("/api/auth", authRoutes);

app.listen(env.port, () => {
  console.log(`Listening to port ${env.port}`);
});
