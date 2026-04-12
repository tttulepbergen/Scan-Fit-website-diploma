import { useEffect, useRef, useState } from "react";

// ─── НАСТРОЙКИ — МЕНЯЙ ПОД СЕБЯ ──────────────────────────────────────────────

// Слайды телефона — замени на свои пути к изображениям
const PHONE_SLIDES = [
  "/product-phone-mockup1.png",
  "/product-phone-mockup2.png",
  "/product-phone-mockup3.png",
  "/product-phone-mockup4.png",
  "/product-phone-mockup5.png",
];

// Карточки вокруг телефона
const CARDS = [
  {
    id: "card1",
    icon: (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="14" fill="#d6f55e" />
        <path d="M10 16.5l4 4 8-8" stroke="#111" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    title: "Scan & check",
    subtitle: "2,800+ ingredients",
    style: { top: "4%", left: "-2%" },
    delay: 0,
    float: 1,
  },
  {
    id: "card2",
    icon: (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <rect width="32" height="32" rx="10" fill="#4ea2f1" />
        <rect x="8" y="8" width="6" height="6" rx="1.5" fill="white" />
        <rect x="18" y="8" width="6" height="6" rx="1.5" fill="white" />
        <rect x="8" y="18" width="6" height="6" rx="1.5" fill="white" />
        <rect x="18" y="18" width="6" height="6" rx="1.5" fill="white" />
      </svg>
    ),
    title: "Scan barcode",
    subtitle: "Instant result",
    style: { top: "36%", left: "-8%" },
    delay: 150,
    float: -1,
  },
  {
    id: "card3",
    icon: (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="14" fill="#ff6b6b" />
        <path d="M16 9v7l4 4" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    title: "Track diet",
    subtitle: "Daily goals met",
    style: { bottom: "8%", left: "0%" },
    delay: 300,
    float: 1,
  },
  {
    id: "card4",
    icon: (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <rect width="32" height="32" rx="10" fill="#a78bfa" />
        <path d="M10 22c0-3.314 2.686-6 6-6s6 2.686 6 6" stroke="white" strokeWidth="2" strokeLinecap="round" />
        <circle cx="16" cy="12" r="3" fill="white" />
      </svg>
    ),
    title: "Personalize",
    subtitle: "Your restrictions",
    style: { top: "4%", right: "-2%" },
    delay: 100,
    float: -1,
  },
  {
    id: "card5",
    icon: (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <rect width="32" height="32" rx="10" fill="#34d399" />
        <path d="M8 16h16M16 8v16" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    ),
    title: "Healthy choice",
    subtitle: "A grade product",
    style: { top: "38%", right: "-8%" },
    delay: 250,
    float: 1,
  },
  {
    id: "card6",
    icon: (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="14" fill="#fbbf24" />
        <path d="M12 16l3 3 6-6" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    title: "No allergens",
    subtitle: "Safe for you",
    style: { bottom: "8%", right: "0%" },
    delay: 400,
    float: -1,
  },
];

// ─────────────────────────────────────────────────────────────────────────────

export default function HeroAnimation() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [visible, setVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Слайдшоу телефона
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % PHONE_SLIDES.length);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  // Появление при попадании в viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full flex items-center justify-center"
      style={{ minHeight: 520 }}
    >
      {/* CSS анимации качания */}
      <style>{`
        @keyframes float-up {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        @keyframes float-down {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(10px); }
        }
        .float-up { animation: float-up 3.6s ease-in-out infinite; }
        .float-down { animation: float-down 3.6s ease-in-out infinite; }
        .float-up-slow { animation: float-up 4.4s ease-in-out infinite; }
        .float-down-slow { animation: float-down 4.4s ease-in-out infinite; }
      `}</style>

      {/* Центральный телефон */}
      <div
        className="relative z-10"
        style={{
          width: 220,
          transition: "opacity 0.8s, transform 0.8s",
          opacity: visible ? 1 : 0,
          transform: visible ? "scale(1)" : "scale(0.92)",
        }}
      >
        {/* ТЕЛЕФОН — замени src на свой путь к рамке телефона если есть,
            или просто оставь слайды без рамки */}
        <div className="relative">
          {PHONE_SLIDES.map((slide, i) => (
            <img
              key={slide}
              src={slide}
              alt="App screenshot"
              className="w-full object-contain"
              style={{
                position: i === 0 ? "relative" : "absolute",
                top: 0,
                left: 0,
                opacity: activeSlide === i ? 1 : 0,
                transition: "opacity 0.7s ease-in-out",
                borderRadius: 28,
                boxShadow: "0 24px 60px rgba(0,0,0,0.18)",
              }}
            />
          ))}
        </div>

        {/* Точки-индикаторы слайдов */}
        <div className="flex justify-center gap-1.5 mt-4">
          {PHONE_SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => setActiveSlide(i)}
              className="rounded-full transition-all duration-300"
              style={{
                width: activeSlide === i ? 20 : 6,
                height: 6,
                background: activeSlide === i ? "#4ea2f1" : "#d1d5db",
              }}
            />
          ))}
        </div>
      </div>

      {/* Плавающие карточки */}
      {CARDS.map((card) => (
        <div
          key={card.id}
          className={card.float === 1 ? (card.delay < 200 ? "float-up" : "float-up-slow") : (card.delay < 200 ? "float-down" : "float-down-slow")}
          style={{
            position: "absolute",
            ...card.style,
            // Задержка анимации качания
            animationDelay: `${card.delay * 0.5}ms`,
            // Появление
            opacity: visible ? 1 : 0,
            transform: visible ? "translateX(0)" : "translateX(20px)",
            transition: `opacity 0.6s ease ${card.delay}ms, transform 0.6s ease ${card.delay}ms`,
            zIndex: 20,
          }}
        >
          <div
            className="flex items-center gap-3 bg-white rounded-2xl px-4 py-3 shadow-[0_8px_32px_rgba(0,0,0,0.12)]"
            style={{ minWidth: 170, maxWidth: 210, backdropFilter: "blur(8px)" }}
          >
            <div className="shrink-0">{card.icon}</div>
            <div>
              <p className="text-[13px] font-bold text-gray-900 leading-tight">{card.title}</p>
              <p className="text-[11px] text-gray-400 leading-tight mt-0.5">{card.subtitle}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
