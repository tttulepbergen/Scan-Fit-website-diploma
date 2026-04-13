import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { handleBrowseProducts, handleBrowseTree } from "./routes/browse";
import { handleOpenFoodFactsSearch } from "./routes/off-search";
import { handleProductDetails } from "./routes/product-details";
import { handleAiHealthVerdict } from "./routes/ai-health-verdict";

export function createServer() {
  const app = express();

  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // ✅ Browse — Fooducate (через Express)
  app.get("/api/browse/tree", handleBrowseTree);
  app.get("/api/browse/products", handleBrowseProducts);

  // ✅ Search — OpenFoodFacts (через Express)
  app.get("/api/search/products", handleOpenFoodFactsSearch);

  // ✅ Product details — OpenFoodFacts (через Express)
  app.get("/api/product/details", handleProductDetails);

  // ✅ AI health verdict (через Express → AI сервис)
  app.post("/api/ai/health-verdict", handleAiHealthVerdict);

  // ❌ НЕТ /api/auth/login — авторизация идёт через Vite proxy → Go сервер

  return app;
}