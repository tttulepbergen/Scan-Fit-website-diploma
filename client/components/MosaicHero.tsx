import React from "react";

// MosaicHero: Mosaic of cards with infinite animation
// You can adjust images, card count, and animation speed as needed

const cards = [
  { src: "/mosaic1.jpg", alt: "Mosaic 1" },
  { src: "/mosaic2.jpg", alt: "Mosaic 2" },
  { src: "/mosaic3.jpg", alt: "Mosaic 3" },
  { src: "/mosaic4.jpg", alt: "Mosaic 4" },
  { src: "/mosaic5.jpg", alt: "Mosaic 5" },
  { src: "/mosaic6.jpg", alt: "Mosaic 6" },
  { src: "/mosaic7.jpg", alt: "Mosaic 7" },
  { src: "/mosaic8.jpg", alt: "Mosaic 8" },
];

function duplicate(arr: any[], times: number) {
  return Array(times).fill(arr).flat();
}

export default function MosaicHero() {
  // Duplicate cards for seamless animation
  const mosaicCards = duplicate(cards, 3);

  return (
    <div className="relative w-full h-[420px] overflow-hidden bg-gradient-to-r from-blue-100 to-green-100 rounded-3xl shadow-lg">
      <style>{`
        .mosaic-track {
          display: flex;
          width: max-content;
          animation: mosaic-scroll 18s linear infinite;
        }
        @keyframes mosaic-scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-33.333%); }
        }
        .mosaic-card {
          flex: 0 0 180px;
          height: 240px;
          margin: 0 18px;
          border-radius: 24px;
          box-shadow: 0 6px 24px rgba(0,0,0,0.10);
          background: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          transition: transform 0.3s;
        }
        .mosaic-card img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .mosaic-hero-gradient {
          pointer-events: none;
          position: absolute;
          top: 0; left: 0; right: 0; bottom: 0;
          background: linear-gradient(90deg, #eef6fe 0%, rgba(238,246,254,0.0) 12%, rgba(238,246,254,0.0) 88%, #d9eee1 100%);
        }
      `}</style>
      <div className="absolute inset-0 mosaic-hero-gradient z-10" />
      <div className="absolute inset-0 flex items-center">
        <div className="mosaic-track">
          {mosaicCards.map((card, idx) => (
            <div className="mosaic-card" key={idx}>
              <img src={card.src} alt={card.alt} />
            </div>
          ))}
        </div>
      </div>
      <div className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 text-center">
        <h1 className="text-4xl sm:text-5xl font-bold text-[#2f2f39] leading-tight drop-shadow-lg">
          Make the right choices<br className="hidden sm:block" />for your health
        </h1>
        <p className="text-lg text-black mt-6 mb-8 max-w-[560px] mx-auto drop-shadow">
          Scan&Fit deciphers product labels and analyzes the health impact of food products and cosmetics.
        </p>
        <div className="flex items-center gap-4 mb-8 justify-center">
          <a
            href="/restrictions"
            className="px-10 py-3 rounded-full bg-[#4ea2f1] text-white font-semibold hover:bg-[#3e90dd] transition"
          >
            Get Started
          </a>
          <a
            href="#scan-features"
            className="px-10 py-3 rounded-full border-2 border-[#4ea2f1] bg-white text-[#111111] font-semibold hover:bg-[#f5faff] transition"
          >
            Learn More
          </a>
        </div>
      </div>
    </div>
  );
}
