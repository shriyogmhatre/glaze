"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useConvexAuth, useQuery } from "convex/react";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  LogOut,
  Check,
  LoaderCircle,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import { ThemeToggle } from "./site-shell";
import { ErrorMessage } from "./ui";
import { useStore } from "./store-provider";

function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="admin-auth min-h-screen bg-paper text-ink">
      <a href="#auth-form" className="skip-link">
        Skip to sign in
      </a>
      <header className="flex h-[88px] items-center justify-between px-5 sm:px-10">
        <Link href="/" className="text-2xl font-semibold tracking-tight">
          Glazee <span className="font-normal text-sage">Studio</span>
        </Link>
        <ThemeToggle />
      </header>
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-8 sm:px-10 lg:grid-cols-2 lg:gap-20 lg:pt-14">
        <div className="hidden lg:block">
          <div className="relative aspect-[.92] overflow-hidden rounded-[40px] bg-[#a5af99]">
            <Image
              src="/images/glazee-artwork.jpg"
              alt="Glazee studio artwork"
              fill
              sizes="50vw"
              priority
              className="object-cover opacity-75 mix-blend-multiply"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#3d4139]/90 to-transparent p-10 pt-28 text-white">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[.25em] text-white/75">
                Behind the lovely details
              </p>
              <h2 className="text-5xl font-light leading-none">
                Your collection.
                <br />
                Considered carefully.
              </h2>
            </div>
          </div>
        </div>
        <div className="mx-auto w-full max-w-md" id="auth-form">
          {children}
        </div>
      </div>
    </main>
  );
}

export function StudioLogin({
  connected = false,
  resetEnabled = false,
  serviceError,
}: {
  connected?: boolean;
  resetEnabled?: boolean;
  serviceError?: string;
}) {
  const [view, setView] = useState<"sign-in" | "reset">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    emailRef.current?.focus({ preventScroll: true });
  }, [view]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!connected || busy || (view === "reset" && !resetEnabled)) return;
    setBusy(true);
    setError("");
    try {
      if (view === "reset") {
        const result = await authClient.requestPasswordReset({
          email: email.trim(),
          redirectTo: new URL("/admin/reset-password", window.location.origin)
            .href,
        });
        if (result.error) {
          setError(
            "The reset email could not be requested. Please try again later or contact the store owner.",
          );
          return;
        }
        setSent(true);
      } else {
        const result = await authClient.signIn.email({
          email: email.trim(),
          password,
          rememberMe: false,
        });
        if (result.error) {
          setError(
            result.error.status === 429
              ? "Too many sign-in attempts. Please wait a minute and try again."
              : result.error.status >= 500
                ? "The sign-in service is unavailable. Please try again."
                : "The email or password is incorrect. Please try again.",
          );
          return;
        }
        setPassword("");
        setSignedIn(true);
      }
    } catch {
      setError(
        "We couldn’t connect to the studio. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  function changeView(next: typeof view) {
    setView(next);
    setError("");
    setSent(false);
    setPassword("");
  }
  return (
    <AuthFrame>
      <p className="eyebrow mb-4">A considered workspace</p>
      <h1 className="text-5xl font-light leading-[.95] sm:text-6xl">
        {view === "reset" ? "A fresh start." : "Welcome to the studio."}
      </h1>
      <p className="mt-5 text-lg leading-relaxed text-muted">
        {view === "reset"
          ? "We’ll send a link to reset your studio password."
          : "Sign in to care for your collection and the lovely moments ahead."}
      </p>
      {!connected && (
        <div className="mt-7 rounded-2xl border border-gold/35 bg-gold/10 p-4 text-sm leading-relaxed text-muted">
          Studio sign-in is not connected yet. Configure your Convex deployment
          to enable access.{" "}
          <Link
            href="/admin"
            className="font-semibold text-ink underline underline-offset-4"
          >
            Open the local demo
          </Link>
          .
        </div>
      )}
      {view === "reset" && connected && !resetEnabled && (
        <p className="mt-7 rounded-2xl border border-line p-4 text-sm text-muted">
          Password reset emails are not configured yet. Contact the store owner
          to restore access.
        </p>
      )}
      {sent ? (
        <div
          role="status"
          className="mt-8 rounded-3xl border border-line bg-surface p-6"
        >
          <Check size={24} className="mb-4 text-sage" />
          <h2 className="text-3xl">Check your inbox.</h2>
          <p className="mt-3 leading-relaxed text-muted">
            If this address has a studio account, you’ll receive a password
            reset link. It expires in 30 minutes.
          </p>
          <button
            className="btn btn-outline mt-6 w-full normal-case tracking-normal"
            onClick={() => changeView("sign-in")}
          >
            Back to sign in
          </button>
        </div>
      ) : (
        <form className="mt-8 space-y-5" onSubmit={submit} aria-busy={busy}>
          <fieldset disabled={busy || signedIn} className="space-y-5">
            <label className="form-label">
              Email address
              <input
                ref={emailRef}
                autoFocus
                className="field rounded-2xl bg-surface"
                type="email"
                name="email"
                autoComplete="username"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
              />
            </label>
            {view === "sign-in" && (
              <label className="form-label">
                Password
                <div className="relative">
                  <input
                    className="field rounded-2xl bg-surface pr-14"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    maxLength={128}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Your studio password"
                  />
                  <button
                    type="button"
                    className="icon-btn absolute right-2 top-1/2 -translate-y-1/2 text-muted"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((value) => !value)}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>
            )}
          </fieldset>
          {(error || serviceError) && (
            <ErrorMessage>{error || serviceError}</ErrorMessage>
          )}
          <button
            className="btn w-full normal-case tracking-normal"
            disabled={
              !connected ||
              busy ||
              signedIn ||
              (view === "reset" && !resetEnabled)
            }
          >
            {busy || signedIn ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <LockKeyhole size={16} />
            )}
            {signedIn
              ? "Opening your studio…"
              : busy
                ? view === "reset"
                  ? "Requesting link…"
                  : "Signing in…"
                : view === "reset"
                  ? "Send reset link"
                  : "Sign in"}
          </button>
        </form>
      )}
      {!sent && (
        <div className="mt-6 text-center">
          <button
            className="text-sm text-sage underline-offset-4 hover:underline"
            disabled={busy || signedIn}
            onClick={() => changeView(view === "reset" ? "sign-in" : "reset")}
          >
            {view === "reset" ? "Back to sign in" : "Forgot your password?"}
          </button>
        </div>
      )}
      <p className="mt-9 border-t border-line pt-6 text-center text-sm text-muted">
        Access is reserved for approved studio administrators.
      </p>
      <Link
        href="/"
        className="mt-5 block text-center text-sm text-sage hover:underline"
      >
        Back to Glazee
      </Link>
    </AuthFrame>
  );
}

