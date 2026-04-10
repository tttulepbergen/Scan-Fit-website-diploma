import { useState } from "react";
import { Camera, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";

const restrictionData: Record<string, string[]> = {
  Diets: [
    "Alpha gal",
    "Anti-inflammatory diet",
    "Autoimmune protocol (AIP)",
    "Breastfeeding",
    "Caffeine free",
    "Candida overgrowth",
    "Citric acid intolerance",
    "Emulsifier free",
    "Eosinophilic esophagitis",
    "Fructose free",
    "GERD",
    "Gluten free",
    "Gut friendly",
    "Interstitial cystitis",
    "Lactose free",
    "Latex free",
    "Low FODMAP",
    "Low histamine",
    "Low iodine",
    "Low residue",
    "Mediterranean diet",
    "Mold detox",
    "Oral allergy syndrome",
    "Paleo",
    "Pescatarian",
    "Plantricious",
    "Polycystic ovary syndrome (PCOS)",
    "Pregnancy",
    "Seed oil free",
    "Vegan",
    "Vegetarian",
    "30 whole days",
  ],
  "Medical Conditions": [
    "Celiac disease",
    "Crohn's disease",
    "Ulcerative colitis",
    "IBS",
    "SIBO",
    "Diabetes",
    "Prediabetes",
    "Kidney disease",
    "High blood pressure",
    "High cholesterol",
    "Hashimoto's",
    "PCOS",
    "GERD",
    "Migraines",
  ],
  "Allergens & Avoidances": [
    "Peanuts",
    "Tree nuts",
    "Dairy",
    "Eggs",
    "Soy",
    "Wheat",
    "Fish",
    "Shellfish",
    "Sesame",
    "Mustard",
    "Corn",
    "Nightshades",
    "Artificial sweeteners",
    "Food dyes",
    "Preservatives",
    "Alcohol",
  ],
};

const alphaGalOptions = [
  "Mammalian meats",
  "Mammalian by-products",
  "Dairy products",
  "Gelatin",
  "Carrageenan & algae",
];

const itemOptionsMap: Record<string, string[]> = {
  "Diets::Alpha gal": alphaGalOptions,
};

type ActiveItem = {
  group: string;
  label: string;
};

export default function Restrictions() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [activeItem, setActiveItem] = useState<ActiveItem | null>(null);
  const [optionSelectionsByItem, setOptionSelectionsByItem] = useState<Record<string, string[]>>({});
  const [severityByItem, setSeverityByItem] = useState<Record<string, number>>({});
  const [draftOptions, setDraftOptions] = useState<Set<string>>(new Set());
  const [draftSeverity, setDraftSeverity] = useState(100);

  const selectedCount = selected.size;

  const toggleChip = (group: string, label: string) => {
    const key = `${group}::${label}`;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const openItemModal = (group: string, label: string) => {
    const key = `${group}::${label}`;
    const options = itemOptionsMap[key];

    if (options) {
      const savedOptions = optionSelectionsByItem[key] ?? [];
      setDraftOptions(new Set(savedOptions));
    } else {
      setDraftSeverity(severityByItem[key] ?? 100);
    }

    setActiveItem({ group, label });
  };

  const closeModal = () => {
    setActiveItem(null);
  };

  const updateChipSelection = (group: string, label: string, makeSelected: boolean) => {
    const key = `${group}::${label}`;
    setSelected((prev) => {
      const next = new Set(prev);
      if (makeSelected) {
        next.add(key);
      } else {
        next.delete(key);
      }
      return next;
    });
  };

  const activeKey = activeItem ? `${activeItem.group}::${activeItem.label}` : "";
  const activeOptions = activeKey ? itemOptionsMap[activeKey] : undefined;
  const isSelectionModal = Boolean(activeOptions);
  const isAllActiveOptionsSelected = activeOptions ? draftOptions.size === activeOptions.length : false;

  const toggleDraftOption = (option: string) => {
    setDraftOptions((prev) => {
      const next = new Set(prev);
      if (next.has(option)) {
        next.delete(option);
      } else {
        next.add(option);
      }
      return next;
    });
  };

  const saveActiveItem = () => {
    if (!activeItem) {
      return;
    }

    const key = `${activeItem.group}::${activeItem.label}`;
    if (activeOptions) {
      const nextOptions = Array.from(draftOptions);
      setOptionSelectionsByItem((prev) => ({ ...prev, [key]: nextOptions }));
      updateChipSelection(activeItem.group, activeItem.label, nextOptions.length > 0);
      closeModal();
      return;
    }

    setSeverityByItem((prev) => ({ ...prev, [key]: draftSeverity }));
    updateChipSelection(activeItem.group, activeItem.label, true);
    closeModal();
  };

  return (
    <div className="min-h-screen bg-[linear-gradient(to_bottom,#e9eff6_0_50%,#d9eee1_50%_100%)] text-[#0f1115] font-['Avenir_Next','Nunito_Sans','Segoe_UI',sans-serif]">
      <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-28 flex items-center justify-between gap-6">
          <a href="/" className="inline-flex items-center shrink-0">
            <img src="/yuka-logo.svg" alt="Scan&Fit" className="h-14 w-auto" />
          </a>

          <div className="hidden lg:flex items-center flex-1 max-w-[600px]">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Search products by name or barcode number"
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    const query = searchQuery.trim() || "snickers";
                    navigate(`/search?query=${encodeURIComponent(query)}`);
                  }
                }}
                className="w-full h-12 pl-6 pr-14 text-base text-slate-500 placeholder:text-slate-400 border-2 border-[#4b5679] rounded-full bg-white/70 focus:outline-none focus:ring-0"
              />
              <button
                type="button"
                onClick={() => {
                  const query = searchQuery.trim() || "snickers";
                  navigate(`/search?query=${encodeURIComponent(query)}`);
                }}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#4ea2f1] text-white rounded-full flex items-center justify-center hover:bg-[#3e90dd] transition"
              >
                <Search size={22} strokeWidth={2.75} />
              </button>
            </div>
          </div>

          <button className="lg:hidden w-10 h-10 flex flex-col justify-center gap-1.5" aria-label="Toggle navigation" type="button">
            <span className="h-0.5 w-6 bg-slate-700 rounded"></span>
            <span className="h-0.5 w-6 bg-slate-700 rounded"></span>
            <span className="h-0.5 w-6 bg-slate-700 rounded"></span>
          </button>

          <nav className="hidden lg:flex items-center gap-10 text-[17px] font-bold text-slate-700 shrink-0">
            <a href="https://yuka.io/en/team/" className="hover:text-slate-900 transition" title="Team"><Camera size={28} /></a>
            <a href="https://yuka.io/en/app/" className="hover:text-slate-900 transition">Application</a>
            <button type="button" onClick={() => navigate("/")} className="hover:text-slate-900 transition">Browse</button>
            <button type="button" onClick={() => navigate("/")} className="hover:text-slate-900 transition">Login</button>
          </nav>
        </div>
      </header>

      <div className="h-28 bg-white"></div>

      <main className="px-4 py-8 md:py-10">
        <div className="w-full max-w-[760px] mx-auto animate-[fadeUp_420ms_ease-out]">
        <h1 className="text-center font-semibold text-[24px] md:text-[32px] leading-[1.08] tracking-[-0.03em]">
          What are your dietary
          <br />
          restrictions?
        </h1>

        <p className="mt-4 text-center text-[#4a5568] font-medium text-[11px] md:text-[16px] leading-[1.35] max-w-[680px] mx-auto">
          Don't see your restrictions here? No worries. You can pick from 2,800+ ingredients later!
        </p>

        <div className="mt-8 grid gap-6">
          {Object.entries(restrictionData).map(([group, items]) => (
            <section key={group}>
              <h2 className="m-0 mb-3 text-[22px] leading-[1.2] font-semibold">{group}</h2>
              <div className="flex flex-wrap gap-3">
                {items.map((item) => {
                  const key = `${group}::${item}`;
                  const isSelected = selected.has(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        openItemModal(group, item);
                      }}
                      aria-pressed={isSelected}
                      className={[
                        "inline-flex items-center gap-2 rounded-xl border px-3.5 py-3 text-[18px] leading-none transition-all",
                        "hover:-translate-y-px",
                        isSelected
                          ? "bg-[#0f1115] text-white border-[#0f1115]"
                          : "bg-[#f8f8fa] text-[#0f1115] border-[#cbced6] hover:bg-[#e8eaef]",
                      ].join(" ")}
                    >
                      <span>{item}</span>
                      <span className="inline-block w-2.5 h-2.5 border-r-2 border-b-2 border-current rotate-45 -translate-y-px opacity-80" />
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            navigate("/register");
          }}
          className="block w-full max-w-[520px] mx-auto mt-8 h-[58px] rounded-full border-[3px] border-[#0f1115] bg-white text-[12px] md:text-[18px] font-extrabold tracking-[-0.01em] shadow-[0_16px_40px_rgba(15,17,21,0.08)] hover:-translate-y-0.5 transition-transform"
        >
          Continue to more options
        </button>

        <p className="mt-3 min-h-[20px] text-[15px] text-[#2f3a4f]">
          {selectedCount === 0 ? "No options selected yet." : `Selected ${selectedCount} option${selectedCount === 1 ? "" : "s"}.`}
        </p>
        </div>

        <style>{`@keyframes fadeUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }`}</style>
      </main>

      <footer className="bg-white pt-12 overflow-hidden mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:justify-between gap-10">
            <div className="text-center lg:text-left">
              <a className="inline-block mb-4" href="/">
                <img src="/yuka-logo.svg" alt="Scan&Fit logo" className="h-14 w-auto inline-block" />
              </a>
              <div className="flex items-center justify-center lg:justify-start gap-2 flex-wrap">
                <a href="https://apps.apple.com/us/app/yuka-food-cosmetic-scanner/id1092799236" className="inline-flex bg-black rounded-xl px-3 py-2">
                  <img src="/app_store_en.svg" alt="Download on the App Store" className="h-7 w-auto" />
                </a>
                <a href="https://play.google.com/store/apps/details?id=io.yuka.android" className="inline-flex bg-black rounded-xl px-3 py-2">
                  <img src="/google_play_en.svg" alt="Get it on Google Play" className="h-7 w-auto" />
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
              <div>
                <h4 className="text-[#3296ee] font-semibold mb-3">Project</h4>
                <a className="flex items-center mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="/en/team"><Camera size={24} /></a>
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="/en/independence">Independence</a>
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="/en/blog">Blog</a>
              </div>

              <div>
                <h4 className="text-[#3296ee] font-semibold mb-3">Application</h4>
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="/en/app">Features</a>
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="/en/premium-member">Premium version</a>
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="https://help.yuka.io/l/en">Questions ?</a>
              </div>

              <div>
                <h4 className="text-[#3296ee] font-semibold mb-3">Useful links</h4>
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="/en/contact">Contact us</a>
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="/en/press">Press</a>
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="https://help.yuka.io/l/en/article/nlsu1ptphw" target="_blank" rel="noreferrer">Legal notice</a>
              </div>

              <div>
                <div className="text-[#3296ee] font-semibold mb-3">EN</div>
                <a target="_blank" rel="noreferrer" href="https://www.bcorporation.net/en-us/find-a-b-corp/company/yuca-sas/" className="inline-block">
                  <img src="/b-corp-logo.svg" alt="B Corp" className="h-14 w-auto" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8">
          <img src="/footer_mobile.svg" alt="Footer background mobile" className="block sm:hidden w-full h-auto" />
          <img src="/footer_tablet.svg" alt="Footer background tablet" className="hidden sm:block lg:hidden w-full h-auto" />
          <img src="/footer_desktop.svg" alt="Footer background desktop" className="hidden lg:block w-full h-auto" />
        </div>
      </footer>

      {activeItem && (
        <div className="fixed inset-0 z-[120] bg-black/35 flex items-center justify-center p-4" onClick={closeModal}>
          {isSelectionModal ? (
            <div className="w-full max-w-[640px] rounded-[10px] bg-white shadow-xl px-5 py-4" onClick={(event) => event.stopPropagation()}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[40px] leading-none font-semibold text-[#1b1d22] flex items-center gap-2">
                  {activeItem.label}
                  <span className="text-[#a2a7b0] text-[20px]">i</span>
                </h3>
                <button type="button" className="text-[36px] leading-none text-[#1f232b]" onClick={closeModal}>x</button>
              </div>

              <p className="mt-4 text-[30px] leading-tight font-semibold text-[#1b1d22]">Which of these do you avoid?</p>
              <p className="mt-2 text-[18px] leading-snug text-[#717b8a]">
                New to {activeItem.label}? Select all options below to be safe. Otherwise, pick your triggers.
              </p>

              <div className="mt-4 border-t border-[#dde1e7]">
                <button
                  type="button"
                  onClick={() => {
                    setDraftOptions(isAllActiveOptionsSelected ? new Set() : new Set(activeOptions));
                  }}
                  className="w-full flex items-center gap-3 py-3 text-left border-b border-[#dde1e7]"
                >
                  <span className={`w-6 h-6 rounded-[6px] border border-[#bcc3cf] ${isAllActiveOptionsSelected ? "bg-[#d6ee56] border-[#d6ee56]" : "bg-white"}`} />
                  <span className="text-[32px] leading-none text-[#1b1d22]">Select all</span>
                </button>

                {activeOptions?.map((option) => {
                  const checked = draftOptions.has(option);
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => toggleDraftOption(option)}
                      className="w-full flex items-center justify-between gap-4 py-3 text-left border-b border-[#dde1e7]"
                    >
                      <div className="flex items-center gap-3">
                        <span className={`w-6 h-6 rounded-[6px] border border-[#bcc3cf] ${checked ? "bg-[#d6ee56] border-[#d6ee56]" : "bg-white"}`} />
                        <span className="text-[30px] leading-none text-[#1b1d22]">{option}</span>
                      </div>
                      <span className="text-[#a2a7b0] text-[22px]">i</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={saveActiveItem}
                className="mt-4 w-full h-[62px] rounded-full bg-[#d6ee56] text-[32px] font-semibold text-[#111]"
              >
                Save
              </button>
            </div>
          ) : (
            <div className="w-full max-w-[640px] rounded-[10px] bg-white shadow-xl px-5 py-4" onClick={(event) => event.stopPropagation()}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[40px] leading-none font-semibold text-[#1b1d22] flex items-center gap-2">
                  {activeItem.label}
                  <span className="text-[#a2a7b0] text-[20px]">i</span>
                </h3>
                <button type="button" className="text-[36px] leading-none text-[#1f232b]" onClick={closeModal}>x</button>
              </div>

              <p className="mt-4 text-[30px] leading-tight font-semibold text-[#1b1d22]">How severe is this restriction?</p>

              <div className="mt-4 rounded-[8px] bg-[#f7f7f8] border border-[#eceef2] p-4">
                <p className="text-[28px] font-semibold leading-none">Intolerance</p>
                <p className="mt-2 text-[14px] md:text-[18px] leading-snug text-[#2e3138]">I strictly follow {activeItem.label.toLowerCase()}.</p>

                <div className="mt-4">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={draftSeverity}
                    onChange={(event) => setDraftSeverity(Number(event.target.value))}
                    className="w-full accent-[#6f52ff]"
                  />
                </div>

                <div className="mt-1 flex items-center justify-between text-[14px] md:text-[17px] text-[#2f3138]">
                  <span>Preference</span>
                  <span>Intolerance</span>
                </div>

                <div className="mt-3 flex justify-center">
                  <span className="inline-flex items-center gap-2 text-[14px] md:text-[16px] text-[#7e8592] bg-[#f0f1f4] rounded-full px-3 py-1.5">Drag to edit</span>
                </div>
              </div>

              <button
                type="button"
                onClick={saveActiveItem}
                className="mt-4 w-full h-[62px] rounded-full bg-[#d6ee56] text-[30px] md:text-[32px] font-semibold text-[#111]"
              >
                Save selection
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
