import { FormEvent, useEffect, useState } from "react";
import { Camera, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { changePassword, getMeDetails, updateMeasure, updateUser } from "@shared/api";
import { tokenStore } from "@/lib/auth";

type NavSection = "personalize" | "account" | "password";

export default function Profile() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<NavSection>("personalize");
  const [userId, setUserId] = useState<number | null>(null);

  const [gender, setGender] = useState("");
  const [dob, setDob] = useState("");
  const [activity, setActivity] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [timezone, setTimezone] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [personalizeStatus, setPersonalizeStatus] = useState("");
  const [accountStatus, setAccountStatus] = useState("");
  const [passwordStatus, setPasswordStatus] = useState("");

  const [personalizeError, setPersonalizeError] = useState(false);
  const [accountError, setAccountError] = useState(false);
  const [passwordError, setPasswordError] = useState(false);

  const [searchQuery, setSearchQuery] = useState("snickers");
  const [isPersonalizeLoading, setIsPersonalizeLoading] = useState(false);
  const [isAccountLoading, setIsAccountLoading] = useState(false);
  const [isPasswordLoading, setIsPasswordLoading] = useState(false);

  const calculateAge = (birthDateIso: string) => {
    const birth = new Date(birthDateIso);
    if (Number.isNaN(birth.getTime())) {
      return "";
    }

    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
      age -= 1;
    }

    return age > 0 ? String(age) : "";
  };

  useEffect(() => {
    const preloadProfile = async () => {
      try {
        const savedPersonalize = localStorage.getItem("profile_personalize");
        const savedAccount = localStorage.getItem("profile_account");

        if (savedPersonalize) {
          const data = JSON.parse(savedPersonalize) as {
            gender?: string;
            dob?: string;
            activity?: string;
            height?: string;
            weight?: string;
          };
          setGender(data.gender || "");
          setDob(data.dob || "");
          setActivity(data.activity || "");
          setHeight(data.height || "");
          setWeight(data.weight || "");
        }

        if (savedAccount) {
          const data = JSON.parse(savedAccount) as {
            username?: string;
            email?: string;
            timezone?: string;
          };
          setUsername(data.username || "");
          setEmail(data.email || "");
          setTimezone(data.timezone || "");
        }

        const accessToken = tokenStore.getAccessToken();
        if (!accessToken) {
          return;
        }

        const details = await getMeDetails(accessToken);
        setUserId(details.user.id);
        setUsername(details.user.username || "");
        setEmail(details.user.email || "");

        const birthDate = details.measure?.birth_date || details.user.birth_date;
        if (birthDate) {
          setDob(birthDate);
        }

        if (details.measure?.gender) {
          setGender(details.measure.gender);
        }

        if (typeof details.measure?.height === "number") {
          setHeight(String(details.measure.height));
        }

        if (typeof details.measure?.weight === "number") {
          setWeight(String(details.measure.weight));
        }
      } catch (error) {
        console.error("Failed to preload profile data", error);
      }
    };

    void preloadProfile();
  }, []);

  const handlePersonalizeSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!gender || !dob || !activity || !height || !weight) {
      setPersonalizeError(true);
      setPersonalizeStatus("Please fill all personalize fields.");
      return;
    }

    const parsedHeight = Number.parseFloat(height);
    const parsedWeight = Number.parseFloat(weight);
    if (Number.isNaN(parsedHeight) || Number.isNaN(parsedWeight) || parsedHeight <= 0 || parsedWeight <= 0) {
      setPersonalizeError(true);
      setPersonalizeStatus("Height and weight must be valid positive numbers.");
      return;
    }

    const accessToken = tokenStore.getAccessToken();
    if (!accessToken || !userId) {
      setPersonalizeError(true);
      setPersonalizeStatus("Please login again to save profile data.");
      return;
    }

    const calculatedAge = calculateAge(dob);

    setIsPersonalizeLoading(true);
    try {
      await Promise.all([
        updateUser(userId, { birth_date: dob, mygoal: activity }, accessToken),
        updateMeasure(
          {
            birth_date: dob,
            gender,
            height: parsedHeight,
            weight: parsedWeight,
            ...(calculatedAge ? { age: calculatedAge } : {}),
          },
          accessToken,
        ),
      ]);

      localStorage.setItem(
        "profile_personalize",
        JSON.stringify({ gender, dob, activity, height, weight }),
      );
      setPersonalizeError(false);
      setPersonalizeStatus("Personalize settings saved to backend.");
    } catch (error) {
      console.error(error);
      setPersonalizeError(true);
      setPersonalizeStatus(error instanceof Error ? error.message : "Failed to save personalize data.");
    } finally {
      setIsPersonalizeLoading(false);
    }
  };

  const handleAccountSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!username.trim() || !email.trim() || !timezone) {
      setAccountError(true);
      setAccountStatus("Please fill all account fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setAccountError(true);
      setAccountStatus("Please enter a valid email address.");
      return;
    }

    const accessToken = tokenStore.getAccessToken();
    if (!accessToken || !userId) {
      setAccountError(true);
      setAccountStatus("Please login again to save account data.");
      return;
    }

    setIsAccountLoading(true);
    try {
      await updateUser(
        userId,
        {
          username: username.trim(),
          email: email.trim(),
        },
        accessToken,
      );

      localStorage.setItem(
        "profile_account",
        JSON.stringify({ username: username.trim(), email: email.trim(), timezone }),
      );
      setAccountError(false);
      setAccountStatus("Account settings saved to backend.");
    } catch (error) {
      console.error(error);
      setAccountError(true);
      setAccountStatus(error instanceof Error ? error.message : "Failed to save account data.");
    } finally {
      setIsAccountLoading(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError(true);
      setPasswordStatus("Please fill all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError(true);
      setPasswordStatus("New password must be at least 8 characters.");
      return;
    }

    if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setPasswordError(true);
      setPasswordStatus("Use letters and numbers in the new password.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(true);
      setPasswordStatus("New password and confirm password do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(true);
      setPasswordStatus("New password must be different from current password.");
      return;
    }

    const accessToken = tokenStore.getAccessToken();
    if (!accessToken) {
      setPasswordError(true);
      setPasswordStatus("Please login again to change password.");
      return;
    }

    setIsPasswordLoading(true);
    try {
      await changePassword(
        {
          password: currentPassword,
          new_password: newPassword,
          new_password_confirmation: confirmPassword,
        },
        accessToken,
      );

      setPasswordError(false);
      setPasswordStatus("Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      console.error(error);
      setPasswordError(true);
      setPasswordStatus(error instanceof Error ? error.message : "Failed to change password.");
    } finally {
      setIsPasswordLoading(false);
    }
  };

  const navButtonBase =
    "block w-full text-left border-0 bg-transparent text-[#45433f] text-[clamp(16px,1.6vw,28px)] leading-[1.2] font-medium px-[18px] py-[10px]";

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#e9eff4_0_50%,#dfece1_50%_100%)] text-[#45433f] font-['Trebuchet_MS','Segoe_UI',Tahoma,sans-serif]">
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
            <a href="/" className="hover:text-slate-900 transition">Browse</a>
            <a href="/" className="hover:text-slate-900 transition">Login</a>
          </nav>
        </div>
      </header>

      <div className="h-28 bg-white" />

      <main>
        <div className="w-[min(840px,96vw)] mx-auto mt-6 mb-10">
          <h1 className="m-0 mb-4 font-light text-[clamp(24px,2.2vw,40px)] leading-none tracking-[0.2px]">Profile</h1>

          <section className="grid grid-cols-1 md:grid-cols-[280px_1fr] xl:grid-cols-[340px_1fr] min-h-[640px] bg-white rounded-[14px] overflow-hidden" aria-label="Profile settings">
            <aside className="border-b-2 md:border-b-0 md:border-r-2 border-[#bdbdbd] pt-3 md:pt-7 bg-transparent">
              <button
                className={`${navButtonBase} ${activeSection === "personalize" ? "bg-[#bdbdbd] font-bold" : ""}`}
                type="button"
                onClick={() => setActiveSection("personalize")}
              >
                Personalize
              </button>
              <button
                className={`${navButtonBase} ${activeSection === "account" ? "bg-[#bdbdbd] font-bold" : ""}`}
                type="button"
                onClick={() => setActiveSection("account")}
              >
                Account
              </button>
              <button
                className={`${navButtonBase} ${activeSection === "password" ? "bg-[#bdbdbd] font-bold" : ""}`}
                type="button"
                onClick={() => setActiveSection("password")}
              >
                Change Password
              </button>
            </aside>

            <div className="px-4 md:px-6 py-4 md:py-6">
              {activeSection === "personalize" && (
                <section>
                  <form className="w-full" onSubmit={handlePersonalizeSubmit} noValidate>
                    <div className="grid grid-cols-1 xl:grid-cols-[58%_42%] xl:gap-x-8 items-center py-[14px] pb-[18px] border-b-2 border-[#c6c6c6]">
                      <div className="flex items-center gap-4 flex-wrap">
                        <label htmlFor="gender" className="text-[clamp(18px,1.3vw,30px)] font-semibold leading-[1.15] text-[#45433f]">I am a</label>
                        <select
                          id="gender"
                          className="text-[clamp(18px,1.2vw,28px)] leading-[1.1] h-[clamp(44px,2.4vw,60px)] border-2 border-[#d0d0d0] rounded-[2px] text-[#2d2d2d] bg-[#f7f7f7] px-[14px] min-w-[260px] w-full sm:w-auto"
                          value={gender}
                          onChange={(event) => setGender(event.target.value)}
                          required
                        >
                          <option value="">Select</option>
                          <option>Female</option>
                          <option>Male</option>
                          <option>Non-binary</option>
                          <option>Prefer not to say</option>
                        </select>
                      </div>
                      <p className="m-0 mt-2 xl:mt-0 text-[clamp(12px,0.85vw,16px)] leading-[1.25] font-semibold">
                        Tip: Your gender has an influence on metabolism, body fat composition, and dietary needs.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-[58%_42%] xl:gap-x-8 items-center py-[14px] pb-[18px] border-b-2 border-[#c6c6c6]">
                      <div className="flex items-center gap-4 flex-wrap">
                        <label htmlFor="dob" className="text-[clamp(18px,1.3vw,30px)] font-semibold leading-[1.15] text-[#45433f]">My date of birth is</label>
                        <input
                          id="dob"
                          type="date"
                          className="text-[clamp(18px,1.2vw,28px)] leading-[1.1] h-[clamp(44px,2.4vw,60px)] border-2 border-[#d0d0d0] rounded-[2px] text-[#2d2d2d] bg-[#f7f7f7] px-[14px] min-w-[260px] w-full sm:w-auto"
                          value={dob}
                          onChange={(event) => setDob(event.target.value)}
                          required
                        />
                      </div>
                      <p className="m-0 mt-2 xl:mt-0 text-[clamp(12px,0.85vw,16px)] leading-[1.25] font-semibold">
                        Tip: Age has a slowing effect on the body's metabolism and its calorie needs.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-[58%_42%] xl:gap-x-8 items-center py-[14px] pb-[18px] border-b-2 border-[#c6c6c6]">
                      <div className="flex items-center gap-4 flex-wrap">
                        <label htmlFor="activity" className="text-[clamp(18px,1.3vw,30px)] font-semibold leading-[1.15] text-[#45433f]">My daily activity level is</label>
                        <select
                          id="activity"
                          className="text-[clamp(18px,1.2vw,28px)] leading-[1.1] h-[clamp(44px,2.4vw,60px)] border-2 border-[#d0d0d0] rounded-[2px] text-[#2d2d2d] bg-[#f7f7f7] px-[14px] min-w-[260px] w-full sm:w-auto"
                          value={activity}
                          onChange={(event) => setActivity(event.target.value)}
                          required
                        >
                          <option value="">Select</option>
                          <option>Sedentary</option>
                          <option>Lightly active</option>
                          <option>Moderately active</option>
                          <option>Very active</option>
                        </select>
                      </div>
                      <p className="m-0 mt-2 xl:mt-0 text-[clamp(12px,0.85vw,16px)] leading-[1.25] font-semibold">
                        Tip: The more active you are, the more calories you expend. Most people are either sedentary or somewhat active.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-[58%_42%] xl:gap-x-8 items-center py-[14px] pb-[18px] border-b-2 border-[#c6c6c6]">
                      <div className="flex items-center gap-4 flex-wrap">
                        <label htmlFor="height" className="text-[clamp(18px,1.3vw,30px)] font-semibold leading-[1.15] text-[#45433f]">My height is</label>
                        <input
                          id="height"
                          type="text"
                          placeholder="5'10&quot;"
                          className="text-[clamp(18px,1.2vw,28px)] leading-[1.1] h-[clamp(44px,2.4vw,60px)] border-2 border-[#d0d0d0] rounded-[2px] text-[#2d2d2d] bg-[#f7f7f7] px-[14px] min-w-[260px] w-full sm:w-auto"
                          value={height}
                          onChange={(event) => setHeight(event.target.value)}
                          required
                        />
                      </div>
                      <p className="m-0 mt-2 xl:mt-0 text-[clamp(12px,0.85vw,16px)] leading-[1.25] font-semibold">
                        The average height for adult women is 5'4&quot; and for adult men is 5'10&quot;
                      </p>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-[58%_42%] xl:gap-x-8 items-center py-[14px] pb-[18px]">
                      <div className="flex items-center gap-4 flex-wrap">
                        <label htmlFor="weight" className="text-[clamp(18px,1.3vw,30px)] font-semibold leading-[1.15] text-[#45433f]">My current weight is</label>
                        <input
                          id="weight"
                          type="number"
                          min="1"
                          placeholder="lbs"
                          className="text-[clamp(18px,1.2vw,28px)] leading-[1.1] h-[clamp(44px,2.4vw,60px)] border-2 border-[#d0d0d0] rounded-[2px] text-[#2d2d2d] bg-[#f7f7f7] px-[14px] min-w-[260px] w-full sm:w-auto"
                          value={weight}
                          onChange={(event) => setWeight(event.target.value)}
                          required
                        />
                      </div>
                      <p className="m-0 mt-2 xl:mt-0 text-[clamp(12px,0.85vw,16px)] leading-[1.25] font-semibold">
                        The average weight for adult women is 160 lbs and for adult men is 190 lbs
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 pt-3">
                      <button type="submit" disabled={isPersonalizeLoading} className="border-0 rounded-[7px] px-5 py-3 text-[clamp(14px,0.9vw,18px)] font-bold text-white bg-[#3f7f56] hover:bg-[#356c49] transition-colors disabled:opacity-70 disabled:cursor-not-allowed">
                        {isPersonalizeLoading ? "Saving..." : "Save Personalize"}
                      </button>
                      <p className={`m-0 text-[clamp(12px,0.8vw,16px)] font-semibold ${personalizeError ? "text-[#9a2d2d]" : "text-[#2f693f]"}`} role="status" aria-live="polite">
                        {personalizeStatus}
                      </p>
                    </div>
                  </form>
                </section>
              )}

              {activeSection === "account" && (
                <section>
                  <form className="w-full" onSubmit={handleAccountSubmit} noValidate>
                    <div className="grid grid-cols-1 xl:grid-cols-[58%_42%] xl:gap-x-8 items-center py-[14px] pb-[18px] border-b-2 border-[#c6c6c6]">
                      <div className="flex items-center gap-4 flex-wrap">
                        <label htmlFor="username" className="text-[clamp(18px,1.3vw,30px)] font-semibold leading-[1.15] text-[#45433f]">Username</label>
                        <input
                          id="username"
                          type="text"
                          minLength={3}
                          className="text-[clamp(18px,1.2vw,28px)] leading-[1.1] h-[clamp(44px,2.4vw,60px)] border-2 border-[#d0d0d0] rounded-[2px] text-[#2d2d2d] bg-[#f7f7f7] px-[14px] min-w-[260px] w-full sm:w-auto"
                          value={username}
                          onChange={(event) => setUsername(event.target.value)}
                          required
                        />
                      </div>
                      <p className="m-0 mt-2 xl:mt-0 text-[clamp(12px,0.85vw,16px)] leading-[1.25] font-semibold">
                        Tip: Use a unique username you can remember.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-[58%_42%] xl:gap-x-8 items-center py-[14px] pb-[18px] border-b-2 border-[#c6c6c6]">
                      <div className="flex items-center gap-4 flex-wrap">
                        <label htmlFor="email" className="text-[clamp(18px,1.3vw,30px)] font-semibold leading-[1.15] text-[#45433f]">Email</label>
                        <input
                          id="email"
                          type="email"
                          className="text-[clamp(18px,1.2vw,28px)] leading-[1.1] h-[clamp(44px,2.4vw,60px)] border-2 border-[#d0d0d0] rounded-[2px] text-[#2d2d2d] bg-[#f7f7f7] px-[14px] min-w-[260px] w-full sm:w-auto"
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                          required
                        />
                      </div>
                      <p className="m-0 mt-2 xl:mt-0 text-[clamp(12px,0.85vw,16px)] leading-[1.25] font-semibold">
                        Tip: We will use this email for account notifications.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-[58%_42%] xl:gap-x-8 items-center py-[14px] pb-[18px]">
                      <div className="flex items-center gap-4 flex-wrap">
                        <label htmlFor="timezone" className="text-[clamp(18px,1.3vw,30px)] font-semibold leading-[1.15] text-[#45433f]">Timezone</label>
                        <select
                          id="timezone"
                          className="text-[clamp(18px,1.2vw,28px)] leading-[1.1] h-[clamp(44px,2.4vw,60px)] border-2 border-[#d0d0d0] rounded-[2px] text-[#2d2d2d] bg-[#f7f7f7] px-[14px] min-w-[260px] w-full sm:w-auto"
                          value={timezone}
                          onChange={(event) => setTimezone(event.target.value)}
                          required
                        >
                          <option value="">Select</option>
                          <option>UTC-08:00</option>
                          <option>UTC-05:00</option>
                          <option>UTC+00:00</option>
                          <option>UTC+01:00</option>
                          <option>UTC+03:00</option>
                          <option>UTC+05:00</option>
                          <option>UTC+08:00</option>
                        </select>
                      </div>
                      <p className="m-0 mt-2 xl:mt-0 text-[clamp(12px,0.85vw,16px)] leading-[1.25] font-semibold">
                        Tip: Timezone helps us show reminders at the right time.
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 pt-3">
                      <button type="submit" disabled={isAccountLoading} className="border-0 rounded-[7px] px-5 py-3 text-[clamp(14px,0.9vw,18px)] font-bold text-white bg-[#3f7f56] hover:bg-[#356c49] transition-colors disabled:opacity-70 disabled:cursor-not-allowed">
                        {isAccountLoading ? "Saving..." : "Save Account"}
                      </button>
                      <p className={`m-0 text-[clamp(12px,0.8vw,16px)] font-semibold ${accountError ? "text-[#9a2d2d]" : "text-[#2f693f]"}`} role="status" aria-live="polite">
                        {accountStatus}
                      </p>
                    </div>
                  </form>
                </section>
              )}

              {activeSection === "password" && (
                <section>
                  <form className="w-full" onSubmit={handlePasswordSubmit} noValidate>
                    <div className="grid grid-cols-1 xl:grid-cols-[58%_42%] xl:gap-x-8 items-center py-[14px] pb-[18px] border-b-2 border-[#c6c6c6]">
                      <div className="flex items-center gap-4 flex-wrap">
                        <label htmlFor="currentPassword" className="text-[clamp(18px,1.3vw,30px)] font-semibold leading-[1.15] text-[#45433f]">Current password</label>
                        <input
                          id="currentPassword"
                          type="password"
                          minLength={6}
                          className="text-[clamp(18px,1.2vw,28px)] leading-[1.1] h-[clamp(44px,2.4vw,60px)] border-2 border-[#d0d0d0] rounded-[2px] text-[#2d2d2d] bg-[#f7f7f7] px-[14px] min-w-[260px] w-full sm:w-auto"
                          value={currentPassword}
                          onChange={(event) => setCurrentPassword(event.target.value)}
                          required
                        />
                      </div>
                      <p className="m-0 mt-2 xl:mt-0 text-[clamp(12px,0.85vw,16px)] leading-[1.25] font-semibold">
                        Tip: Enter your current password to confirm identity.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-[58%_42%] xl:gap-x-8 items-center py-[14px] pb-[18px] border-b-2 border-[#c6c6c6]">
                      <div className="flex items-center gap-4 flex-wrap">
                        <label htmlFor="newPassword" className="text-[clamp(18px,1.3vw,30px)] font-semibold leading-[1.15] text-[#45433f]">New password</label>
                        <input
                          id="newPassword"
                          type="password"
                          minLength={8}
                          className="text-[clamp(18px,1.2vw,28px)] leading-[1.1] h-[clamp(44px,2.4vw,60px)] border-2 border-[#d0d0d0] rounded-[2px] text-[#2d2d2d] bg-[#f7f7f7] px-[14px] min-w-[260px] w-full sm:w-auto"
                          value={newPassword}
                          onChange={(event) => setNewPassword(event.target.value)}
                          required
                        />
                      </div>
                      <p className="m-0 mt-2 xl:mt-0 text-[clamp(12px,0.85vw,16px)] leading-[1.25] font-semibold">
                        Tip: Use at least 8 characters with letters and numbers.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-[58%_42%] xl:gap-x-8 items-center py-[14px] pb-[18px]">
                      <div className="flex items-center gap-4 flex-wrap">
                        <label htmlFor="confirmPassword" className="text-[clamp(18px,1.3vw,30px)] font-semibold leading-[1.15] text-[#45433f]">Confirm password</label>
                        <input
                          id="confirmPassword"
                          type="password"
                          minLength={8}
                          className="text-[clamp(18px,1.2vw,28px)] leading-[1.1] h-[clamp(44px,2.4vw,60px)] border-2 border-[#d0d0d0] rounded-[2px] text-[#2d2d2d] bg-[#f7f7f7] px-[14px] min-w-[260px] w-full sm:w-auto"
                          value={confirmPassword}
                          onChange={(event) => setConfirmPassword(event.target.value)}
                          required
                        />
                      </div>
                      <p className="m-0 mt-2 xl:mt-0 text-[clamp(12px,0.85vw,16px)] leading-[1.25] font-semibold">
                        Tip: Re-enter your new password exactly the same.
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 pt-3">
                      <button type="submit" disabled={isPasswordLoading} className="border-0 rounded-[7px] px-5 py-3 text-[clamp(14px,0.9vw,18px)] font-bold text-white bg-[#3f7f56] hover:bg-[#356c49] transition-colors disabled:opacity-70 disabled:cursor-not-allowed">
                        {isPasswordLoading ? "Saving..." : "Change Password"}
                      </button>
                      <p className={`m-0 text-[clamp(12px,0.8vw,16px)] font-semibold ${passwordError ? "text-[#9a2d2d]" : "text-[#2f693f]"}`} role="status" aria-live="polite">
                        {passwordStatus}
                      </p>
                    </div>
                  </form>
                </section>
              )}
            </div>
          </section>
        </div>
      </main>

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

            <div className="grid grid-cols-2 md:grid-cols-3 gap-8 md:gap-12">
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
