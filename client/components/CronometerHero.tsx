import React, { useEffect, useRef } from "react";

// Данные карточек для левой и правой колонок
const leftCards = [
  {
    color: "orange",
    title: "Log your food",
    desc: "",
    img: "/demo/food.jpg",
  },
  {
    color: "white",
    title: "Calories",
    desc: "500 Consumed\n2000 Burned\n1500 Remaining",
    img: "/demo/calories.jpg",
  },
  {
    color: "yellow",
    title: "Stay active",
    desc: "",
    img: "/demo/active.jpg",
  },
];

const rightCards = [
  {
    color: "white",
    title: "Macros",
    desc: "Protein, Carbs, Fat",
    img: "/demo/macros.jpg",
  },
  {
    color: "green",
    title: "Track vitamins & minerals",
    desc: "",
    img: "/demo/vitamins.jpg",
  },
  {
    color: "blue",
    title: "Heart Rate",
    desc: "Oura Ring: 65 bpm",
    img: "/demo/heart.jpg",
  },
];

function useInfiniteColumnAnimation(ref: React.RefObject<HTMLDivElement>, direction: 1 | -1, speed = 0.4) {
  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    const cards = Array.from(list.children) as HTMLElement[];
    if (cards.length === 0) return;
    // Клонируем для бесконечной прокрутки
    cards.forEach(card => list.appendChild(card.cloneNode(true)));
    const cardHeight = cards[0].offsetHeight + 32; // 32px gap
    let pos = 0;
    let running = true;
    function step() {
      if (!running) return;
      pos += speed * direction;
      if (direction === 1 && pos >= cards.length * cardHeight) pos = 0;
      if (direction === -1 && pos <= 0) pos = cards.length * cardHeight;
      list.style.transform = `translateY(${-pos}px)`;
      requestAnimationFrame(step);
    }
    step();
    return () => { running = false; };
  }, [ref, direction, speed]);
}

export default function CronometerHero() {
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  useInfiniteColumnAnimation(leftRef, 1, 0.4);
  useInfiniteColumnAnimation(rightRef, -1, 0.4);

  return (
    <div className="w-full flex justify-center items-center py-10 bg-gradient-to-r from-blue-100 to-green-100">
      <style>{`
        .columns-wrap {
          display: flex;
          gap: 60px;
          padding: 40px 0;
        }
        .column {
          width: 320px;
          height: 700px;
          overflow: hidden;
          position: relative;
          border-radius: 24px;
          background: transparent;
        }
        .cards-list {
          position: absolute;
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 32px;
        }
        .card {
          background: #fff;
          border-radius: 24px;
          box-shadow: 0 8px 32px rgba(0,0,0,0.13);
          padding: 0;
          overflow: hidden;
          min-height: 220px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-end;
          transition: transform 0.3s;
        }
        .card img {
          width: 100%;
          height: 140px;
          object-fit: cover;
          border-radius: 0 0 24px 24px;
          display: block;
        }
        .card-content {
          padding: 24px 20px 16px 20px;
          width: 100%;
          text-align: center;
        }
        .card-title {
          font-size: 1.3rem;
          font-weight: 600;
          color: #23263a;
          margin-bottom: 8px;
        }
        .card-desc {
          font-size: 1rem;
          color: #444;
          margin-bottom: 0;
          white-space: pre-line;
        }
        .card.orange { background: #ff6f3c; color: #fff; }
        .card.green { background: #4ed17a; color: #fff; }
        .card.yellow { background: #ffd166; color: #23263a; }
        .card.blue { background: #4ea2f1; color: #fff; }
        .card.white { background: #fff; color: #23263a; }
        .card:not(.white) .card-content, .card:not(.white) .card-title, .card:not(.white) .card-desc { color: #fff; }
        @media (max-width: 900px) {
          .columns-wrap { gap: 20px; }
          .column { width: 220px; height: 420px; }
        }
        @media (max-width: 600px) {
          .columns-wrap { flex-direction: column; gap: 30px; align-items: center; }
          .column { width: 90vw; max-width: 320px; height: 320px; }
        }
      `}</style>
      <div className="columns-wrap">
        <div className="column">
          <div className="cards-list" ref={leftRef}>
            {leftCards.map((card, i) => (
              <div className={`card ${card.color}`} key={i}>
                <div className="card-content">
                  <div className="card-title">{card.title}</div>
                  {card.desc && <div className="card-desc">{card.desc}</div>}
                </div>
                <img src={card.img} alt="" />
              </div>
            ))}
          </div>
        </div>
        <div className="column">
          <div className="cards-list" ref={rightRef}>
            {rightCards.map((card, i) => (
              <div className={`card ${card.color}`} key={i}>
                <div className="card-content">
                  <div className="card-title">{card.title}</div>
                  {card.desc && <div className="card-desc">{card.desc}</div>}
                </div>
                <img src={card.img} alt="" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
