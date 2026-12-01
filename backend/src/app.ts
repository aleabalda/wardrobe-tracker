import express from "express";
import routes from "./routes";
import cors from "cors";
import cookieParser from "cookie-parser";

const app = express();

const extraOrigins = (process.env.CORS_ORIGINS ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);
const allowAnyOrigin = extraOrigins.includes("*");
const allowedOriginList = [
  "http://localhost:5173",
  "http://localhost:5174",
  ...extraOrigins,
];

export function isAllowedOrigin(origin: string): boolean {
  return allowAnyOrigin || allowedOriginList.includes(origin);
}

export const allowedOrigins = (
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean) => void,
) => {
  if (!origin) return callback(null, true); // allow non-browser requests
  if (isAllowedOrigin(origin)) return callback(null, true);
  callback(new Error("Not allowed by CORS"));
};

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());
app.use("/api", routes);

export default app;
