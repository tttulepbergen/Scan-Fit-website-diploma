import { RequestHandler } from "express";
import {
  AnalyzeProductPayload,
  buildHealthInfo,
  buildUserInformation,
  HealthVerdictResponse,
  StoredRestrictionSelection,
} from "../../shared/ai";
import { UserDetailsResponse } from "../../shared/api";

const AI_ANALYZE_URL = "http://46.101.137.109:8001/analyze-scan";
const AI_TIMEOUT_MS = 20000;

type AnalyzeVerdictRequest = {
  product: AnalyzeProductPayload;
  userDetails?: UserDetailsResponse | null;
  restrictions?: StoredRestrictionSelection[];
};

const sanitizeFileName = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "product-image";

const fetchImageAsFile = async (imageUrl: string, productName?: string) => {
  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error(`Failed to download product image: ${response.status}`);
  }

  const blob = await response.blob();
  const contentType = response.headers.get("content-type") || blob.type || "image/jpeg";
  const extension = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";

  return {
    blob,
    filename: `${sanitizeFileName(productName ?? "product")}.${extension}`,
  };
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
      const verdict = extractVerdict(item);
      if (verdict) {
        return verdict;
      }
    }
    return null;
  }

  if (!isRecord(payload)) {
    return null;
  }

  const preferredKeys = [
    "health_verdict",
    "healthVerdict",
    "verdict",
    "analysis",
    "summary",
    "message",
    "result",
    "response",
  ];

  for (const key of preferredKeys) {
    const verdict = extractVerdict(payload[key]);
    if (verdict) {
      return verdict;
    }
  }

  for (const value of Object.values(payload)) {
    const verdict = extractVerdict(value);
    if (verdict) {
      return verdict;
    }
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

  try {
    const formData = new FormData();

    if (product.imageUrl) {
      try {
        const file = await fetchImageAsFile(product.imageUrl, product.name);
        formData.append("file", file.blob, file.filename);
      } catch (error) {
        console.error(error);
      }
    }

    formData.append(
      "user_information",
      JSON.stringify(
        buildUserInformation({
          details: body.userDetails ?? undefined,
          restrictions: body.restrictions ?? [],
        }),
      ),
    );
    formData.append(
      "health_info",
      JSON.stringify(
        buildHealthInfo({
          product,
          restrictions: body.restrictions ?? [],
        }),
      ),
    );

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, AI_TIMEOUT_MS);

    try {
      const response = await fetch(AI_ANALYZE_URL, {
        method: "POST",
        headers: {
          accept: "application/json",
        },
        body: formData,
        signal: controller.signal,
      });

      const contentType = response.headers.get("content-type") || "";
      const raw = contentType.includes("application/json")
        ? await response.json()
        : await response.text();

      if (!response.ok) {
        res.status(502).json({
          message: `AI service failed with ${response.status}`,
          raw,
        });
        return;
      }

      const verdict =
        extractVerdict(raw) ??
        "Health verdict is unavailable right now. Please try again in a moment.";

      const payload: HealthVerdictResponse = {
        verdict,
        raw,
      };

      res.status(200).json(payload);
    } finally {
      clearTimeout(timeoutId);
    }
  } catch (error) {
    console.error(error);
    const message =
      error instanceof DOMException && error.name === "AbortError"
        ? `AI request timed out after ${AI_TIMEOUT_MS}ms`
        : error instanceof Error
          ? error.message
          : "Unable to analyze product health verdict";

    res.status(502).json({
      message,
    });
  }
};
