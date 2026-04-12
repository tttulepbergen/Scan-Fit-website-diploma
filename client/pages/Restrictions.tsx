import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { restrictionsJson } from "@/lib/restrictions.json";
import { useRestrictionSchema, RestrictionItem } from "@/lib/restrictionSchema";
import { buildStoredRestrictions, saveRestrictions } from "@/lib/restrictionsStore";

type ActiveItem = {
  categoryId: string;
  item: RestrictionItem;
};

type SeverityLevel = 0 | 1 | 2;

const SEVERITY_OPTIONS: { level: SeverityLevel; label: string; desc: string }[] = [
  { level: 0, label: "Preference", desc: "I generally try to avoid this." },
  { level: 1, label: "Strict preference", desc: "I strongly prefer to avoid this." },
  { level: 2, label: "Intolerance", desc: "I strictly follow this restriction." },
];

export default function Restrictions() {
  const navigate = useNavigate();

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [activeItem, setActiveItem] = useState<ActiveItem | null>(null);
  const [draftSelection, setDraftSelection] = useState<string[]>([]);
  const [draftSeverity, setDraftSeverity] = useState<SeverityLevel>(0);
  const [checkSelectionsByItem, setCheckSelectionsByItem] = useState<Record<string, string[]>>({});
  const [severityByItem, setSeverityByItem] = useState<Record<string, SeverityLevel>>({});
  const categories = useRestrictionSchema(restrictionsJson);

  const handleItemClick = (categoryId: string, item: RestrictionItem) => {
    const key = `${categoryId}::${item.id}`;
    if (item.ui_type === "simple_toggle") {
      setSelected((prev) => {
        const next = new Set(prev);
        next.has(key) ? next.delete(key) : next.add(key);
        return next;
      });
    } else if (item.ui_type === "selection_modal") {
      setDraftSelection(checkSelectionsByItem[key] ?? []);
      setActiveItem({ categoryId, item });
    } else if (item.ui_type === "severity_slider") {
      setDraftSeverity(severityByItem[key] ?? 0);
      setActiveItem({ categoryId, item });
    }
  };

  const closeModal = () => setActiveItem(null);

  const saveActiveItem = () => {
    if (!activeItem) return;
    const { categoryId, item } = activeItem;
    const key = `${categoryId}::${item.id}`;

    if (item.ui_type === "selection_modal") {
      setCheckSelectionsByItem((prev) => ({ ...prev, [key]: draftSelection }));
      setSelected((prev) => {
        const next = new Set(prev);
        draftSelection.length > 0 ? next.add(key) : next.delete(key);
        return next;
      });
    } else if (item.ui_type === "severity_slider") {
      setSeverityByItem((prev) => ({ ...prev, [key]: draftSeverity }));
      setSelected((prev) => {
        const next = new Set(prev);
        next.add(key);
        return next;
      });
    }
    closeModal();
  };

  const allOptionsCount = activeItem?.item?.sub_options?.length ?? 0;
  const allSelected = draftSelection.length === allOptionsCount && allOptionsCount > 0;

  const toggleSelectAll = () => {
    if (!activeItem?.item?.sub_options) return;
    setDraftSelection(allSelected ? [] : activeItem.item.sub_options.map((o) => o.id));
  };

  const currentSeverity = SEVERITY_OPTIONS[draftSeverity];
  const trackFillWidth = draftSeverity === 0 ? "0%" : draftSeverity === 1 ? "50%" : "100%";
  const handleContinue = () => {
    const restrictions = buildStoredRestrictions({
      categories,
      selected,
      checkSelectionsByItem,
      severityByItem,
    });

    saveRestrictions(restrictions);
    navigate("/");
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[linear-gradient(to_bottom,#e9eff6_0_48%,#d9eee1_48%_100%)]">
      {/* Header from Index */}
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
                className="w-full h-12 pl-6 pr-14 text-base text-slate-500 placeholder:text-slate-400 border-2 border-[#4b5679] rounded-full bg-white/70 focus:outline-none focus:ring-0"
                // No search logic for now
              />
              <button
                type="button"
                className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#4ea2f1] text-white rounded-full flex items-center justify-center hover:bg-[#3e90dd] transition"
              >
                <svg width="22" height="22" strokeWidth="2.75" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
              </button>
            </div>
          </div>
          <nav className="hidden lg:flex items-center gap-10 text-[17px] font-bold text-slate-700 shrink-0">
            <div className="relative camera-dropdown-menu">
              <button
                type="button"
                className="hover:text-slate-900 transition flex items-center"
                title="Camera actions"
              >
                <svg width="28" height="28" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2" /><circle cx="12" cy="13" r="4" /><path d="M5 7V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2" /></svg>
              </button>
            </div>
            <a href="/application" className="hover:text-slate-900 transition">Application</a>
            <button type="button" className="hover:text-slate-900 transition">Browse</button>
            <button id="openLoginBtn" type="button" className="hover:text-slate-900 transition">Login</button>
          </nav>
        </div>
      </header>
      <div className="h-28 bg-white"></div>

      <main className="pt-10 pb-20 px-4 flex-1">
        <div className="max-w-[760px] mx-auto">
          <h1 className="text-center text-[36px] font-bold leading-tight mb-3">
            What are your dietary restrictions?
          </h1>
          <p className="text-center text-gray-500 text-[15px] mb-10">
            Don't see your restrictions here? No worries. You can pick from 2,800+ ingredients later!
          </p>
          <div className="space-y-8">
            {categories.map((category) => (
              <section key={category.category_id}>
                <h2 className="text-[18px] font-bold mb-4">{category.category_name}</h2>
                <div className="flex flex-wrap gap-[10px]">
                  {category.items.map((item) => {
                    const key = `${category.category_id}::${item.id}`;
                    const isSelected = selected.has(key);
                    const hasChevron = item.ui_type !== "simple_toggle";
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleItemClick(category.category_id, item)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-full border-[1.5px] text-[14px] font-medium transition-all ${
                          isSelected
                            ? "bg-black text-white border-black"
                            : "bg-white text-black border-gray-300 hover:border-gray-500"
                        }`}
                      >
                        {item.name}
                        {hasChevron && (
                          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" style={{ opacity: isSelected ? 0.7 : 0.4 }}>
                            <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
          <button
            type="button"
            onClick={handleContinue}
            className="w-full mt-10 py-4 bg-black text-white font-semibold text-[16px] rounded-full hover:bg-gray-900 transition-all"
          >
            Continue to more options
          </button>
        </div>
      </main>

      {/* MODAL */}
      {activeItem && (
        <div
          className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <div
            className="bg-white w-full max-w-[480px] rounded-3xl p-7 shadow-2xl flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-[24px] font-bold text-black">{activeItem.item.name}</h3>
              <button
                onClick={closeModal}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200 text-[16px]"
              >
                ✕
              </button>
            </div>
            {/* SELECTION MODAL */}
            {activeItem.item.ui_type === "selection_modal" && (
              <>
                <p className="text-[15px] text-gray-600 mb-1">Which of these do you avoid?</p>
                {activeItem.item.hint && (
                  <p className="text-[13px] text-gray-400 mb-3">{activeItem.item.hint}</p>
                )}
                <div className="overflow-y-auto flex-1 border-t border-b border-gray-100 mb-5">
                  <label className="flex items-center gap-3 px-1 py-3 border-b border-gray-50 cursor-pointer hover:bg-gray-50">
                    <input type="checkbox" className="w-5 h-5 accent-black" checked={allSelected} onChange={toggleSelectAll} />
                    <span className="text-[15px] font-semibold text-black">Select all</span>
                  </label>
                  {activeItem.item.sub_options?.map((opt) => (
                    <label
                      key={opt.id}
                      className="flex items-center gap-3 px-1 py-3 border-b border-gray-50 cursor-pointer hover:bg-gray-50 last:border-none"
                    >
                      <input
                        type="checkbox"
                        className="w-5 h-5 accent-black"
                        checked={draftSelection.includes(opt.id)}
                        onChange={(e) => {
                          if (e.target.checked) setDraftSelection([...draftSelection, opt.id]);
                          else setDraftSelection(draftSelection.filter((id) => id !== opt.id));
                        }}
                      />
                      <span className="text-[15px] text-black flex-1">{opt.name}</span>
                      <span className="w-5 h-5 rounded-full border-[1.5px] border-gray-300 flex items-center justify-center text-[11px] text-gray-400">
                        i
                      </span>
                    </label>
                  ))}
                </div>
                <button
                  onClick={saveActiveItem}
                  className="w-full py-4 bg-[#d6f55e] text-black font-bold text-[17px] rounded-full hover:brightness-95 transition-all"
                >
                  Save
                </button>
              </>
            )}
            {/* SEVERITY SLIDER — 3 discrete steps */}
            {activeItem.item.ui_type === "severity_slider" && (
              <>
                <p className="text-[15px] text-gray-600 mb-4">How severe is this restriction?</p>
                <div className="bg-[#f8f8f8] rounded-2xl p-6 mb-5">
                  <p className="text-[17px] font-bold text-black mb-1">{currentSeverity.label}</p>
                  <p className="text-[14px] text-gray-500 mb-8">{currentSeverity.desc}</p>
                  {/* 3-stop discrete track */}
                  <div className="relative flex items-center" style={{ height: 28 }}>
                    {/* Background track */}
                    <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[6px] rounded-full bg-gray-200" />
                    {/* Filled track */}
                    <div
                      className="absolute left-0 top-1/2 -translate-y-1/2 h-[6px] rounded-full transition-all duration-200"
                      style={{
                        width: trackFillWidth,
                        background: "linear-gradient(to right, #f5a623, #c94040)",
                      }}
                    />
                    {/* 3 clickable dots */}
                    {SEVERITY_OPTIONS.map((opt) => {
                      const isActive = draftSeverity === opt.level;
                      const leftPos = opt.level === 0 ? "0%" : opt.level === 1 ? "50%" : "100%";
                      return (
                        <button
                          key={opt.level}
                          onClick={() => setDraftSeverity(opt.level)}
                          className="absolute z-10 transition-all duration-150"
                          style={{
                            left: leftPos,
                            transform: "translateX(-50%)",
                            width: isActive ? 28 : 22,
                            height: isActive ? 28 : 22,
                            borderRadius: "50%",
                            background: isActive ? "#5c4ef5" : "#fff",
                            border: isActive ? "2px solid #5c4ef5" : "2px solid #ccc",
                            boxShadow: isActive ? "0 2px 8px rgba(92,78,245,0.35)" : "none",
                            cursor: "pointer",
                          }}
                        />
                      );
                    })}
                  </div>
                  {/* Labels under each stop */}
                  <div className="flex justify-between mt-4">
                    {SEVERITY_OPTIONS.map((opt) => (
                      <span
                        key={opt.level}
                        className="text-[12px] font-medium transition-colors duration-150"
                        style={{
                          color: draftSeverity === opt.level ? "#111" : "#aaa",
                          width: "33.33%",
                          textAlign: opt.level === 0 ? "left" : opt.level === 1 ? "center" : "right",
                        }}
                      >
                        {opt.label}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  onClick={saveActiveItem}
                  className="w-full py-4 bg-[#d6f55e] text-black font-bold text-[17px] rounded-full hover:brightness-95 transition-all"
                >
                  Save selection
                </button>
              </>
            )}
          </div>
        </div>
      )}
      {/* Footer from Index */}
      <footer className="bg-white pt-12 overflow-hidden">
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
                <a className="flex items-center mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="/en/team">
                  <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2" /><circle cx="12" cy="13" r="4" /><path d="M5 7V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2" /></svg>
                </a>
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
    </div>
  );
}
