import "./global.css";

import { Toaster } from "@/components/ui/toaster";
import { createRoot } from "react-dom/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useNavigate } from "react-router-dom";
import { useCallback } from "react";
import { CameraDropdown } from "@/components/ui/CameraDropdown";
import { hasAuthSession, tokenStore } from "@/lib/auth";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import ProductDetails from "@/pages/ProductDetails";
import Search from "@/pages/Search";
import Profile from "./pages/Profile";
import Restrictions from "./pages/Restrictions";
import Register from "./pages/Register";
import Application from "./pages/Application";

const queryClient = new QueryClient();


function AppWithCamera() {
  const navigate = useNavigate();


  // AI-сканирование через камеру (только image_url + user_information)
  const handleAiScan = useCallback(async (file: File) => {
    if (!hasAuthSession()) {
      alert("Login required");
      return;
    }
    const accessToken = tokenStore.getAccessToken();

    // Здесь должен быть upload фото на сервер/облако, чтобы получить image_url
    // Пример: const uploadRes = await uploadFileToServer(file); const image_url = uploadRes.url;
    // Если upload endpoint отсутствует — показываем ошибку:
    alert("Сначала загрузите фото на сервер или облако, чтобы получить ссылку (image_url) для анализа. Отправка файла напрямую не поддерживается бекендом.");
    return;

    // Если бы image_url был:
    // const image_url = "https://your-server.com/uploads/yourfile.jpg";
    // const userInfoObj = { age: 25, gender: "male" }; // пример
    // const response = await fetch("/api/v1/product/product-scans/request", {
    //   method: "POST",
    //   headers: {
    //     "Content-Type": "application/json",
    //     Authorization: `Bearer ${accessToken}`,
    //   },
    //   body: JSON.stringify({
    //     image_url,
    //     user_information: JSON.stringify(userInfoObj),
    //   }),
    // });
    // if (!response.ok) throw new Error("AI scan failed");
    // const data = await response.json();
    // navigate("/product/ai-scan", {
    //   state: {
    //     verdict: data.verdict,
    //     aiPhotoUrl: image_url,
    //     aiProductName: data.productName || "Product from photo",
    //   },
    // });
  }, [navigate]);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        {/* CameraDropdown в header */}
        <div className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-28 flex items-center justify-between gap-6">
            <a href="/" className="inline-flex items-center shrink-0">
              <img src="/yuka-logo.svg" alt="Scan&Fit" className="h-14 w-auto" />
            </a>
            <div className="flex-1" />
            <CameraDropdown onAiScan={handleAiScan} />
          </div>
        </div>
        <div className="h-28" />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/search" element={<Search />} />
          <Route path="/product/:productId" element={<ProductDetails />} />
          <Route path="/product/ai-scan" element={<ProductDetails />} />
          <Route path="/restrictions" element={<Restrictions />} />
          <Route path="/application" element={<Application />} />
          <Route path="/register" element={<Register />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <AppWithCamera />
  </BrowserRouter>
);
