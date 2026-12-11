import express from "express";
import cors from "cors";

/**
 * Builds and configures the Express application.
 * Kept separate from server.js so tests can import `app` without starting a port.
 */
export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  return app;
}
