import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Search as SearchIcon } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { BrowseProductsResponse } from "@shared/api";

type OpenFoodFactsProduct = {
  code?: string;
  product_name?: string;
  product_name_en?: string;
  image_front_small_url?: string;
  image_small_url?: string;
  image_url?: string;
  quantity?: string;
  serving_size?: string;
  ingredients_n?: number;
  additives_n?: number;
  nutrition_grades?: string;
  nutrition_grade_fr?: string;
  nutriments?: {
    "energy-kcal_serving"?: number;
    "energy-kcal_100g"?: number;
  };
};

type OpenFoodFactsSearchResponse = {
  products?: OpenFoodFactsProduct[];
  message?: string;
};

type BrowseProduct = BrowseProductsResponse["items"][number];

const FALLBACK_IMAGE =
  "https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Noun_Project_plate_icon_89197_cc.svg/120px-Noun_Project_plate_icon_89197_cc.svg.png";

const getGrade = (product: OpenFoodFactsProduct) => {
  const value = (product.nutrition_grades || product.nutrition_grade_fr || "").toLowerCase();
  return ["a", "b", "c", "d", "e"].includes(value) ? value : "unknown";
};

const getCalories = (product: OpenFoodFactsProduct) => {
  const nutriments = product.nutriments || {};
  const serving = nutriments["energy-kcal_serving"];
  const per100g = nutriments["energy-kcal_100g"];

  if (typeof serving === "number") {
    return Math.round(serving);
  }

  if (typeof per100g === "number") {
    return Math.round(per100g);
  }

  return null;
};

