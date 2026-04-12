import { RequestHandler } from "express";
import {
  buildUserInformation,
  HealthVerdictResponse,
  StoredRestrictionSelection,
  AnalyzeProductPayload,
} from "../../shared/ai";
import { UserDetailsResponse } from "../../shared/api";

// AI-сервис поддерживает /analyze-scan-url — принимает image_url как JSON
// Не нужно скачивать файл — AI сам скачает картинку по URL
const AI_ANALYZE_URL_ENDPOINT = "http://46.101.137.109:8001/analyze-scan-url";
const AI_TIMEOUT_MS = 60000;

type AnalyzeVerdictRequest = {
  product: AnalyzeProductPayload;
  userDetails?: UserDetailsResponse | null;
  restrictions?: StoredRestrictionSelection[];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const extractVerdict = (payload: unknown): string | null => {
  if (typeof payload === "string") {
    const trimmed = payload.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (Array.isArray(payload)) {
    for (const item of payload) {
      const v = extractVerdict(item);
      if (v) return v;
    }
    return null;
  }
  if (!isRecord(payload)) return null;
  const preferredKeys = ["verdict", "health_verdict", "healthVerdict", "analysis", "summary", "message", "result", "response"];
  for (const key of preferredKeys) {
    const v = extractVerdict(payload[key]);
    if (v) return v;
  }
  for (const value of Object.values(payload)) {
    const v = extractVerdict(value);
    if (v) return v;
  }
  return null;
};

export const handleAiHealthVerdict: RequestHandler = async (req, res) => {
  const body = req.body as AnalyzeVerdictRequest;
  const product = body?.product;

  if (!product?.name) {
    res.status(400).json({ message: "Product name is required" });
    return;
  }

  const imageUrl = product.imageUrl;
  if (!imageUrl || !imageUrl.startsWith("http")) {
    res.status(400).json({ message: "Valid image URL is required" });
    return;
  }

  try {
    const userInformation = buildUserInformation({
      details: body.userDetails ?? undefined,
      restrictions: body.restrictions ?? [],
    });

    console.log("[ai-health-verdict] image_url:", imageUrl);
    console.log("[ai-health-verdict] user_information keys:", Object.keys(userInformation));

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

    try {
      const response = await fetch(AI_ANALYZE_URL_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({
          image_url: imageUrl,
          user_information: userInformation,
        }),
        signal: controller.signal,
      });

      const contentType = response.headers.get("content-type") || "";
      const raw = contentType.includes("application/json")
        ? await response.json()
        : await response.text();

      console.log("[ai-health-verdict] AI status:", response.status);

      if (!response.ok) {
        console.error("[ai-health-verdict] AI error:", raw);
        res.status(502).json({ message: `AI service failed with ${response.status}`, raw });
        return;
      }

      // AI /analyze-scan-url возвращает { product_name, result: { verdict, ... } }
      const verdict =
        extractVerdict(raw) ??
        "Health verdict is unavailable right now. Please try again in a moment.";

      const payload: HealthVerdictResponse = { verdict, raw };
      res.status(200).json(payload);
    } finally {
      clearTimeout(timeoutId);
    }
  } catch (error) {
    console.error("[ai-health-verdict] Error:", error);
    const message =
      error instanceof Error && error.name === "AbortError"
        ? `AI request timed out after ${AI_TIMEOUT_MS / 1000}s`
        : error instanceof Error
        ? error.message
        : "Unable to analyze product health verdict";
    res.status(502).json({ message });
  }
};