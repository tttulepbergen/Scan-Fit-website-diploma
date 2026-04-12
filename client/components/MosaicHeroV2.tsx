import React, { useEffect, useRef } from "react";

// Demo cards for both columns
const column1 = [
  {
    img: "/demo/food.jpg",
    title: "Log your food",
    desc: "",
    color: "bg-[#ff6f3c] text-white",
  },
  {
    img: "/demo/calories.jpg",
    title: "Calories",
    desc: "500 Consumed\n2000 Burned\n1500 Remaining",
    color: "bg-white text-[#23263a]",
  },
  {
    img: "/demo/active.jpg",
    title: "Stay active",
    desc: "",
    color: "bg-[#ffd166] text-[#23263a]",
  },
  {
    img: "/demo/heart.jpg",
    title: "Heart Rate",
    desc: "Oura Ring: 65 bpm",
    color: "bg-[#4ea2f1] text-white",
  },
];

const column2 = [
  {
    img: "/demo/macros.jpg",
    title: "Macros",
    desc: "Protein, Carbs, Fat",
    color: "bg-white text-[#23263a]",
  },
  {
    img: "/demo/vitamins.jpg",
    title: "Track vitamins & minerals",
    desc: "",
    color: "bg-[#4ed17a] text-white",
  },
  {
    img: "/demo/sleep.jpg",
    title: "Sleep",
    desc: "8h 15m last night",
    color: "bg-[#23263a] text-white",
  },
  {
    img: "/demo/steps.jpg",
    title: "Steps",
    desc: "10,000 today!",
    color: "bg-[#ffd166] text-[#23263a]",
  },
];

function useMosaicScroll(ref, direction, duration) {
  useEffect(() => {
    const el = ref.current as HTMLElement | null;
    if (!el) return;
    // Duplicate for seamless loop
    const children = Array.from(el.children) as HTMLElement[];
    children.forEach(child => el.appendChild(child.cloneNode(true)));
    el.style.animation = `mosaic-scroll-${direction} ${duration}s linear infinite`;
    return () => {
      el.style.animation = "none";
      // Remove duplicates on cleanup
      while (el.children.length > children.length) el.removeChild(el.lastChild);
    };
  }, [ref, direction, duration]);
}

export default function MosaicHeroV2() {
  const col1Ref = useRef(null);
  const col2Ref = useRef(null);
  useMosaicScroll(col1Ref, "up", 40);
  useMosaicScroll(col2Ref, "down", 40);

  return (
    <div className="w-full flex flex-col md:flex-row gap-10 items-center justify-between min-h-[800px]">
      {/* Left: Text content */}
      <div className="flex-1 flex flex-col justify-center items-start max-w-xl w-full z-10 pt-8 md:pt-14">
        <h1 className="text-4xl sm:text-5xl font-bold text-[#2f2f39] leading-tight">
          Make the right choices<br className="hidden sm:block" />for your health
        </h1>
        <p className="text-lg text-black mt-6 mb-8 max-w-[560px]">
          Scan&Fit deciphers product labels and analyzes the health impact of food products and cosmetics.
        </p>
        <div className="flex items-center gap-4 mb-8">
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
        <div className="hidden md:flex items-center gap-3">
          <a href="https://apps.apple.com/app/yuka-food-cosmetic-scanner/id1092799236" className="inline-flex bg-black rounded-xl px-3 py-2">
            <img src="/app_store_en.svg" alt="Download" className="h-8 w-auto" />
          </a>
          <a href="https://play.google.com/store/apps/details?id=io.yuka.android" className="inline-flex bg-black rounded-xl px-3 py-2">
            <img src="/google_play_en.svg" alt="Download" className="h-8 w-auto" />
          </a>
        </div>
      </div>
      {/* Right: Mosaic animation */}
      <div className="flex-1 flex justify-center items-center w-full max-w-2xl min-h-[800px]">
        <div className="relative flex gap-10 h-[800px] w-[600px]" style={{maskImage: 'linear-gradient(to bottom, transparent 0%, black 10%, black 90%, transparent 100%)', WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 10%, black 90%, transparent 100%)'}}>
          {/* Column 1 (scroll up) */}
          <div className="w-[280px] h-full overflow-hidden">
            <div ref={col1Ref} className="flex flex-col gap-5 w-full">
              {column1.map((card, i) => (
                <div key={i} className={`rounded-[40px] mb-0 ${card.color} shadow-xl flex flex-col items-center justify-end min-h-[220px] w-full overflow-hidden`}>
                  <div className="w-full flex-1 flex flex-col items-center justify-center p-8">
                    <div className="text-2xl font-bold mb-2 text-center whitespace-pre-line">{card.title}</div>
                    {card.desc && <div className="text-base text-center whitespace-pre-line">{card.desc}</div>}
                  </div>
                  <img src={card.img} alt="" className="w-full h-[140px] object-cover rounded-b-[40px]" />
                </div>
              ))}
            </div>
          </div>
          {/* Column 2 (scroll down) */}
          <div className="w-[280px] h-full overflow-hidden">
            <div ref={col2Ref} className="flex flex-col gap-5 w-full">
              {column2.map((card, i) => (
                <div key={i} className={`rounded-[40px] mb-0 ${card.color} shadow-xl flex flex-col items-center justify-end min-h-[220px] w-full overflow-hidden`}>
                  <div className="w-full flex-1 flex flex-col items-center justify-center p-8">
                    <div className="text-2xl font-bold mb-2 text-center whitespace-pre-line">{card.title}</div>
                    {card.desc && <div className="text-base text-center whitespace-pre-line">{card.desc}</div>}
                  </div>
                  <img src={card.img} alt="" className="w-full h-[140px] object-cover rounded-b-[40px]" />
                </div>
              ))}
            </div>
          </div>
          <style>{`
            @keyframes mosaic-scroll-up {
              0% { transform: translateY(0); }
              100% { transform: translateY(-50%); }
            }
            @keyframes mosaic-scroll-down {
              0% { transform: translateY(-50%); }
              100% { transform: translateY(0); }
            }
            .mosaic-scroll-up {
              animation: mosaic-scroll-up 40s linear infinite;
            }
            .mosaic-scroll-down {
              animation: mosaic-scroll-down 40s linear infinite;
            }
          `}</style>
        </div>
      </div>
    </div>
  );
}
