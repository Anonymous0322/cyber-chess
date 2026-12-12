"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  CalendarDays,
  Camera,
  Globe2,
  LoaderCircle,
  LogIn,
  LogOut,
  ShieldCheck,
  Trophy,
  UserPlus,
  UserRound,
  X,
} from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { useChessStore } from "@/store/useChessStore";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { PlayerProfile } from "@/lib/supabase/database.types";

type AccountView = "login" | "register" | "profile";
type Language = "uz" | "ru" | "en";

const COPY: Record<Language, Record<string, string>> = {
  uz: {
    login: "KIRISH",
    register: "RO‘YXATDAN O‘TISH",
    profile: "PROFIL",
    account: "O‘YINCHI AKKAUNTI",
    loginTitle: "Akkauntga kirish",
    registerTitle: "Yangi akkaunt",
    profileTitle: "O‘yinchi profili",
    email: "Elektron pochta",
    password: "Parol",
    or: "YOKI",
    nickname: "Taxallus",
    birthDate: "Tug‘ilgan sana",
    continueEmail: "EMAIL ORQALI DAVOM ETISH",
    google: "GOOGLE ORQALI DAVOM ETISH",
    switchRegister: "Akkauntingiz yo‘qmi? Ro‘yxatdan o‘ting",
    switchLogin: "Akkauntingiz bormi? Kirish",
    save: "O‘ZGARISHLARNI SAQLASH",
    signOut: "AKKAUNTDAN CHIQISH",
    rating: "REYTING",
    matches: "O‘YINLAR",
    wins: "G‘ALABA",
    draws: "DURANG",
    losses: "MAG‘LUBIYAT",
    changeAvatar: "AVATARNI ALMASHTIRISH",
    configMissing: "Supabase sozlanmagan. .env.local fayliga loyiha URL va anon kalitini kiriting.",
    loading: "YUKLANMOQDA...",
    saving: "SAQLANMOQDA...",
    accountCreated: "Akkaunt yaratildi.",
    signedIn: "Akkauntga kirdingiz.",
    emailSent: "Tasdiqlash havolasi email manzilingizga yuborildi.",
    saved: "Profil saqlandi.",
    profileMissing: "Profil topilmadi. Supabase migratsiyasini ishga tushiring.",
    nicknameRule: "Taxallus 3–24 belgidan iborat bo‘lishi kerak.",
    futureDate: "Tug‘ilgan sana kelajakda bo‘lishi mumkin emas.",
    avatarType: "PNG, JPG, WEBP yoki AVIF rasm tanlang.",
    avatarSize: "Rasm hajmi 5 MB dan oshmasligi kerak.",
    avatarSaved: "Avatar yangilandi.",
    dataPrivacy: "Profil ma’lumotlari faqat sizga ko‘rinadi.",
  },
  ru: {
    login: "ВОЙТИ",
    register: "РЕГИСТРАЦИЯ",
    profile: "ПРОФИЛЬ",
    account: "ИГРОВОЙ АККАУНТ",
    loginTitle: "Вход в аккаунт",
    registerTitle: "Новый аккаунт",
    profileTitle: "Профиль игрока",
    email: "Электронная почта",
    password: "Пароль",
    or: "ИЛИ",
    nickname: "Никнейм",
    birthDate: "Дата рождения",
    continueEmail: "ПРОДОЛЖИТЬ ПО EMAIL",
    google: "ПРОДОЛЖИТЬ С GOOGLE",
    switchRegister: "Нет аккаунта? Зарегистрируйтесь",
    switchLogin: "Уже есть аккаунт? Войти",
    save: "СОХРАНИТЬ ИЗМЕНЕНИЯ",
    signOut: "ВЫЙТИ ИЗ АККАУНТА",
    rating: "РЕЙТИНГ",
    matches: "ИГРЫ",
    wins: "ПОБЕДЫ",
    draws: "НИЧЬИ",
    losses: "ПОРАЖЕНИЯ",
    changeAvatar: "ИЗМЕНИТЬ АВАТАР",
    configMissing: "Supabase не настроен. Добавьте URL проекта и anon-ключ в .env.local.",
    loading: "ЗАГРУЗКА...",
    saving: "СОХРАНЕНИЕ...",
    accountCreated: "Аккаунт создан.",
    signedIn: "Вы вошли в аккаунт.",
    emailSent: "Ссылка для подтверждения отправлена на вашу почту.",
    saved: "Профиль сохранён.",
    profileMissing: "Профиль не найден. Запустите миграцию Supabase.",
    nicknameRule: "Никнейм должен содержать от 3 до 24 символов.",
    futureDate: "Дата рождения не может быть в будущем.",
    avatarType: "Выберите изображение PNG, JPG, WEBP или AVIF.",
    avatarSize: "Размер изображения не должен превышать 5 МБ.",
    avatarSaved: "Аватар обновлён.",
    dataPrivacy: "Данные профиля видны только вам.",
  },
  en: {
    login: "LOG IN",
    register: "REGISTER",
    profile: "PROFILE",
    account: "PLAYER ACCOUNT",
    loginTitle: "Log in to your account",
    registerTitle: "Create an account",
    profileTitle: "Player profile",
    email: "Email address",
    password: "Password",
    or: "OR",
    nickname: "Nickname",
    birthDate: "Date of birth",
    continueEmail: "CONTINUE WITH EMAIL",
    google: "CONTINUE WITH GOOGLE",
    switchRegister: "New here? Create an account",
    switchLogin: "Already registered? Log in",
    save: "SAVE CHANGES",
    signOut: "SIGN OUT",
    rating: "RATING",
    matches: "MATCHES",
    wins: "WINS",
    draws: "DRAWS",
    losses: "LOSSES",
    changeAvatar: "CHANGE AVATAR",
    configMissing: "Supabase is not configured. Add the project URL and anon key to .env.local.",
    loading: "LOADING...",
    saving: "SAVING...",
    accountCreated: "Account created.",
    signedIn: "You are signed in.",
    emailSent: "A confirmation link has been sent to your email.",
    saved: "Profile saved.",
    profileMissing: "Profile not found. Run the Supabase migration.",
    nicknameRule: "Nickname must be between 3 and 24 characters.",
    futureDate: "Date of birth cannot be in the future.",
    avatarType: "Choose a PNG, JPG, WEBP, or AVIF image.",
    avatarSize: "Image size must be 5 MB or less.",
    avatarSaved: "Avatar updated.",
    dataPrivacy: "Only you can view your profile details.",
  },
};

