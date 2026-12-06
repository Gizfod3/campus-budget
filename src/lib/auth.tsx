"use client";
/**
 * Authentication.
 * - Supabase mode (env configured): email/password, Google OAuth, password reset, data synced to PostgreSQL with RLS.
 * - Local mode (no credentials): accounts live on this device only; passwords are hashed with PBKDF2 (WebCrypto),
 *   and each account's data is stored under its own localStorage namespace.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { getSupabase, isSupabaseConfigured } from "./supabase/client";
import { pull, startPush } from "./supabase/sync";
import { bindStoreToUser, STORAGE_PREFIX, unbindStore, useFinance } from "./store";
import { toast } from "sonner";

export interface AuthUser {
  id: string;
  email: string;
  isDemo: boolean;
}

type Status = "loading" | "authed" | "anon";

interface AuthCtx {
  status: Status;
  user: AuthUser | null;
  mode: "supabase" | "local";
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<{ needsConfirm: boolean }>;
  signInWithGoogle: () => Promise<void>;
  requestReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  enterDemo: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

const ACCOUNTS_KEY = "campus-budget:accounts";
const SESSION_KEY = "campus-budget:session";
const DEMO_ID = "demo";

interface LocalAccount { id: string; email: string; salt: string; hash: string; createdAt: string }

function readAccounts(): LocalAccount[] {
  try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) ?? "[]") as LocalAccount[]; } catch { return []; }
}
function writeAccounts(a: LocalAccount[]) { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(a)); }

async function hashPassword(password: string, saltHex: string) {
  const enc = new TextEncoder();
  const salt = new Uint8Array(saltHex.match(/.{2}/g)!.map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 150_000, hash: "SHA-256" }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function randomHex(bytes = 16) {
  return [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const authError = (msg: string) => new Error(msg);

function translateSupabaseError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "Имэйл эсвэл нууц үг буруу байна.";
  if (m.includes("already registered") || m.includes("already exists")) return "Энэ имэйл хаягаар бүртгэл үүссэн байна.";
  if (m.includes("email not confirmed")) return "Имэйл хаягаа баталгаажуулна уу.";
  if (m.includes("password")) return "Нууц үг шаардлага хангахгүй байна.";
  if (m.includes("rate limit")) return "Хэт олон оролдлого хийлээ. Түр хүлээгээд дахин оролдоно уу.";
  return "Алдаа гарлаа. Дахин оролдоно уу.";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const syncRef = useRef<{ stop: () => void } | null>(null);
  const mode: "supabase" | "local" = isSupabaseConfigured ? "supabase" : "local";

  const activate = useCallback(async (u: AuthUser) => {
    await bindStoreToUser(u.id);
    if (u.isDemo) {
      if (!useFinance.getState().onboarded) useFinance.getState().loadDemo();
    } else if (mode === "supabase") {
      const sb = getSupabase()!;
      try {
        const data = await pull(sb, u.id, u.email);
        useFinance.getState().replaceAll(data);
        syncRef.current?.stop();
        const sync = startPush(sb, u.id, (msg) => toast.error(`Өгөгдөл хадгалахад алдаа гарлаа: ${msg}`));
        syncRef.current = sync;
        sync.pushAll();
      } catch {
        toast.error("Сервертэй холбогдож чадсангүй. Сүүлд хадгалсан өгөгдлийг харуулж байна.");
      }
    } else if (!useFinance.getState().profile.email) {
      useFinance.getState().updateProfile({ email: u.email });
    }
    useFinance.getState().materializeRecurring();
    setUser(u);
    setStatus("authed");
  }, [mode]);

  // Restore session
  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    (async () => {
      const local = localStorage.getItem(SESSION_KEY);
      if (local === DEMO_ID) {
        await activate({ id: DEMO_ID, email: "demo@campusbudget.mn", isDemo: true });
        return;
      }
      if (mode === "supabase") {
        const sb = getSupabase()!;
        const { data } = await sb.auth.getSession();
        if (cancelled) return;
        if (data.session?.user) {
          await activate({ id: data.session.user.id, email: data.session.user.email ?? "", isDemo: false });
        } else setStatus("anon");
        const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
          if (event === "SIGNED_IN" && session?.user && localStorage.getItem(SESSION_KEY) !== DEMO_ID) {
            setUser((cur) => {
              if (cur?.id !== session.user.id) void activate({ id: session.user.id, email: session.user.email ?? "", isDemo: false });
              return cur;
            });
          }
        });
        unsubscribe = () => sub.subscription.unsubscribe();
        return;
      }
      const acc = readAccounts().find((a) => a.id === local);
      if (acc) await activate({ id: acc.id, email: acc.email, isDemo: false });
      else setStatus("anon");
    })();
    return () => { cancelled = true; unsubscribe?.(); };
  }, [activate, mode]);

  // Keep other tabs in sync with local data changes
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (user && e.key === `${STORAGE_PREFIX}${user.id}`) void useFinance.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [user]);

  const signIn = useCallback(async (email: string, password: string) => {
    email = email.trim().toLowerCase();
    if (mode === "supabase") {
      const { data, error } = await getSupabase()!.auth.signInWithPassword({ email, password });
      if (error) throw authError(translateSupabaseError(error.message));
      localStorage.removeItem(SESSION_KEY);
      await activate({ id: data.user.id, email: data.user.email ?? email, isDemo: false });
      return;
    }
    const acc = readAccounts().find((a) => a.email === email);
    if (!acc || (await hashPassword(password, acc.salt)) !== acc.hash) throw authError("Имэйл эсвэл нууц үг буруу байна.");
    localStorage.setItem(SESSION_KEY, acc.id);
    await activate({ id: acc.id, email: acc.email, isDemo: false });
  }, [activate, mode]);

  const signUp = useCallback(async (email: string, password: string) => {
    email = email.trim().toLowerCase();
    if (mode === "supabase") {
      const { data, error } = await getSupabase()!.auth.signUp({
        email, password, options: { emailRedirectTo: `${window.location.origin}/onboarding` },
      });
      if (error) throw authError(translateSupabaseError(error.message));
      if (!data.session) return { needsConfirm: true };
      localStorage.removeItem(SESSION_KEY);
      await activate({ id: data.user!.id, email, isDemo: false });
      return { needsConfirm: false };
    }
    const accounts = readAccounts();
    if (accounts.some((a) => a.email === email)) throw authError("Энэ имэйл хаягаар бүртгэл үүссэн байна.");
    const salt = randomHex();
    const acc: LocalAccount = { id: crypto.randomUUID(), email, salt, hash: await hashPassword(password, salt), createdAt: new Date().toISOString() };
    writeAccounts([...accounts, acc]);
    localStorage.setItem(SESSION_KEY, acc.id);
    await activate({ id: acc.id, email, isDemo: false });
    return { needsConfirm: false };
  }, [activate, mode]);

  const signInWithGoogle = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) throw authError("Google-ээр нэвтрэх боломж тохируулагдаагүй байна.");
    localStorage.removeItem(SESSION_KEY);
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/` } });
    if (error) throw authError(translateSupabaseError(error.message));
  }, []);

  const requestReset = useCallback(async (email: string) => {
    const sb = getSupabase();
    if (!sb) throw authError("Локал горимд нууц үг сэргээх имэйл илгээх боломжгүй. Supabase тохируулсны дараа энэ боломж идэвхжинэ.");
    const { error } = await sb.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${window.location.origin}/reset-password?step=update` });
    if (error) throw authError(translateSupabaseError(error.message));
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    if (mode === "supabase") {
      const { error } = await getSupabase()!.auth.updateUser({ password });
      if (error) throw authError(translateSupabaseError(error.message));
      return;
    }
    if (!user || user.isDemo) throw authError("Нэвтэрсэн бүртгэл олдсонгүй.");
    const accounts = readAccounts();
    const salt = randomHex();
    const hash = await hashPassword(password, salt);
    writeAccounts(accounts.map((a) => (a.id === user.id ? { ...a, salt, hash } : a)));
  }, [mode, user]);

  const enterDemo = useCallback(async () => {
    localStorage.setItem(SESSION_KEY, DEMO_ID);
    await activate({ id: DEMO_ID, email: "demo@campusbudget.mn", isDemo: true });
  }, [activate]);

  const signOut = useCallback(async () => {
    syncRef.current?.stop();
    syncRef.current = null;
    if (mode === "supabase" && !user?.isDemo) await getSupabase()!.auth.signOut();
    localStorage.removeItem(SESSION_KEY);
    unbindStore();
    setUser(null);
    setStatus("anon");
  }, [mode, user]);

  const deleteAccount = useCallback(async () => {
    if (!user) return;
    if (mode === "supabase" && !user.isDemo) {
      syncRef.current?.stop();
      syncRef.current = null;
      const { error } = await getSupabase()!.rpc("delete_my_account");
      if (error) throw authError("Бүртгэл устгахад алдаа гарлаа.");
      await getSupabase()!.auth.signOut();
    } else if (!user.isDemo) {
      writeAccounts(readAccounts().filter((a) => a.id !== user.id));
    }
    localStorage.removeItem(`${STORAGE_PREFIX}${user.id}`);
    localStorage.removeItem(SESSION_KEY);
    unbindStore();
    setUser(null);
    setStatus("anon");
  }, [mode, user]);

  const value = useMemo<AuthCtx>(() => ({
    status, user, mode, signIn, signUp, signInWithGoogle, requestReset, updatePassword, enterDemo, signOut, deleteAccount,
  }), [status, user, mode, signIn, signUp, signInWithGoogle, requestReset, updatePassword, enterDemo, signOut, deleteAccount]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth must be used within AuthProvider");
  return c;
}
