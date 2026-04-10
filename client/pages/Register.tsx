import { Camera, Search } from "lucide-react";
import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { register } from "@shared/api";
import { tokenStore } from "@/lib/auth";

export default function Register() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [retypePassword, setRetypePassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [allowHealthInfo, setAllowHealthInfo] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(true);
  const [statusMessage, setStatusMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const validateEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedEmail = email.trim();
    if (!agreeTerms) {
      setStatusMessage("Please accept Terms of Service and Privacy Policy.");
      return;
    }
    if (!validateEmail(trimmedEmail)) {
      setStatusMessage("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setStatusMessage("Please enter a password.");
      return;
    }
    if (password !== retypePassword) {
      setStatusMessage("Passwords do not match.");
      return;
    }
    if (!nickname.trim()) {
      setStatusMessage("Please enter a nickname.");
      return;
    }

    try {
      setIsSubmitting(true);
      const tokens = await register({
        username: nickname.trim(),
        email: trimmedEmail,
        password,
        password_confirmation: retypePassword,
      });

      tokenStore.saveTokens(tokens, true);
      setStatusMessage("Account created successfully.");
      navigate("/profile");
    } catch (error) {
      console.error(error);
      const message = error instanceof Error ? error.message : "Registration failed.";
      setStatusMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[linear-gradient(to_bottom,#e9eff6_0_46%,#d8ecdd_46%_100%)] text-[#3d3b35] font-['Avenir_Next','Nunito_Sans','Segoe_UI',sans-serif]">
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

      <main className="relative z-10 mx-auto w-full max-w-[1240px] px-4 py-8 md:py-10">
        <h1 className="mb-5 text-[32px] md:text-[40px] font-medium leading-none tracking-[-0.02em] text-[#3f3d38]">Create Account</h1>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3 xl:items-start">
          <section className="rounded-2xl bg-white/95 p-5 shadow-[0_16px_38px_rgba(35,44,65,0.08)]">
            <form className="space-y-4" onSubmit={handleSubmit} noValidate>
              <div className="grid grid-cols-[112px_1fr] items-center gap-3">
                <label htmlFor="signup-email" className="text-[16px] md:text-[18px] font-semibold leading-none">email</label>
                <input
                  id="signup-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="e.g. user@example.com"
                  className="h-11 rounded-md border border-[#d8d8d8] bg-[#fdfdfd] px-4 text-[16px] text-[#4a4945] placeholder:text-[#b5b5b5] focus:outline-none focus:ring-2 focus:ring-[#5ca8f5]"
                />
              </div>

              <div className="grid grid-cols-[112px_1fr] items-start gap-3">
                <label htmlFor="signup-password" className="text-[16px] md:text-[18px] font-semibold leading-none pt-1">password</label>
                <input
                  id="signup-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-11 rounded-md border border-[#d8d8d8] bg-[#fdfdfd] px-4 text-[16px] text-[#4a4945] focus:outline-none focus:ring-2 focus:ring-[#5ca8f5]"
                />
              </div>

              <div className="grid grid-cols-[112px_1fr] items-start gap-3">
                <label htmlFor="signup-retype" className="text-[16px] md:text-[18px] font-semibold leading-[1.05]">retype password</label>
                <input
                  id="signup-retype"
                  type="password"
                  value={retypePassword}
                  onChange={(event) => setRetypePassword(event.target.value)}
                  className="h-11 rounded-md border border-[#d8d8d8] bg-[#fdfdfd] px-4 text-[16px] text-[#4a4945] focus:outline-none focus:ring-2 focus:ring-[#5ca8f5]"
                />
              </div>

              <div className="grid grid-cols-[112px_1fr] items-center gap-3">
                <label htmlFor="signup-nickname" className="text-[16px] md:text-[18px] font-semibold leading-none">nickname</label>
                <input
                  id="signup-nickname"
                  type="text"
                  value={nickname}
                  onChange={(event) => setNickname(event.target.value)}
                  placeholder="your display name"
                  className="h-11 rounded-md border border-[#d8d8d8] bg-[#fdfdfd] px-4 text-[16px] text-[#4a4945] placeholder:text-[#b5b5b5] focus:outline-none focus:ring-2 focus:ring-[#5ca8f5]"
                />
              </div>

              <label className="flex items-start gap-3 text-[15px] font-semibold leading-[1.25]">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(event) => setAgreeTerms(event.target.checked)}
                  className="mt-0.5 h-5 w-5 rounded border-[#cfcfcf]"
                />
                <span>
                  I agree with the <a href="#" className="text-[#2b67bb]">Terms of Service</a> and <a href="#" className="text-[#2b67bb]">Privacy Policy</a>
                </span>
              </label>

              <button
                type="submit"
                disabled={isSubmitting}
                className="h-[52px] w-full rounded-full bg-[#1db847] text-[26px] font-bold text-white transition hover:bg-[#15963a] disabled:opacity-60"
              >
                {isSubmitting ? "Creating..." : "Sign Up"}
              </button>

              <p className="min-h-[22px] text-[14px] font-medium text-[#365a7d]" aria-live="polite">
                {statusMessage}
              </p>
            </form>
          </section>

          <section className="rounded-2xl bg-white/95 p-5 shadow-[0_16px_38px_rgba(35,44,65,0.08)] xl:min-h-[520px]">
            <div className="hidden xl:flex justify-center py-5 text-[40px] font-light text-[#5f5d57]">OR</div>
            <div className="space-y-4">
              <button type="button" className="flex h-[54px] w-full items-center justify-center gap-2.5 rounded-full bg-[#1877f2] text-[19px] font-semibold text-white">
                <img src="/iconfb.svg" alt="Facebook" className="h-[22px] w-[22px]" />
                Continue with Facebook
              </button>
              <button type="button" className="flex h-[54px] w-full items-center justify-center gap-2.5 rounded-full bg-black text-[19px] font-semibold text-white">
                <img src="/iconapple.svg" alt="Apple" className="h-[22px] w-[22px]" />
                Sign in with Apple
              </button>
              <button type="button" className="flex h-[54px] w-full items-center justify-center gap-2.5 rounded-full border border-[#d9d9d9] bg-white text-[19px] font-semibold text-[#1e1f22]">
                <img src="/icongoogle.svg" alt="Google" className="h-[22px] w-[22px]" />
                Continue with Google
              </button>
            </div>
          </section>

          <section className="rounded-2xl bg-white/95 p-5 shadow-[0_16px_38px_rgba(35,44,65,0.08)]">
            <h2 className="text-[30px] font-light leading-none text-[#44423d]">Benefits of registering</h2>
            <ul className="mt-5 list-disc space-y-3 pl-5 text-[18px] leading-[1.25]">
              <li>See personalized nutrition facts for products you view</li>
              <li>See a history of products you previously viewed</li>
              <li>Comment on products</li>
              <li>Sync info with your mobile Scan&Fit app</li>
            </ul>

            <p className="mt-5 text-[16px] leading-[1.35]">
              By continuing, you agree to our <a href="#" className="text-[#2b67bb]">Terms of Service</a>, <a href="#" className="text-[#2b67bb]">Privacy Policy</a>, and <a href="#" className="text-[#2b67bb]">Consumer Health Privacy Policy</a>.
            </p>

            <label className="mt-5 flex items-start gap-3 text-[15px] leading-[1.35]">
              <input
                type="checkbox"
                checked={allowHealthInfo}
                onChange={(event) => setAllowHealthInfo(event.target.checked)}
                className="mt-0.5 h-5 w-5 rounded border-[#cfcfcf]"
              />
              <span>
                By using Scan&Fit, you may choose to provide health related information and consent to Scan&Fit's use and storage of that information.
              </span>
            </label>

            <label className="mt-4 flex items-start gap-3 text-[14px] leading-[1.35] text-[#767676]">
              <input
                type="checkbox"
                checked={marketingConsent}
                onChange={(event) => setMarketingConsent(event.target.checked)}
                className="mt-0.5 h-5 w-5 rounded border-[#cfcfcf]"
              />
              <span>
                Maple Media may use and disclose your email address with advertising partners to personalize content and deliver targeted ads, in accordance with our <a href="#" className="text-[#2b67bb]">Privacy Policy</a> and <a href="#" className="text-[#2b67bb]">Terms of Service</a>.
              </span>
            </label>
          </section>
        </div>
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
    </div>
  );
}