const FIELD_CLASS =
  "mt-1.5 w-full rounded-md border border-edge/70 bg-abyss/80 px-3 py-2.5 font-mono text-[11px] text-[#dff5fc] outline-none focus:border-neon/50";
const IMAGE_TYPES: Record<string, string> = {
  "image/avif": "avif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function AccountMenu() {
  const language = useChessStore((state) => state.language);
  const lobbyMode = useChessStore((state) => state.lobbyMode);
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const copy = COPY[language];
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [view, setView] = useState<AccountView | null>(null);
  const [authReady, setAuthReady] = useState(!supabase);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [feedback, setFeedback] = useState("");
  const [feedbackIsError, setFeedbackIsError] = useState(false);
  const activeUserId = useRef<string | null>(null);

  useEffect(() => {
    if (!supabase) return;

    let active = true;
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setFeedback(error.message);
        setFeedbackIsError(true);
        setProfileLoading(false);
      } else {
        setSession(data.session);
        activeUserId.current = data.session?.user.id ?? null;
        setProfileLoading(Boolean(data.session));
      }
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      const nextUserId = nextSession?.user.id ?? null;
      if (activeUserId.current !== nextUserId) {
        activeUserId.current = nextUserId;
        setProfileLoading(Boolean(nextSession));
        if (!nextSession) setProfile(null);
      }
      setAuthReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  useEffect(() => {
    if (!supabase || !session?.user.id) return;

    let active = true;
    void supabase
      .from("profiles")
      .select("id,nickname,birth_date,avatar_url,rating,games_played,wins,draws,losses,created_at,updated_at")
      .eq("id", session.user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setFeedback(error.message);
          setFeedbackIsError(true);
        } else if (data) {
          setProfile(data);
          setNickname(data.nickname);
          setBirthDate(data.birth_date ?? "");
        } else {
          setFeedback(copy.profileMissing);
          setFeedbackIsError(true);
        }
        setProfileLoading(false);
      });

    return () => {
      active = false;
    };
  }, [copy.profileMissing, session?.user.id, supabase]);

  if (lobbyMode !== "menu") return null;

  const showView = (nextView: AccountView) => {
    setView(nextView);
    setFeedback("");
    setFeedbackIsError(false);
  };

  const setError = (message: string) => {
    setFeedback(message);
    setFeedbackIsError(true);
  };

  const setSuccess = (message: string) => {
    setFeedback(message);
    setFeedbackIsError(false);
  };

  const handleEmailAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setFeedback("");

    const result =
      view === "register"
        ? await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              data: { nickname: nickname.trim() },
              emailRedirectTo: window.location.origin,
            },
          })
        : await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

    setBusy(false);
    if (result.error) {
      setError(result.error.message);
      return;
    }
    if (result.data.session) {
      setSession(result.data.session);
      setView("profile");
      setSuccess(view === "register" ? copy.accountCreated : copy.signedIn);
    } else {
      setSuccess(copy.emailSent);
    }
  };

  const handleGoogleAuth = async () => {
    if (!supabase) return;
    setBusy(true);
    setFeedback("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setBusy(false);
      setError(error.message);
    }
  };

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !session || !profile) return;
    const cleanNickname = nickname.trim();
    if (cleanNickname.length < 3 || cleanNickname.length > 24) {
      setError(copy.nicknameRule);
      return;
    }
    if (birthDate && birthDate > new Date().toISOString().slice(0, 10)) {
      setError(copy.futureDate);
      return;
    }

    setBusy(true);
    setFeedback("");
    const { data, error } = await supabase
      .from("profiles")
      .update({
        nickname: cleanNickname,
        birth_date: birthDate || null,
      })
      .eq("id", session.user.id)
      .select("id,nickname,birth_date,avatar_url,rating,games_played,wins,draws,losses,created_at,updated_at")
      .single();
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setProfile(data);
    setSuccess(copy.saved);
  };

  const uploadAvatar = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !supabase || !session || !profile) return;

    const extension = IMAGE_TYPES[file.type];
    if (!extension) {
      setError(copy.avatarType);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError(copy.avatarSize);
      return;
    }

    setBusy(true);
    setFeedback("");
    const path = `${session.user.id}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, file, {
        cacheControl: "3600",
        contentType: file.type,
        upsert: false,
      });
    if (uploadError) {
      setBusy(false);
      setError(uploadError.message);
      return;
    }

    const { data: publicUrl } = supabase.storage.from("avatars").getPublicUrl(path);
    const { data, error: updateError } = await supabase
      .from("profiles")
      .update({ avatar_url: publicUrl.publicUrl })
      .eq("id", session.user.id)
      .select("id,nickname,birth_date,avatar_url,rating,games_played,wins,draws,losses,created_at,updated_at")
      .single();
    if (updateError) {
      const { error: cleanupError } = await supabase.storage
        .from("avatars")
        .remove([path]);
      setBusy(false);
      setError(
        cleanupError
          ? `${updateError.message} (${cleanupError.message})`
          : updateError.message
      );
      return;
    }

    setProfile(data);
    setBusy(false);
    setSuccess(copy.avatarSaved);
  };

  const signOut = async () => {
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.auth.signOut();
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setProfile(null);
    setView(null);
    setSuccess("");
  };

  const closeDialog = () => {
    setView(null);
    setFeedback("");
    setFeedbackIsError(false);
  };

  return (
    <>
      <div className="fixed bottom-5 left-5 z-[70] flex items-center gap-2">
        {session ? (
          <button
            type="button"
            onClick={() => showView("profile")}
            className="cyber-panel flex min-h-11 items-center gap-2.5 rounded-md px-3 py-2 text-left transition hover:border-neon/50"
          >
            <Avatar url={profile?.avatar_url} nickname={profile?.nickname ?? session.user.email ?? "P"} />
            <span className="font-mono text-[9px] tracking-[0.12em] text-[#eafcff]">
              {copy.profile}
            </span>
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => showView("register")}
              className="cyber-panel flex min-h-11 items-center gap-2 rounded-md px-3 py-2 font-mono text-[9px] tracking-[0.08em] text-[#eafcff] transition hover:border-neon/50"
            >
              <UserPlus size={14} className="text-neon" />
              {copy.register}
            </button>
            <button
              type="button"
              onClick={() => showView("login")}
              className="cyber-panel flex min-h-11 items-center gap-2 rounded-md px-3 py-2 font-mono text-[9px] tracking-[0.08em] text-[#eafcff] transition hover:border-neon/50"
            >
              <LogIn size={14} className="text-neon" />
              {authReady ? copy.login : copy.loading}
            </button>
          </>
        )}
      </div>

      {view && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-md sm:p-6">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-dialog-title"
            className="cyber-panel clip-corner relative max-h-[calc(100dvh-24px)] w-full max-w-md overflow-y-auto"
          >
            <div className="flex items-start justify-between border-b border-edge/70 px-5 py-4">
              <div>
                <div className="font-mono text-[9px] tracking-[0.28em] text-neon">{copy.account}</div>
                <h2 id="account-dialog-title" className="mt-1 font-display text-xl tracking-[0.1em] text-[#edfaff]">
                  {view === "profile"
                    ? copy.profileTitle
                    : view === "register"
                      ? copy.registerTitle
                      : copy.loginTitle}
                </h2>
              </div>
              <button type="button" onClick={closeDialog} className="icon-btn h-9 w-9" aria-label="Close">
                <X size={15} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {!supabase && (
                <Notice error>
                  {copy.configMissing}
                  <span className="mt-1 block text-[9px] opacity-80">
                    NEXT_PUBLIC_SUPABASE_URL · NEXT_PUBLIC_SUPABASE_ANON_KEY
                  </span>
                </Notice>
              )}

              {view !== "profile" ? (
                <>
                  {view === "register" && (
                    <label className="block font-mono text-[9px] tracking-[0.12em] text-muted">
                      {copy.nickname}
                      <input
                        autoComplete="nickname"
                        className={FIELD_CLASS}
                        maxLength={24}
                        onChange={(event) => setNickname(event.target.value)}
                        value={nickname}
                      />
                    </label>
                  )}
                  <form onSubmit={handleEmailAuth} className="space-y-3">
                    <label className="block font-mono text-[9px] tracking-[0.12em] text-muted">
                      {copy.email}
                      <input
                        autoComplete="email"
                        className={FIELD_CLASS}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                        type="email"
                        value={email}
                      />
                    </label>
                    <label className="block font-mono text-[9px] tracking-[0.12em] text-muted">
                      {copy.password}
                      <input
                        autoComplete={view === "register" ? "new-password" : "current-password"}
                        className={FIELD_CLASS}
                        minLength={8}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                        type="password"
                        value={password}
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={!supabase || busy}
                      className="action-btn w-full border-neon/40 bg-neon/10 py-3 text-neon-soft disabled:opacity-50"
                    >
                      {busy ? <LoaderCircle size={14} className="animate-spin" /> : <LogIn size={14} />}
                      {copy.continueEmail}
                    </button>
                  </form>

                  <div className="flex items-center gap-3">
                    <span className="h-px flex-1 bg-edge" />
                    <span className="font-mono text-[8px] tracking-[0.16em] text-muted">{copy.or}</span>
                    <span className="h-px flex-1 bg-edge" />
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleAuth}
                    disabled={!supabase || busy}
                    className="action-btn w-full py-3 disabled:opacity-50"
                  >
                    {busy ? <LoaderCircle size={14} className="animate-spin" /> : <Globe2 size={14} />}
                    {copy.google}
                  </button>

                  <button
                    type="button"
                    onClick={() => showView(view === "register" ? "login" : "register")}
                    className="w-full py-2 text-center font-mono text-[9px] text-neon-soft hover:text-neon"
                  >
                    {view === "register" ? copy.switchLogin : copy.switchRegister}
                  </button>
                </>
              ) : (
                <ProfileEditor
                  birthDate={birthDate}
                  busy={busy || profileLoading}
                  copy={copy}
                  nickname={nickname}
                  onAvatarChange={uploadAvatar}
                  onBirthDateChange={setBirthDate}
                  onNicknameChange={setNickname}
                  onSave={saveProfile}
                  onSignOut={signOut}
                  profile={profile}
                  session={session}
                />
              )}

              {feedback && <Notice error={feedbackIsError}>{feedback}</Notice>}
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function ProfileEditor({
  birthDate,
  busy,
  copy,
  nickname,
  onAvatarChange,
  onBirthDateChange,
  onNicknameChange,
  onSave,
  onSignOut,
  profile,
  session,
}: {
  birthDate: string;
  busy: boolean;
  copy: Record<string, string>;
  nickname: string;
  onAvatarChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onBirthDateChange: (value: string) => void;
  onNicknameChange: (value: string) => void;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  onSignOut: () => void;
  profile: PlayerProfile | null;
  session: Session | null;
}) {
  if (!profile) {
    return (
      <div className="space-y-3">
        {busy ? (
          <div className="flex items-center justify-center gap-2 py-4 font-mono text-[9px] text-muted">
            <LoaderCircle size={14} className="animate-spin" />
            {copy.loading}
          </div>
        ) : (
          <Notice error>{copy.profileMissing}</Notice>
        )}
        <div className="font-mono text-[9px] text-muted">{session?.user.email}</div>
        <button type="button" onClick={onSignOut} className="action-btn action-btn-danger w-full py-2.5">
          <LogOut size={14} /> {copy.signOut}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Avatar url={profile.avatar_url} nickname={profile.nickname} large />
        <label className="action-btn flex cursor-pointer items-center gap-2 px-3 py-2 text-[8px]">
          <Camera size={13} />
          {copy.changeAvatar}
          <input
            accept="image/png,image/jpeg,image/webp,image/avif"
            className="sr-only"
            disabled={busy}
            onChange={onAvatarChange}
            type="file"
          />
        </label>
      </div>

      <div className="rounded-lg border border-neon/25 bg-neon/[0.05] p-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 font-mono text-[9px] tracking-[0.14em] text-muted">
            <Trophy size={13} className="text-neon" /> {copy.rating}
          </span>
          <strong className="font-display text-xl tracking-[0.1em] text-neon-soft">
            {profile.rating}
          </strong>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-1 border-t border-edge/70 pt-3">
          {[
            [copy.matches, profile.games_played],
            [copy.wins, profile.wins],
            [copy.draws, profile.draws],
            [copy.losses, profile.losses],
          ].map(([label, count]) => (
            <div key={String(label)} className="text-center">
              <div className="font-display text-sm text-[#eafcff]">{count}</div>
              <div className="mt-1 font-mono text-[7px] tracking-[0.08em] text-muted">{label}</div>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={onSave} className="space-y-3">
        <label className="block font-mono text-[9px] tracking-[0.12em] text-muted">
          {copy.nickname}
          <input
            autoComplete="nickname"
            className={FIELD_CLASS}
            maxLength={24}
            minLength={3}
            onChange={(event) => onNicknameChange(event.target.value)}
            required
            value={nickname}
          />
        </label>
        <label className="block font-mono text-[9px] tracking-[0.12em] text-muted">
          <span className="flex items-center gap-1.5">
            <CalendarDays size={12} /> {copy.birthDate}
          </span>
          <input
            className={FIELD_CLASS}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(event) => onBirthDateChange(event.target.value)}
            type="date"
            value={birthDate}
          />
        </label>
        <div className="flex items-center gap-1.5 font-mono text-[8px] text-muted">
          <ShieldCheck size={12} className="shrink-0 text-neon-soft" />
          {copy.dataPrivacy}
        </div>
        <button
          type="submit"
          disabled={busy}
          className="action-btn w-full border-neon/40 bg-neon/10 py-3 text-neon-soft disabled:opacity-50"
        >
          {busy ? <LoaderCircle size={14} className="animate-spin" /> : <UserRound size={14} />}
          {busy ? copy.saving : copy.save}
        </button>
      </form>

      <button
        type="button"
        onClick={onSignOut}
        disabled={busy}
        className="action-btn action-btn-danger w-full py-2.5 disabled:opacity-50"
      >
        <LogOut size={14} /> {copy.signOut}
      </button>
    </div>
  );
}

function Avatar({
  nickname,
  url,
  large = false,
}: {
  nickname: string;
  url?: string | null;
  large?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-neon/40 bg-neon/10 bg-cover bg-center font-display text-neon ${
        large ? "h-14 w-14 text-lg" : "h-7 w-7 text-[10px]"
      }`}
      style={url ? { backgroundImage: `url("${url}")` } : undefined}
    >
      {!url && (nickname.trim().charAt(0).toUpperCase() || "P")}
    </span>
  );
}

function Notice({ children, error }: { children: ReactNode; error: boolean }) {
  return (
    <div
      role={error ? "alert" : "status"}
      className={`rounded-md border px-3 py-2 font-mono text-[9px] leading-relaxed ${
        error
          ? "border-crimson/35 bg-crimson/[0.07] text-crimson"
          : "border-neon/25 bg-neon/[0.06] text-neon-soft"
      }`}
    >
      {children}
    </div>
  );
}