export function AdminAccount({ name }: { name: string }) {
  const { notify } = useStore();
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex items-center gap-3">
      <span className="hidden text-sm sm:block">{name}</span>
      <button
        className="icon-btn text-sage"
        aria-label="Sign out of Glazee Studio"
        disabled={busy}
        aria-busy={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const result = await authClient.signOut();
            if (result.error) notify("Could not sign out. Please try again.");
          } catch {
            notify("Could not sign out. Check your connection and try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? (
          <LoaderCircle size={18} className="animate-spin" />
        ) : (
          <LogOut size={18} />
        )}
      </button>
    </div>
  );
}

function ConnectedLoginPage() {
  const router = useRouter();
  const { isAuthenticated } = useConvexAuth();
  const capabilities = useQuery(api.auth.capabilities);
  useEffect(() => {
    if (isAuthenticated) router.replace("/admin");
  }, [isAuthenticated, router]);
  return (
    <StudioLogin
      connected
      resetEnabled={capabilities?.passwordReset ?? false}
    />
  );
}
export function AdminLoginScreen() {
  const { mode } = useStore();
  return mode === "live" ? <ConnectedLoginPage /> : <StudioLogin />;
}

export function ResetPasswordScreen() {
  const params = useSearchParams();
  const token = params.get("token");
  const { mode } = useStore();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  return (
    <AuthFrame>
      <p className="eyebrow mb-4">Your studio access</p>
      <h1 className="text-5xl font-light leading-none">A fresh password.</h1>
      {!token || mode !== "live" ? (
        <div className="mt-7">
          <ErrorMessage>
            {!token
              ? "This reset link is incomplete. Request a new link from the sign-in page."
              : "Connect the studio before resetting a password."}
          </ErrorMessage>
          <Link
            className="btn btn-outline mt-6 w-full normal-case tracking-normal"
            href="/admin/login"
          >
            Back to sign in
          </Link>
        </div>
      ) : done ? (
        <div className="mt-7" role="status">
          <p className="text-lg text-muted">
            Your password has been updated. Sign in again to open the studio.
          </p>
          <Link
            className="btn mt-6 w-full normal-case tracking-normal"
            href="/admin/login"
          >
            Sign in
          </Link>
        </div>
      ) : (
        <form
          className="mt-8 space-y-5"
          aria-busy={busy}
          onSubmit={async (event) => {
            event.preventDefault();
            if (busy) return;
            setError("");
            if (password !== confirm) {
              setError("The passwords do not match.");
              return;
            }
            setBusy(true);
            try {
              const result = await authClient.resetPassword({
                token,
                newPassword: password,
              });
              if (result.error)
                setError(
                  "This reset link is invalid or has expired. Request a new link from the sign-in page.",
                );
              else {
                setDone(true);
                setPassword("");
                setConfirm("");
              }
            } catch {
              setError("We couldn’t connect. Please try again.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <fieldset disabled={busy} className="space-y-5">
            <label className="form-label">
              New password
              <input
                autoFocus
                className="field bg-surface"
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            <p className="text-sm text-muted">Use at least 12 characters.</p>
            <label className="form-label">
              Confirm new password
              <input
                className="field bg-surface"
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
              />
            </label>
          </fieldset>
          {error && <ErrorMessage>{error}</ErrorMessage>}
          <button
            className="btn w-full normal-case tracking-normal"
            disabled={busy}
          >
            {busy ? "Updating…" : "Save new password"}
          </button>
          <Link
            className="block text-center text-sm text-sage hover:underline"
            href="/admin/login"
          >
            Request a new link
          </Link>
        </form>
      )}
    </AuthFrame>
  );
}
