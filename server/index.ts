import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { handleBrowseProducts, handleBrowseTree } from "./routes/browse";
import { handleOpenFoodFactsSearch } from "./routes/off-search";
import { handleProductDetails } from "./routes/product-details";
import { handleLogin } from "./routes/auth";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);
  app.post("/api/auth/login", handleLogin);
  app.get("/api/search/products", handleOpenFoodFactsSearch);
  app.get("/api/product/details", handleProductDetails);
  app.get("/api/browse/tree", handleBrowseTree);
  app.get("/api/browse/products", handleBrowseProducts);

  return app;
}
