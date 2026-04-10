import { useEffect, useState } from "react";
import { Camera, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";

const featureSlides = [
  {
    title: "Food analysis",
    description:
      "Scan&Fit analyzes food items and shows a detailed product data sheet so users understand each score.",
    icon: "https://yuka.io/wp-content/themes/fusion/images/v2/application/analyse-alimentaire.svg",
    iconActive: "https://yuka.io/wp-content/themes/fusion/images/v2/application/analyse-alimentaire-green.svg",
  },
  {
    title: "Cosmetic analysis",
    description:
      "Scan&Fit analyzes cosmetic and hygiene products and explains why each ingredient impacts the rating.",
    icon: "https://yuka.io/wp-content/themes/fusion/images/v2/application/analyse-cosmetique.svg",
    iconActive: "https://yuka.io/wp-content/themes/fusion/images/v2/application/analyse-cosmetique-green.svg",
  },
  {
    title: "Recommendations",
    description:
      "When a product has a low score, Scan&Fit suggests better alternatives with stronger nutrition quality.",
    icon: "https://yuka.io/wp-content/themes/fusion/images/v2/application/recommandations.svg",
    iconActive: "https://yuka.io/wp-content/themes/fusion/images/v2/application/recommandations-green.svg",
  },
  {
    title: "History",
    description:
      "You can review all scanned products and quickly compare which items are better for your health.",
    icon: "https://yuka.io/wp-content/themes/fusion/images/v2/application/historique.svg",
    iconActive: "https://yuka.io/wp-content/themes/fusion/images/v2/application/historique-green.svg",
  },
];

const heroPhoneSlides = [
  "/product-phone-mockup1.png",
  "/product-phone-mockup2.png",
  "/product-phone-mockup3.png",
  "/product-phone-mockup4.png",
  "/product-phone-mockup5.png",
];

export default function Application() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFeatureSlide, setActiveFeatureSlide] = useState(0);
  const [activeHeroPhoneSlide, setActiveHeroPhoneSlide] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveFeatureSlide((prev) => (prev + 1) % featureSlides.length);
    }, 3200);
    return () => {
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveHeroPhoneSlide((prev) => (prev + 1) % heroPhoneSlides.length);
    }, 3000);
    return () => {
      window.clearInterval(interval);
    };
  }, []);

  return (
    <div className="min-h-screen bg-white flex flex-col">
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
            <a href="/application" className="text-slate-900">Application</a>
            <a href="/" className="hover:text-slate-900 transition">Browse</a>
            <a href="/" className="hover:text-slate-900 transition">Login</a>
          </nav>
        </div>
      </header>

      <div className="h-28 bg-white"></div>

      <section className="py-14 px-4 sm:px-6 lg:px-8 flex-1">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-[30px] md:text-[42px] leading-[1.15] font-semibold text-[#302c2e] tracking-[-0.01em]">
            Scan the labels of your
            <br />
            <span className="text-[#00db5f]">food and cosmetic</span> products
          </h1>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-10 items-center">
            <div className="relative min-h-[500px]">
              <img src="/home-objets-desktop.svg" alt="" className="absolute inset-0 w-full h-full object-contain opacity-20 pointer-events-none" />
              {heroPhoneSlides.map((slide, index) => (
                <img
                  key={slide}
                  src={slide}
                  alt="Phone app preview"
                  className={`absolute left-1/2 -translate-x-1/2 top-0 w-[230px] object-contain transition-opacity duration-700 ease-in-out ${
                    activeHeroPhoneSlide === index ? "opacity-100" : "opacity-0"
                  }`}
                />
              ))}
            </div>

            <div className="space-y-3">
              {featureSlides.map((feature, index) => (
                <button
                  key={feature.title}
                  type="button"
                  onClick={() => {
                    setActiveFeatureSlide(index);
                  }}
                  className={`w-full text-left flex items-start gap-4 p-4 rounded-xl transition ${
                    activeFeatureSlide === index ? "bg-white shadow-sm" : "bg-transparent"
                  }`}
                >
                  <img
                    src={activeFeatureSlide === index ? feature.iconActive : feature.icon}
                    alt=""
                    className="w-16 h-16 object-contain shrink-0"
                  />
                  <div>
                    <div className={`text-lg font-semibold ${activeFeatureSlide === index ? "text-[#00db5f]" : "text-[#302c2e]"}`}>
                      {feature.title}
                    </div>
                    <p className="text-[15px] leading-6 text-[#6f6f6f] mt-1">{feature.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Footer (copied from Index.tsx) */}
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
    </div>
  );
}