export default function Search() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialQuery = useMemo(() => searchParams.get("query")?.trim() || "snickers", [searchParams]);

  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [products, setProducts] = useState<OpenFoodFactsProduct[]>([]);
  const activeRequestRef = useRef<AbortController | null>(null);

  const openProductDetails = (product: OpenFoodFactsProduct) => {
    const productName = product.product_name || product.product_name_en || "Unknown product";
    const productId = (product.code || productName).trim();
    const browseLikeProduct: BrowseProduct = {
      id: productId,
      name: productName,
      imageUrl: product.image_front_small_url || product.image_small_url || product.image_url || FALLBACK_IMAGE,
      grade: (getGrade(product) === "unknown" ? "C" : getGrade(product).toUpperCase()) as BrowseProduct["grade"],
      caloriesPerServing: getCalories(product) ?? 0,
      likes: 0,
      votes: 0,
      likePercent: 0,
      brand: "",
      createdAt: new Date().toISOString(),
      popularityScore: 0,
    };

    const params = new URLSearchParams({
      name: productName,
    });

    if (product.code) {
      params.set("barcode", product.code);
    }

    navigate(`/product/${encodeURIComponent(productId)}?${params.toString()}`, {
      state: {
        browseProduct: browseLikeProduct,
      },
    });
  };

  const runSearch = async (raw?: string) => {
    const value = (raw ?? query).trim();
    if (!value) {
      setStatus("Введите название продукта");
      setProducts([]);
      return;
    }

    setIsLoading(true);
    setStatus("Loading...");
    setProducts([]);

    activeRequestRef.current?.abort();
    const controller = new AbortController();
    activeRequestRef.current = controller;

    try {
      const response = await fetch(`/api/search/products?query=${encodeURIComponent(value)}`, {
        signal: controller.signal,
      });

      const data = (await response.json()) as OpenFoodFactsSearchResponse;

      if (!response.ok) {
        setStatus(data.message || "Ошибка загрузки API. Попробуйте позже.");
        setProducts([]);
        return;
      }

      const rawProducts = Array.isArray(data?.products) ? data.products : [];
      const filtered = rawProducts.filter((product) => {
        const name = (product.product_name || product.product_name_en || "").toLowerCase();
        return name.includes(value.toLowerCase());
      });

      setProducts(filtered);
      setStatus("");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      console.error(error);
      setStatus("Ошибка загрузки API. Попробуйте позже.");
      setProducts([]);
    } finally {
      if (activeRequestRef.current === controller) {
        setIsLoading(false);
        activeRequestRef.current = null;
      }
    }
  };

  useEffect(() => {
    void runSearch(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    return () => {
      activeRequestRef.current?.abort();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[linear-gradient(to_bottom,#e9eff6_0_48%,#d9eee1_48%_100%)]">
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
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    const value = query.trim() || "snickers";
                    navigate(`/search?query=${encodeURIComponent(value)}`);
                  }
                }}
                className="w-full h-12 pl-6 pr-14 text-base text-slate-500 placeholder:text-slate-400 border-2 border-[#4b5679] rounded-full bg-white/70 focus:outline-none focus:ring-0"
              />
              <button
                type="button"
                onClick={() => {
                  const value = query.trim() || "snickers";
                  navigate(`/search?query=${encodeURIComponent(value)}`);
                }}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#4ea2f1] text-white rounded-full flex items-center justify-center hover:bg-[#3e90dd] transition"
              >
                <SearchIcon size={22} strokeWidth={2.75} />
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
            <a href="/" className="hover:text-slate-900 transition">Browse</a>
            <a href="/" className="hover:text-slate-900 transition">Login</a>
          </nav>
        </div>
      </header>

      <div className="h-28 bg-white" />

      <div className="w-full max-w-[980px] mx-auto py-6 px-4">
        <div className="w-full max-w-[840px] mx-auto mb-4">
          <button
            type="button"
            onClick={() => {
              navigate("/");
            }}
            className="inline-flex items-center text-[#1f2b46] hover:underline text-base"
          >
            ← Back to home
          </button>
        </div>

        <section className="w-full max-w-[840px] mx-auto bg-white border border-[#d8d8d8]">

          {(isLoading || status) ? (
            <div className="px-4 py-2.5 text-sm text-[#7a7a7a] border-b border-[#d8d8d8] min-h-[40px] flex items-center">
              {isLoading ? (
                <span className="inline-flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full border-2 border-[#ddd] border-t-[#5ab989] animate-spin" />
                  Loading...
                </span>
              ) : (
                status
              )}
            </div>
          ) : null}

          {products.length === 0 && !isLoading ? <div className="px-6 py-5 text-[#777] text-[15px]">Ничего не найдено по этому запросу.</div> : null}

          {products.map((product, index) => {
            const name = product.product_name || product.product_name_en || "Без названия";
            const calories = getCalories(product);
            const portion = product.quantity || product.serving_size || "1 serving";
            const grade = getGrade(product);
            const gradeLabel = grade === "unknown" ? "?" : grade.toUpperCase();
            const image = product.image_front_small_url || product.image_small_url || product.image_url || FALLBACK_IMAGE;
            const ingredientsCount = Number.isFinite(product.ingredients_n) ? product.ingredients_n : 0;
            const additivesCount = Number.isFinite(product.additives_n) ? product.additives_n : 0;

            const gradeClass =
              grade === "a" || grade === "b"
                ? "bg-[#2ca24c]"
                : grade === "c"
                  ? "bg-[#f0a11a]"
                  : grade === "d" || grade === "e"
                    ? "bg-[#e53935]"
                    : "bg-[#a0a0a0]";

            return (
              <article
                key={`${product.code || name}-${index}`}
                role="button"
                tabIndex={0}
                onClick={() => {
                  openProductDetails(product);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openProductDetails(product);
                  }
                }}
                className="grid grid-cols-[130px_1fr] gap-[18px] px-6 py-5 min-h-[132px] items-center border-b border-[#d8d8d8] last:border-b-0 cursor-pointer hover:bg-[#ececec] transition-colors max-[760px]:grid-cols-[90px_1fr] max-[760px]:gap-3 max-[760px]:px-3.5 max-[760px]:py-3.5"
              >
                <img
                  src={image}
                  alt={name}
                  className="w-[92px] h-[92px] object-cover border border-[#ddd] bg-[#f7f7f7] max-[760px]:w-[78px] max-[760px]:h-[78px]"
                  loading="lazy"
                  onError={(event) => {
                    event.currentTarget.src = FALLBACK_IMAGE;
                  }}
                />
                <div>
                  <h3 className="m-0 text-[32px] font-normal leading-[1.15] text-black max-[760px]:text-[21px]">{name}</h3>
                  <div className="mt-1 text-[28px] leading-[1.2] text-[#666] max-[760px]:text-[17px]">
                    {calories !== null ? calories : "?"} Calories / {portion}
                  </div>
                  <div className="mt-2.5 flex items-center gap-[22px] text-[28px] text-[#7a7a7a] max-[760px]:text-[16px] max-[760px]:gap-3.5">
                    <span className={`w-[42px] h-[42px] rounded-full grid place-items-center font-bold text-white text-[30px] leading-none ${gradeClass} max-[760px]:w-8 max-[760px]:h-8 max-[760px]:text-[20px]`}>
                      {gradeLabel}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#a0a0a0]">❤ {ingredientsCount}%</span>
                    <span className="inline-flex items-center gap-1.5 text-[#a0a0a0]">💬 {additivesCount}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </div>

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
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="/en/team">Team</a>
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