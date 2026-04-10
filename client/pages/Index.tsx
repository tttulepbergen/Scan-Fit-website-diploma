import { useEffect, useRef, useState } from "react";
import { Search, X, Camera, CircleUser } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  BrowseCategory,
  BrowsePagination,
  BrowseProductsResponse,
  BrowseSort,
  BrowseTreeResponse,
  login,
  register,
} from "@shared/api";
import { tokenStore } from "@/lib/auth";

export default function Index() {
  const navigate = useNavigate();
  const heroPhoneSlides = [
    "/product-phone-mockup1.png",
    "/product-phone-mockup2.png",
    "/product-phone-mockup3.png",
    "/product-phone-mockup4.png",
    "/product-phone-mockup5.png",
  ];
  const DEFAULT_BROWSE_PAGINATION: BrowsePagination = {
    page: 1,
    limit: 20,
    total: 0,
  };
  const SORT_LABELS: Record<BrowseSort, string> = {
    top_graded: "Top graded",
    popular: "Popular",
    recent: "Recent",
  };

  const [isBrowseOpen, setIsBrowseOpen] = useState(false);
  const [browseTree, setBrowseTree] = useState<BrowseCategory[]>([]);
  const [activeCategoryId, setActiveCategoryId] = useState("");
  const [activeSubcategoryId, setActiveSubcategoryId] = useState("");
  const [activeSubcategoryTitle, setActiveSubcategoryTitle] = useState("");
  const [activeSort, setActiveSort] = useState<BrowseSort>("top_graded");
  const [browseItems, setBrowseItems] = useState<BrowseProductsResponse["items"]>([]);
  const [browsePagination, setBrowsePagination] = useState<BrowsePagination>(DEFAULT_BROWSE_PAGINATION);
  const [isBrowseTreeLoading, setIsBrowseTreeLoading] = useState(false);
  const [isBrowseLoading, setIsBrowseLoading] = useState(false);
  const [browseError, setBrowseError] = useState("");
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [healthPermission, setHealthPermission] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeHeroPhoneSlide, setActiveHeroPhoneSlide] = useState(0);
  const [isSignUpOpen, setIsSignUpOpen] = useState(false);
  const [signUpEmail, setSignUpEmail] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");
  const [signUpRetypePassword, setSignUpRetypePassword] = useState("");
  const [signUpNickname, setSignUpNickname] = useState("");
  const [signUpAgree, setSignUpAgree] = useState(false);
  const [isLoginLoading, setIsLoginLoading] = useState(false);
  const [isSignUpLoading, setIsSignUpLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);

  // Camera dropdown state and handlers
  const [isCameraMenuOpen, setIsCameraMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Закрытие меню по клику вне
  useEffect(() => {
    if (!isCameraMenuOpen) return;
    const onDocumentClick = (event: MouseEvent) => {
      const menu = document.querySelector('.camera-dropdown-menu');
      if (menu && !menu.contains(event.target as Node)) {
        setIsCameraMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onDocumentClick);
    return () => window.removeEventListener('mousedown', onDocumentClick);
  }, [isCameraMenuOpen]);

  const handleCameraAction = (action: 'take-photo' | 'photo-library' | 'browse-files') => {
    setIsCameraMenuOpen(false);
    // Для всех вариантов открываем системное окно выбора файла
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Можно добавить предпросмотр или загрузку файла
      showToast('File selected: ' + file.name);
    }
  };
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const signUpEmailInputRef = useRef<HTMLInputElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const activeCategory = browseTree.find((category) => category.id === activeCategoryId);
  const activeSubcategory = activeCategory?.subcategories.find((subcategory) => subcategory.id === activeSubcategoryId);
  const availableSorts = activeSubcategory?.availableSorts ?? ["top_graded", "popular", "recent"];

  const openLogin = () => {
    setIsLoginOpen(true);
  };

  const handleOpenProfile = () => {
    setIsAccountMenuOpen(false);
    navigate("/profile");
  };

  const handleLogout = () => {
    tokenStore.clear();
    setIsAuthenticated(false);
    setIsAccountMenuOpen(false);
    showToast("Logged out");
  };

  const closeLogin = () => {
    setIsLoginOpen(false);
  };

  const openSignUp = () => {
    setIsLoginOpen(false);
    setIsSignUpOpen(true);
  };

  const closeSignUp = () => {
    setIsSignUpOpen(false);
  };

  const toggleBrowse = () => {
    setIsBrowseOpen((prev) => !prev);
  };

  const openProductDetails = (item: BrowseProductsResponse["items"][number]) => {
    navigate(`/product/${encodeURIComponent(item.id)}?name=${encodeURIComponent(item.name)}`, {
      state: {
        browseProduct: item,
      },
    });
  };

  const loadBrowseItems = async (subcategoryId: string, sort: BrowseSort, page = 1, limit = 20) => {
    setIsBrowseLoading(true);
    setBrowseError("");

    try {
      const url = `/api/browse/products?subcategoryId=${encodeURIComponent(subcategoryId)}&sort=${sort}&page=${page}&limit=${limit}`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("Failed to load browse items");
      }
      const data: BrowseProductsResponse = await response.json();
      setBrowseItems(data.items);
      setBrowsePagination({
        page: data.page,
        limit: data.limit,
        total: data.total,
      });
      setActiveSubcategoryTitle(data.subcategory.title);
    } catch (error) {
      console.error(error);
      setBrowseItems([]);
      setBrowsePagination(DEFAULT_BROWSE_PAGINATION);
      setBrowseError("Unable to load categories. Please try again.");
    } finally {
      setIsBrowseLoading(false);
    }
  };

  const selectCategory = async (category: BrowseCategory) => {
    setActiveCategoryId(category.id);

    const initialSubcategory = category.subcategories[0];
    if (!initialSubcategory) return;

    const initialSort = initialSubcategory.availableSorts.includes(activeSort)
      ? activeSort
      : (initialSubcategory.availableSorts[0] ?? "top_graded");

    const initialSubcategoryId = initialSubcategory.id;
    setActiveSubcategoryId(initialSubcategoryId);
    setActiveSort(initialSort);
    await loadBrowseItems(initialSubcategoryId, initialSort, 1, 20);
  };

  const loadBrowseTree = async () => {
    setIsBrowseTreeLoading(true);
    setBrowseError("");

    try {
      const response = await fetch("/api/browse/tree");
      if (!response.ok) {
        throw new Error("Failed to load browse tree");
      }

      const data: BrowseTreeResponse = await response.json();
      setBrowseTree(data.categories);
      setIsBrowseTreeLoading(false);

      if (data.categories.length > 0) {
        const firstCategory = data.categories[0];
        const firstSubcategory = firstCategory.subcategories[0];

        if (firstSubcategory) {
          const firstSort = firstSubcategory.availableSorts[0] ?? "top_graded";
          setActiveCategoryId(firstCategory.id);
          setActiveSubcategoryId(firstSubcategory.id);
          setActiveSort(firstSort);
          void loadBrowseItems(firstSubcategory.id, firstSort, 1, 20);
        }
      }
    } catch (error) {
      console.error(error);
      setBrowseTree([]);
      setBrowseItems([]);
      setBrowseError("Unable to load categories. Please try again.");
    } finally {
      setIsBrowseTreeLoading(false);
    }
  };

  const selectSubcategory = async (categoryId: string, subcategoryId: string) => {
    const category = browseTree.find((item) => item.id === categoryId);
    const subcategory = category?.subcategories.find((item) => item.id === subcategoryId);
    const nextSort = subcategory?.availableSorts.includes(activeSort)
      ? activeSort
      : (subcategory?.availableSorts[0] ?? "top_graded");

    setActiveCategoryId(categoryId);
    setActiveSubcategoryId(subcategoryId);
    setActiveSort(nextSort);
    await loadBrowseItems(subcategoryId, nextSort, 1, 20);
  };

  const changeSort = async (sort: BrowseSort) => {
    if (!activeSubcategoryId) return;
    if (!availableSorts.includes(sort)) return;
    setActiveSort(sort);
    await loadBrowseItems(activeSubcategoryId, sort, 1, 20);
  };

  const goToBrowsePage = async (page: number) => {
    if (!activeSubcategoryId) return;
    await loadBrowseItems(activeSubcategoryId, activeSort, page, browsePagination.limit);
  };

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage("");
    }, 2200);
  };

  const checkHealthPermission = () => {
    if (!healthPermission) {
      showToast("Review and acknowledge terms to continue");
      return false;
    }
    return true;
  };

  const validateEmail = (value: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const trimmedEmail = email.trim();

    if (!checkHealthPermission()) return;
    if (!validateEmail(trimmedEmail)) {
      showToast("Enter a valid email");
      return;
    }
    if (!password) {
      showToast("Enter password");
      return;
    }

    try {
      setIsLoginLoading(true);
      const tokens = await login({
        email: trimmedEmail,
        password,
      });

      tokenStore.saveTokens(tokens, remember);
      setIsAuthenticated(true);
      setPassword("");
      closeLogin();
      showToast("Login successful");
    } catch (error) {
      console.error(error);
      const message = error instanceof Error ? error.message : "Login failed";
      showToast(message);
    } finally {
      setIsLoginLoading(false);
    }
  };

  const handleFacebookLogin = () => {
    if (!checkHealthPermission()) return;
    console.log("Facebook OAuth start");
    showToast("Facebook login started");
  };

  const handleAppleLogin = () => {
    if (!checkHealthPermission()) return;
    console.log("Apple OAuth start");
    showToast("Apple login started");
  };

  const handleGoogleLogin = () => {
    if (!checkHealthPermission()) return;
    console.log("Google OAuth start");
    showToast("Google login started");
  };

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedEmail = signUpEmail.trim();
    if (!signUpAgree) {
      showToast("Please agree with Terms of Service and Privacy Policy");
      return;
    }
    if (!validateEmail(trimmedEmail)) {
      showToast("Enter a valid email");
      return;
    }
    if (!signUpPassword) {
      showToast("Enter password");
      return;
    }
    if (signUpPassword !== signUpRetypePassword) {
      showToast("Passwords do not match");
      return;
    }
    if (!signUpNickname.trim()) {
      showToast("Enter a nickname");
      return;
    }
    try {
      setIsSignUpLoading(true);
      const tokens = await register({
        username: signUpNickname.trim(),
        email: trimmedEmail,
        password: signUpPassword,
        password_confirmation: signUpRetypePassword,
      });

      tokenStore.saveTokens(tokens, true);
      setIsAuthenticated(true);
      setSignUpPassword("");
      setSignUpRetypePassword("");
      showToast("Account created successfully");
      closeSignUp();
    } catch (error) {
      console.error(error);
      const message = error instanceof Error ? error.message : "Registration failed";
      showToast(message);
    } finally {
      setIsSignUpLoading(false);
    }
  };

  useEffect(() => {
    if (isLoginOpen) {
      emailInputRef.current?.focus();
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isLoginOpen]);

  useEffect(() => {
    if (isSignUpOpen) {
      signUpEmailInputRef.current?.focus();
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isSignUpOpen]);

  useEffect(() => {
    if (!isAccountMenuOpen) return;

    const onDocumentClick = (event: MouseEvent) => {
      if (!accountMenuRef.current?.contains(event.target as Node)) {
        setIsAccountMenuOpen(false);
      }
    };

    window.addEventListener("mousedown", onDocumentClick);
    return () => {
      window.removeEventListener("mousedown", onDocumentClick);
    };
  }, [isAccountMenuOpen]);

  useEffect(() => {
    const onEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeLogin();
        closeSignUp();
        setIsBrowseOpen(false);
        setIsAccountMenuOpen(false);
      }
    };

    window.addEventListener("keydown", onEsc);
    return () => {
      window.removeEventListener("keydown", onEsc);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isBrowseOpen && browseTree.length === 0 && !isBrowseTreeLoading) {
      loadBrowseTree();
    }
  }, [isBrowseOpen, browseTree.length, isBrowseTreeLoading]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveHeroPhoneSlide((prev) => (prev + 1) % heroPhoneSlides.length);
    }, 3000);

    return () => {
      window.clearInterval(interval);
    };
  }, [heroPhoneSlides.length]);

  useEffect(() => {
    const cards = document.querySelectorAll<HTMLElement>(".how-it-works-card, .fade-in-animation");
    if (cards.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.remove("opacity-0", "translate-y-5", "scale-[0.98]");
          entry.target.classList.add("opacity-100", "translate-y-0", "scale-100");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.2 },
    );

    cards.forEach((card) => observer.observe(card));
    return () => {
      observer.disconnect();
    };
  }, []);

  const hasPreviousPage = browsePagination.page > 1;
  const hasNextPage = browsePagination.page * browsePagination.limit < browsePagination.total;

  return (
    <div className="min-h-screen bg-[#EEF6FE]">
      {/* Header */}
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
            <div className="relative camera-dropdown-menu">
              <button
                type="button"
                className="hover:text-slate-900 transition flex items-center"
                title="Camera actions"
                onClick={() => setIsCameraMenuOpen((prev) => !prev)}
                aria-haspopup="true"
                aria-expanded={isCameraMenuOpen}
              >
                <Camera size={28} />
              </button>
              {isCameraMenuOpen && (
                <div className="absolute left-0 mt-3 w-44 rounded-xl border border-slate-200 bg-white shadow-[0_10px_30px_rgba(0,0,0,0.12)] py-2 z-50">
                  <button
                    type="button"
                    className="w-full text-left px-4 py-2 text-[15px] text-slate-700 hover:bg-slate-50"
                    onClick={() => handleCameraAction('take-photo')}
                  >
                    Take Photo
                  </button>
                  <button
                    type="button"
                    className="w-full text-left px-4 py-2 text-[15px] text-slate-700 hover:bg-slate-50"
                    onClick={() => handleCameraAction('photo-library')}
                  >
                    Photo Library
                  </button>
                  <button
                    type="button"
                    className="w-full text-left px-4 py-2 text-[15px] text-slate-700 hover:bg-slate-50"
                    onClick={() => handleCameraAction('browse-files')}
                  >
                    Browse Files
                  </button>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
            <a href="/application" className="hover:text-slate-900 transition">Application</a>
            <button type="button" onClick={toggleBrowse} className="hover:text-slate-900 transition">
              Browse
            </button>

            {isAuthenticated ? (
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setIsAccountMenuOpen((prev) => !prev);
                  }}
                  className="text-[#2f2f39] hover:text-slate-900 transition"
                  aria-label="Account menu"
                  aria-expanded={isAccountMenuOpen}
                >
                  <CircleUser size={30} />
                </button>

                {isAccountMenuOpen && (
                  <div className="absolute right-0 mt-3 w-44 rounded-xl border border-slate-200 bg-white shadow-[0_10px_30px_rgba(0,0,0,0.12)] py-2">
                    <button
                      type="button"
                      onClick={handleOpenProfile}
                      className="w-full text-left px-4 py-2 text-[15px] text-slate-700 hover:bg-slate-50"
                    >
                      Update profile
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-[15px] text-slate-700 hover:bg-slate-50"
                    >
                      Log out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                id="openLoginBtn"
                type="button"
                onClick={openLogin}
                className="hover:text-slate-900 transition"
              >
                Login
              </button>
            )}
          </nav>
        </div>
      </header>

      <div className="h-28 bg-white"></div>

      {isBrowseOpen && (
        <div
          className="fixed inset-0 top-28 z-40 bg-[linear-gradient(to_bottom,#e9eff6_0_48%,#d9eee1_48%_100%)] px-6 py-6 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsBrowseOpen(false);
            }
          }}
        >
          <div className="max-w-[1320px] mx-auto grid grid-cols-1 xl:grid-cols-[350px_1fr] gap-7 items-start">
            <aside className="bg-white rounded-[10px] shadow-[0_8px_16px_rgba(0,0,0,0.08)] overflow-hidden max-h-[calc(100vh-140px)] flex flex-col">
              <div className="bg-[#47463a] text-white text-[28px] font-semibold leading-none px-[18px] pt-[18px] pb-4">
                Products Categories
              </div>
              <div className="px-3 pb-4 overflow-y-auto">
                {isBrowseTreeLoading ? (
                  <div className="text-[#4a4a46] text-[18px] px-[6px] py-[10px]">Loading...</div>
                ) : (
                  <ul className="list-none m-0 p-0">
                    {browseTree.map((category) => (
                      <li key={category.id} className="border-b border-[#d6d6d6]">
                        <button
                          type="button"
                          onClick={() => {
                            selectCategory(category);
                          }}
                          className={`w-full text-left text-[22px] leading-[1.2] px-[6px] py-[8px] ${activeCategoryId === category.id ? "text-[#2f6d44] font-semibold" : "text-[#4a4a46]"}`}
                        >
                          {category.title}
                        </button>
                        {category.subcategories.length > 0 && (
                          <div className="pb-1">
                            {category.subcategories.map((sub) => (
                              <button
                                key={sub.id}
                                type="button"
                                onClick={() => {
                                  selectSubcategory(category.id, sub.id);
                                }}
                                className={`block w-full text-left text-[17px] pl-8 pr-2 py-2 ${activeSubcategoryId === sub.id ? "bg-[#dddddd] text-[#2f2f39] font-semibold" : "text-[#4a4a46] hover:bg-[#ececec]"}`}
                              >
                                {sub.title}
                              </button>
                            ))}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </aside>

            <section className="bg-white rounded-[10px] shadow-[0_8px_16px_rgba(0,0,0,0.08)] overflow-hidden max-h-[calc(100vh-140px)] flex flex-col">
              <div className="bg-[#47463a] text-white text-[28px] font-semibold leading-none px-[18px] pt-[18px] pb-4">
                {activeSubcategoryTitle || "Popular Categories"}
              </div>
              <div className="px-[26px] pt-[22px] pb-4 overflow-y-auto">
                <div className="text-sm text-[#4a4a46] mb-3">
                  Products Categories &gt; {activeCategory?.title || ""} &gt; {activeSubcategoryTitle}
                </div>

                <div className="flex items-center justify-between border-b border-[#d0d0d0] pb-2 mb-3">
                  <div className="flex items-center gap-6 text-[24px]">
                    {availableSorts.map((sort) => (
                      <button
                        key={sort}
                        type="button"
                        onClick={() => {
                          changeSort(sort);
                        }}
                        className={`${activeSort === sort ? "text-[#3a3a37] font-semibold" : "text-[#777770]"}`}
                      >
                        {SORT_LABELS[sort]}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-5 text-[24px] text-[#8e8e8a]">
                    <button
                      type="button"
                      disabled={!hasPreviousPage || !activeSubcategoryId}
                      onClick={() => {
                        goToBrowsePage(browsePagination.page - 1);
                      }}
                      className="disabled:text-[#cccccc] disabled:cursor-not-allowed"
                    >
                      &lt; previous
                    </button>
                    <button
                      type="button"
                      disabled={!hasNextPage || !activeSubcategoryId}
                      onClick={() => {
                        goToBrowsePage(browsePagination.page + 1);
                      }}
                      className="text-[#3a3a37] disabled:text-[#cccccc] disabled:cursor-not-allowed"
                    >
                      next &gt;
                    </button>
                  </div>
                </div>

                {browseError && (
                  <div className="text-red-600 text-sm mb-3">{browseError}</div>
                )}

                <div className="min-h-[520px]">
                  {isBrowseLoading ? (
                    <div className="text-center text-[#8e8e8a] text-lg pt-10">Loading items...</div>
                  ) : (
                    browseItems.map((item) => (
                      <article
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          openProductDetails(item);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            openProductDetails(item);
                          }
                        }}
                        className="grid grid-cols-[130px_1fr_auto_auto] gap-6 items-center py-4 border-b border-[#d6d6d6] cursor-pointer hover:bg-[#ececec] transition-colors"
                      >
                        <div className="relative">
                          <div className="w-[108px] h-[78px] rounded-[6px] bg-[#ececec] overflow-hidden">
                            <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                          </div>
                          <span className="absolute -right-3 -bottom-3 w-10 h-10 rounded-full bg-[#10b237] text-white text-[24px] font-semibold flex items-center justify-center border-2 border-white">
                            {item.grade}
                          </span>
                        </div>

                        <div>
                          <div className="text-[24px] leading-[1.15] text-[#47463a]">{item.name}</div>
                        </div>

                        <div className="text-center min-w-[110px]">
                          <div className="text-[34px] leading-none font-semibold text-[#47463a]">{item.caloriesPerServing}</div>
                          <div className="text-[14px] leading-[1.2] text-[#4a4a46] mt-1">Calories</div>
                          <div className="text-[14px] leading-[1.2] text-[#4a4a46]">per serving</div>
                        </div>

                        <div className="text-center min-w-[120px]">
                          <div className={`text-[34px] leading-none ${item.likePercent >= 50 ? "text-[#64cf17]" : "text-[#cccccc]"}`}>♥</div>
                          <div className="text-[14px] text-[#4a4a46] mt-1">{item.votes > 0 ? `${item.likePercent}% like` : "0 of 0 like"}</div>
                          {item.votes > 0 && <div className="text-[12px] text-[#4a4a46]">{item.likes} of {item.votes} like</div>}
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </div>
            </section>
          </div>

          <footer className="bg-white pt-12 overflow-hidden mt-6">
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
      )}

      {/* Hero Section */}
      <section className="relative bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="relative min-h-[560px]">
            <div className="absolute inset-0 pointer-events-none">
              <img src="/home-objets.svg" alt="" className="absolute left-1/2 -translate-x-1/2 top-0 w-[320px] sm:hidden object-contain" />
              <img src="/home-objets-desktop.svg" alt="" className="hidden sm:block absolute right-[-40px] md:right-[-24px] lg:right-[-12px] top-4 md:top-0 w-[620px] md:w-[820px] object-contain md:translate-x-16 lg:translate-x-20" />
              {heroPhoneSlides.map((slide, index) => (
                <img
                  key={slide}
                  src={slide}
                  alt="Phone app preview"
                  className={`absolute right-4 sm:right-8 md:right-24 lg:right-32 top-4 sm:top-0 md:-top-4 w-[170px] sm:w-[205px] md:w-[265px] lg:w-[300px] object-contain transition-opacity duration-700 ease-in-out ${
                    activeHeroPhoneSlide === index ? "opacity-100" : "opacity-0"
                  }`}
                />
              ))}
              <img src="/home-carotte.svg" alt="" className="absolute right-0 sm:right-4 md:right-8 lg:right-14 bottom-8 md:bottom-6 w-[110px] sm:w-[130px] md:w-[150px] lg:w-[170px] object-contain" />
            </div>

            <div className="relative z-10 max-w-[620px] pt-8 md:pt-14">
              <h1 className="text-4xl sm:text-5xl font-bold text-[#2f2f39] leading-tight">
                Make the right choices<br className="hidden sm:block" />for your health
              </h1>
              <p className="text-lg text-black mt-6 mb-8 max-w-[560px]">
                Scan&Fit deciphers product labels and analyzes the health impact of food products and cosmetics.
              </p>

              <div className="flex items-center gap-4 mb-8">
                <button
                  type="button"
                  onClick={() => {
                    navigate("/restrictions");
                  }}
                  className="px-10 py-3 rounded-full bg-[#4ea2f1] text-white font-semibold hover:bg-[#3e90dd] transition"
                >
                  Get Started
                </button>
                <button
                  type="button"
                  onClick={() => {
                    document.getElementById("scan-features")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="px-10 py-3 rounded-full border-2 border-[#4ea2f1] bg-white text-[#111111] font-semibold hover:bg-[#f5faff] transition"
                >
                  Learn More
                </button>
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
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="scan-features" className="bg-white py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-[40px] sm:text-[54px] leading-[1.08] font-bold text-[#2a3347] mb-10 sm:mb-14">
            How It Works
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-y-12 gap-x-8">
            <article
              className="how-it-works-card text-center px-3 opacity-0 translate-y-5 scale-[0.98] transition-all duration-500 ease-out"
              style={{ transitionDelay: "0ms" }}
            >
              <div className="w-[124px] h-[124px] mx-auto mb-5 rounded-full bg-[#dfe5ec] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_28px_rgba(61,71,93,0.08)] overflow-hidden">
                <img src="/track1.svg" alt="Stay On Track" className="w-full h-full object-cover" />
              </div>
              <h3 className="text-[#4a473e] text-[24px] leading-[1.15] font-extrabold mb-3">Stay On Track</h3>
              <p className="max-w-[340px] mx-auto text-[#5b5d63] text-[18px] leading-[1.2] font-semibold">
                Add your meals &amp; snacks, water intake, and exercise to reach your goals
              </p>
            </article>

            <article
              className="how-it-works-card text-center px-3 opacity-0 translate-y-5 scale-[0.98] transition-all duration-500 ease-out"
              style={{ transitionDelay: "100ms" }}
            >
              <div className="w-[124px] h-[124px] mx-auto mb-5 rounded-full bg-[#dfe5ec] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_28px_rgba(61,71,93,0.08)] overflow-hidden">
                <img src="/grades2.svg" alt="Get food Smart" className="w-full h-full object-cover" />
              </div>
              <h3 className="text-[#4a473e] text-[24px] leading-[1.15] font-extrabold mb-3">Get food Smart</h3>
              <p className="max-w-[340px] mx-auto text-[#5b5d63] text-[18px] leading-[1.2] font-semibold">
                Food Grades reveal the quality of the calories you consume
              </p>
            </article>

            <article
              className="how-it-works-card text-center px-3 opacity-0 translate-y-5 scale-[0.98] transition-all duration-500 ease-out"
              style={{ transitionDelay: "200ms" }}
            >
              <div className="w-[124px] h-[124px] mx-auto mb-5 rounded-full bg-[#dfe5ec] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_28px_rgba(61,71,93,0.08)] overflow-hidden">
                <img src="/scan3.svg" alt="Scan for success" className="w-full h-full object-cover" />
              </div>
              <h3 className="text-[#4a473e] text-[24px] leading-[1.15] font-extrabold mb-3">Scan for success</h3>
              <p className="max-w-[340px] mx-auto text-[#5b5d63] text-[18px] leading-[1.2] font-semibold">
                Track foods quickly &amp; easily with the scanner
              </p>
            </article>

            <article
              className="how-it-works-card text-center px-3 opacity-0 translate-y-5 scale-[0.98] transition-all duration-500 ease-out"
              style={{ transitionDelay: "300ms" }}
            >
              <div className="w-[124px] h-[124px] mx-auto mb-5 rounded-full bg-[#dfe5ec] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_28px_rgba(61,71,93,0.08)] overflow-hidden">
                <img src="/details4.svg" alt="Get the details" className="w-full h-full object-cover" />
              </div>
              <h3 className="text-[#4a473e] text-[24px] leading-[1.15] font-extrabold mb-3">Get the details</h3>
              <p className="max-w-[340px] mx-auto text-[#5b5d63] text-[18px] leading-[1.2] font-semibold">
                View macronutrients: carbs, protein &amp; fat to maintain a balanced diet
              </p>
            </article>

            <article
              className="how-it-works-card text-center px-3 opacity-0 translate-y-5 scale-[0.98] transition-all duration-500 ease-out"
              style={{ transitionDelay: "400ms" }}
            >
              <div className="w-[124px] h-[124px] mx-auto mb-5 rounded-full bg-[#dfe5ec] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_28px_rgba(61,71,93,0.08)] overflow-hidden">
                <img src="/diet5.svg" alt="Personalize your diet" className="w-full h-full object-cover" />
              </div>
              <h3 className="text-[#4a473e] text-[24px] leading-[1.15] font-extrabold mb-3">Personalize your diet</h3>
              <p className="max-w-[340px] mx-auto text-[#5b5d63] text-[18px] leading-[1.2] font-semibold">
                Choose from options like low-carb, vegan, paleo, keto diets &amp; more
              </p>
            </article>

            <article
              className="how-it-works-card text-center px-3 opacity-0 translate-y-5 scale-[0.98] transition-all duration-500 ease-out"
              style={{ transitionDelay: "500ms" }}
            >
              <div className="w-[124px] h-[124px] mx-auto mb-5 rounded-full bg-[#dfe5ec] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_28px_rgba(61,71,93,0.08)] overflow-hidden">
                <img src="/health6.svg" alt="Stay health-conscious" className="w-full h-full object-cover" />
              </div>
              <h3 className="text-[#4a473e] text-[24px] leading-[1.15] font-extrabold mb-3">Stay health-conscious</h3>
              <p className="max-w-[340px] mx-auto text-[#5b5d63] text-[18px] leading-[1.2] font-semibold">
                Find dietary recommendations for diabetes, high cholesterol, heart conditions &amp; more
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Food & Cosmetics Quality Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="grid md:grid-cols-2 gap-10 items-start fade-in-animation opacity-0 translate-y-5 scale-[0.98]">
            <div className="relative flex items-end md:items-center justify-center bg-transparent p-3">
              <div className="w-[48%] pr-2">
                <img src="/belvita_blueberry.png" alt="Belvita blueberry" className="w-full object-contain" />
              </div>
              <div className="w-[52%] pl-2 pt-4">
                <div className="inline-flex flex-col items-start">
                  <div className="rounded-full bg-[#e4e2de] text-[#767676] px-4 py-1.5 text-[15px] leading-none flex items-center gap-2">
                    <img src="/home-additif.svg" alt="" className="w-4 h-4 object-contain" />
                    <span>6 additives</span>
                  </div>
                  <div className="rounded-full bg-[#e4e2de] text-[#767676] px-4 py-1.5 text-[15px] leading-none flex items-center gap-2 my-2">
                    <img src="/home-bonbon.svg" alt="" className="w-4 h-4 object-contain" />
                    <span>Too sweet</span>
                  </div>
                  <div className="rounded-full bg-[#e4e2de] text-[#767676] px-4 py-1.5 text-[15px] leading-none flex items-center gap-2">
                    <img src="/home-calories.svg" alt="" className="w-4 h-4 object-contain" />
                    <span>Too caloric</span>
                  </div>
                </div>
              </div>

              <div className="absolute left-[42%] top-4 rounded-full bg-white shadow-md px-3 py-1.5 text-[14px] text-[#6a6a6a] flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#ff3b30]"></span>
                Bad - 21/100
              </div>
            </div>

            <div>
              <h2 className="text-4xl leading-[1.05] font-semibold text-[#2f2f39]">
                Evaluate the<br />quality of your<br /><span className="italic font-normal">foods</span>
              </h2>
              <p className="text-[#5f5f66] text-lg leading-snug mt-2 max-w-[640px]">
                Not sure what you're buying? Scan&Fit scans labels instantly to show which products are good for you and which to avoid.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-10 items-center fade-in-animation opacity-0 translate-y-5 scale-[0.98]">
            <div className="order-2 md:order-1">
              <h2 className="text-4xl leading-[1.05] font-semibold text-[#2f2f39]">
                Also, check the<br />quality of your<br /><span className="italic font-normal">cosmetics!</span>
              </h2>
              <p className="text-[#5f5f66] text-lg leading-snug mt-2 max-w-[640px]">
                Cosmetics can hide endocrine disruptors, carcinogens, allergens, and irritants. Scan&Fit reveals the health impact of your personal care products.
              </p>
            </div>

            <div className="order-1 md:order-2 relative flex items-end md:items-start justify-center bg-transparent p-3">
              <div className="w-[52%] pl-2 pr-3 pt-1 order-2">
                <div className="inline-flex flex-col items-start">
                  <div className="rounded-full bg-[#e4e2de] text-[#767676] px-4 py-1.5 text-[15px] leading-none flex items-center gap-2">
                    <img src="/home-fiole.svg" alt="" className="w-4 h-4 object-contain" />
                    <span>2 potential endocrine disruptors</span>
                  </div>
                  <div className="rounded-full bg-[#e4e2de] text-[#767676] px-4 py-1.5 text-[15px] leading-none flex items-center gap-2 my-2">
                    <img src="/home-irritant.svg" alt="" className="w-4 h-4 object-contain" />
                    <span>3 Irritants</span>
                  </div>
                  <div className="rounded-full bg-[#e4e2de] text-[#767676] px-4 py-1.5 text-[15px] leading-none flex items-center gap-2">
                    <img src="/home-allergene.svg" alt="" className="w-4 h-4 object-contain" />
                    <span>5 Allergens</span>
                  </div>
                </div>
              </div>
              <div className="w-[40%] pr-2 order-1">
                <img src="/hawaiian_shampoo.png" alt="Hawaiian shampoo" className="w-full object-contain" />
              </div>

              <div className="absolute left-[43%] top-5 rounded-full bg-white shadow-md px-3 py-1.5 text-[14px] text-[#6a6a6a] flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#ff8f3a]"></span>
                Poor - 35/100
              </div>
            </div>
          </div>

          <div className="text-center">
            <a href="/en/app" className="inline-block bg-[#09c35b] text-white px-8 py-3 rounded-md font-semibold hover:bg-[#07ad50] transition">
              Explore
            </a>
          </div>
        </div>
      </section>

      {/* Recommendations Section */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            className="fade-in-animation opacity-0 translate-y-5 scale-[0.98] bg-white bg-center bg-no-repeat px-8 py-16 md:px-20 md:py-24 [border-radius:48px_44px_52px_46px/22px_28px_30px_24px]"
            style={{
              backgroundImage: "url('/recommendations-bg.png')",
              backgroundSize: "100% auto",
            }}
          >
            <h2 className="text-center text-3xl md:text-4xl font-semibold text-slate-800 mb-12 md:mb-16">
              Get recommendations
            </h2>
            <p className="-mt-10 md:-mt-14 text-center text-3xl md:text-4xl font-semibold text-slate-800 mb-12 md:mb-16">
              for healthier products
            </p>

            <div className="space-y-14">
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-6 md:gap-10">
                <div className="relative mx-auto w-52 bg-white p-6 rounded-2xl shadow-sm -rotate-2">
                  <span className="absolute -top-4 -right-4 w-8 h-8 rounded-full bg-red-500 text-white text-base flex items-center justify-center font-semibold">x</span>
                  <img src="/tortilla-chips.png" alt="Tortilla chips" className="w-28 h-28 object-cover mx-auto rounded-md" />
                  <p className="text-center text-base text-gray-700 mt-4">Tortilla chips</p>
                  <p className="text-center text-sm text-red-500 mt-2">Poor</p>
                </div>

                <div className="text-5xl text-slate-500 text-center">→</div>

                <div className="relative mx-auto w-52 bg-white p-6 rounded-2xl shadow-sm rotate-2">
                  <span className="absolute -top-4 -right-4 w-8 h-8 rounded-full bg-green-500 text-white text-base flex items-center justify-center font-semibold">✓</span>
                  <img src="/crispy-tortilla.png" alt="Crispy tortilla" className="w-28 h-28 object-cover mx-auto rounded-md" />
                  <p className="text-center text-base text-gray-700 mt-4">Crispy tortilla</p>
                  <p className="text-center text-sm text-green-500 mt-2">Excellent</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-6 md:gap-10">
                <div className="relative mx-auto w-52 bg-white p-6 rounded-2xl shadow-sm -rotate-2">
                  <span className="absolute -top-4 -right-4 w-8 h-8 rounded-full bg-red-500 text-white text-base flex items-center justify-center font-semibold">x</span>
                  <img src="/lip-balm.png" alt="Lip balm" className="w-20 h-20 object-contain object-center mx-auto rounded-md" />
                  <p className="text-center text-base text-gray-700 mt-4">Lip balm</p>
                  <p className="text-center text-sm text-red-500 mt-2">Poor</p>
                </div>

                <div className="text-5xl text-slate-500 text-center">→</div>

                <div className="relative mx-auto w-52 bg-white p-6 rounded-2xl shadow-sm rotate-2">
                  <span className="absolute -top-4 -right-4 w-8 h-8 rounded-full bg-green-500 text-white text-base flex items-center justify-center font-semibold">✓</span>
                  <img src="/natural-lip-balm.png" alt="Natural lip balm" className="w-28 h-28 object-contain mx-auto rounded-md" />
                  <p className="text-center text-base text-gray-700 mt-4">Natural lip balm</p>
                  <p className="text-center text-sm text-green-500 mt-2">Excellent</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Results Section */}
      <section className="w-full py-20">
        <div className="relative w-full bg-[#EEF6FE] py-16 px-6 md:px-12 text-center overflow-hidden">
          <img
            src="/decor-cutting-board-knife.png"
            alt="Decorative cutting board and knife"
            className="hidden md:block absolute left-[22%] top-8 w-28 h-28 object-contain pointer-events-none"
          />
          <img
            src="/decor-plants-shelf.png"
            alt="Decorative plants on shelf"
            className="hidden md:block absolute right-[22%] top-8 w-28 h-28 object-contain pointer-events-none"
          />
          <img
            src="/decor-pot.png"
            alt="Decorative cooking pot"
            className="hidden md:block absolute left-[24%] bottom-8 w-28 h-28 object-contain pointer-events-none"
          />
          <img
            src="/decor-skincare.png"
            alt="Decorative skincare products"
            className="hidden md:block absolute right-[22%] bottom-8 w-28 h-28 object-contain pointer-events-none"
          />

          <h2 className="text-3xl md:text-5xl font-medium text-[#2d2d35] mb-6 leading-tight">
            Thanks to Scan&Fit,<br />95% of all users say they are now<br />eating <span className="text-[#3b9df4] underline decoration-2 underline-offset-8">healthier</span>
          </h2>
          <button className="bg-[#09c35b] text-white text-xl md:text-2xl px-10 py-4 rounded-md font-semibold hover:bg-[#07ad50] transition">
            Learn more about Scan&Fit
          </button>
        </div>
      </section>

      {/* Footer */}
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

      {isLoginOpen && (
        <div
          id="loginOverlay"
          className="fixed inset-0 z-[100] bg-black/30 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeLogin();
          }}
        >
          <div className="relative w-full max-w-[400px] bg-white rounded-[35px] px-[30px] py-10 max-h-[95vh] overflow-y-auto shadow-[0_18px_52px_rgba(0,0,0,0.18)] [font-family:'Segoe_UI',Roboto,sans-serif]">
            <button
              id="closeLoginBtn"
              type="button"
              onClick={closeLogin}
              className="absolute right-5 top-5 text-slate-300 hover:text-slate-500 transition"
              aria-label="Close login modal"
            >
              <X size={28} strokeWidth={2.2} />
            </button>

            <div>
              <div className="flex items-start justify-between gap-3 mb-6">
                <h2 className="text-[32px] font-bold text-[#222222] leading-none">Log In</h2>
                <button
                  id="signUpLink"
                  type="button"
                  onClick={openSignUp}
                  className="text-[#0b7e64] text-sm leading-none mt-2"
                >
                  or sign up
                </button>
              </div>

              <form id="loginForm" onSubmit={handleSubmit} className="space-y-[15px]">
                <input
                  id="email"
                  ref={emailInputRef}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email"
                  className="w-full h-12 px-5 rounded-[24px] border border-[#cccccc] text-base text-[#2f2f39] placeholder:text-[#bcbcbc] focus:outline-none"
                />

                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="password"
                  className="w-full h-12 px-5 rounded-[24px] border border-[#cccccc] text-base text-[#2f2f39] placeholder:text-[#bcbcbc] focus:outline-none"
                />

                <label className="flex items-center gap-3 text-[16px] text-[#2f2f39] leading-none pt-1">
                  <input
                    id="rememberMe"
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="w-5 h-5 rounded border-[#d7d7d7]"
                  />
                  <span>Remember Me</span>
                </label>

                <button
                  type="submit"
                  disabled={isLoginLoading}
                  className="w-full h-12 rounded-[24px] bg-[#1db954] text-white text-lg font-bold hover:bg-[#16a447] transition disabled:opacity-60"
                >
                  {isLoginLoading ? "Logging in..." : "Log in"}
                </button>

                <button
                  id="forgotPassword"
                  type="button"
                  onClick={() => alert("Open Forgot Password flow")}
                  className="w-full text-center text-[#0b7e64] text-[15px] leading-none"
                >
                  Forgot Password
                </button>
              </form>

              <div className="text-center text-[38px] font-bold text-[#2f2f39] leading-none my-4">OR</div>

              <div className="space-y-3">
                <button
                  id="fbBtn"
                  type="button"
                  onClick={handleFacebookLogin}
                  className="w-full h-[45px] rounded-[24px] bg-[#1877f2] text-white text-[15px] font-semibold"
                >
                  Continue with Facebook
                </button>
                <button
                  id="appleBtn"
                  type="button"
                  onClick={handleAppleLogin}
                  className="w-full h-[45px] rounded-[24px] bg-black text-white text-[15px] font-semibold"
                >
                  Sign in with Apple
                </button>
                <button
                  id="googleBtn"
                  type="button"
                  onClick={handleGoogleLogin}
                  className="w-full h-[45px] rounded-[24px] border border-[#d2d2d2] bg-white text-[#1f1f23] text-[15px] font-semibold"
                >
                  Continue with Google
                </button>
              </div>

              <p className="text-[11px] leading-snug text-center text-[#767676] mt-5">
                By continuing, you agree to our
                {" "}
                <a href="#" className="text-[#0b7e64] underline">Terms of Service</a>,
                {" "}
                <a href="#" className="text-[#0b7e64] underline">Privacy Policy</a>, and
                {" "}
                <a href="#" className="text-[#0b7e64] underline">Consumer Health Privacy Policy</a>.
              </p>

              <label className="flex items-start gap-2.5 mt-3 text-[11px] leading-[1.25] text-[#767676]">
                <input
                  id="healthPermission"
                  type="checkbox"
                  checked={healthPermission}
                  onChange={(e) => setHealthPermission(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-[#d7d7d7]"
                />
                <span>
                  By using Scan&Fit, you may choose to provide certain health related information and consent to Scan&Fit&apos;s use and storage of that information.
                </span>
              </label>
            </div>
          </div>
        </div>
      )}

      {isSignUpOpen && (
        <div
          id="signUpOverlay"
          className="fixed inset-0 z-[100] bg-black/30 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeSignUp();
          }}
        >
          <div className="relative w-full max-w-[400px] bg-white rounded-[35px] px-[30px] py-10 max-h-[95vh] overflow-y-auto shadow-[0_18px_52px_rgba(0,0,0,0.18)] [font-family:'Segoe_UI',Roboto,sans-serif]">
            <button
              type="button"
              onClick={closeSignUp}
              className="absolute right-5 top-5 text-slate-300 hover:text-slate-500 transition"
              aria-label="Close sign up modal"
            >
              <X size={28} strokeWidth={2.2} />
            </button>

            <div>
              <div className="flex items-start justify-between gap-3 mb-6">
                <h2 className="text-[32px] font-bold text-[#222222] leading-none">Sign up</h2>
                <button
                  type="button"
                  onClick={() => { setIsSignUpOpen(false); setIsLoginOpen(true); }}
                  className="text-[#0b7e64] text-sm leading-none mt-2"
                >
                  or log in
                </button>
              </div>

              <form onSubmit={handleSignUp} className="space-y-[15px]">
                <input
                  ref={signUpEmailInputRef}
                  type="email"
                  value={signUpEmail}
                  onChange={(e) => setSignUpEmail(e.target.value)}
                  placeholder="email"
                  className="w-full h-12 px-5 rounded-[24px] border border-[#cccccc] text-base text-[#2f2f39] placeholder:text-[#bcbcbc] focus:outline-none"
                />

                <input
                  type="password"
                  value={signUpPassword}
                  onChange={(e) => setSignUpPassword(e.target.value)}
                  placeholder="password"
                  className="w-full h-12 px-5 rounded-[24px] border border-[#cccccc] text-base text-[#2f2f39] placeholder:text-[#bcbcbc] focus:outline-none"
                />

                <input
                  type="password"
                  value={signUpRetypePassword}
                  onChange={(e) => setSignUpRetypePassword(e.target.value)}
                  placeholder="retype password"
                  className="w-full h-12 px-5 rounded-[24px] border border-[#cccccc] text-base text-[#2f2f39] placeholder:text-[#bcbcbc] focus:outline-none"
                />

                <input
                  type="text"
                  value={signUpNickname}
                  onChange={(e) => setSignUpNickname(e.target.value)}
                  placeholder="nickname"
                  className="w-full h-12 px-5 rounded-[24px] border border-[#cccccc] text-base text-[#2f2f39] placeholder:text-[#bcbcbc] focus:outline-none"
                />

                <label className="flex items-start gap-3 text-[14px] text-[#2f2f39] leading-snug pt-1">
                  <input
                    type="checkbox"
                    checked={signUpAgree}
                    onChange={(e) => setSignUpAgree(e.target.checked)}
                    className="mt-0.5 w-5 h-5 rounded border-[#d7d7d7] shrink-0"
                  />
                  <span>
                    I agree with the{" "}
                    <a href="#" className="text-[#0b7e64] underline">Terms of Service</a>{" "}
                    and{" "}
                    <a href="#" className="text-[#0b7e64] underline">Privacy Policy</a>
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={isSignUpLoading}
                  className="w-full h-12 rounded-[24px] bg-[#1db954] text-white text-lg font-bold hover:bg-[#16a447] transition disabled:opacity-60"
                >
                  {isSignUpLoading ? "Creating account..." : "Sign Up"}
                </button>
              </form>

              <div className="text-center text-[38px] font-bold text-[#2f2f39] leading-none my-4">OR</div>

              <div className="space-y-3">
                <button
                  type="button"
                  className="w-full h-[45px] rounded-[24px] bg-[#1877f2] text-white text-[15px] font-semibold"
                >
                  Continue with Facebook
                </button>
                <button
                  type="button"
                  className="w-full h-[45px] rounded-[24px] bg-black text-white text-[15px] font-semibold"
                >
                  Sign in with Apple
                </button>
                <button
                  type="button"
                  className="w-full h-[45px] rounded-[24px] border border-[#d2d2d2] bg-white text-[#1f1f23] text-[15px] font-semibold"
                >
                  Continue with Google
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div
        id="toast"
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[120] rounded-full bg-[#2f2f39] text-white px-5 py-3 text-sm shadow-lg transition ${toastMessage ? "opacity-100" : "opacity-0 pointer-events-none"}`}
      >
        {toastMessage}
      </div>
    </div>
  );
}
