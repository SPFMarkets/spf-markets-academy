import { useEffect, useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import logo from "@/assets/spf-logo.png";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Student Sign In — SPF Markets Academy" },
      {
        name: "description",
        content:
          "Register with your email to access the full SPF Markets forex curriculum, save your quiz results and track your progress.",
      },
      { property: "og:title", content: "Student Sign In — SPF Markets Academy" },
      {
        property: "og:description",
        content: "Create a free student account to track your forex course progress.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmationPending, setConfirmationPending] = useState(false);

  useEffect(() => {
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active && session) void navigate({ to: "/lessons", replace: true });
    });

    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (active && session) void navigate({ to: "/lessons", replace: true });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    setConfirmationPending(false);

    if (mode === "signup") {
      const { data, error: err } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth`,
          data: { display_name: name.trim() || email.split("@")[0] },
        },
      });
      if (err) setError(err.message);
      else if (!data.session) {
        setConfirmationPending(true);
        setMessage(`Check ${email} for a confirmation link. Also check your spam folder.`);
      }
      else navigate({ to: "/lessons", replace: true });
    } else {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) {
        setError(err.message);
        setConfirmationPending(err.code === "email_not_confirmed");
      }
      else navigate({ to: "/lessons", replace: true });
    }
    setBusy(false);
  };

  const resendConfirmation = async () => {
    setBusy(true);
    setError(null);
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth` },
    });
    if (resendError) setError(resendError.message);
    else setMessage(`A new confirmation link was requested for ${email}. Check your inbox and spam folder.`);
    setBusy(false);
  };

  const google = async () => {
    setError(null);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (result.error) {
      setError("Google sign-in did not complete. Please try again.");
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/lessons", replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 py-14">
      <div className="w-full max-w-[26rem]">
        <Link
          to="/lessons"
          className="mb-8 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground transition-colors hover:text-gold"
        >
          <ArrowLeft className="size-3.5" />
          Back to lessons
        </Link>

        <div className="rounded-2xl border border-border bg-surface p-7 sm:p-9">
          <div className="flex items-center gap-3">
            <img src={logo} alt="SPF Markets" className="size-10 rounded-lg" />
            <div>
              <p className="font-display text-lg font-semibold text-foreground">SPF Markets</p>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                Forex Academy
              </p>
            </div>
          </div>

          <h1 className="mt-7 font-display text-2xl font-semibold text-foreground">
            {mode === "signin" ? "Sign in to continue" : "Create your student account"}
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
            Your quiz results and lesson progress are saved to your account.
          </p>

          <form onSubmit={submit} className="mt-7 space-y-3.5">
            {mode === "signup" && (
              <>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  className="w-full rounded-xl border border-border bg-surface-raised px-4 py-3 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-gold/60 focus:outline-none"
                />
                <p className="text-[12px] leading-relaxed text-muted-foreground">
                  This name appears on your transcript and graduation certificate and cannot be
                  changed after you register.
                </p>
              </>
            )}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full rounded-xl border border-border bg-surface-raised px-4 py-3 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-gold/60 focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full rounded-xl border border-border bg-surface-raised px-4 py-3 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-gold/60 focus:outline-none"
            />

            {error && (
              <p className="rounded-xl bg-destructive/10 px-4 py-3 text-[13px] text-foreground">{error}</p>
            )}
            {message && (
              <p className="rounded-xl bg-success/10 px-4 py-3 text-[13px] text-foreground">{message}</p>
            )}

            <Button
              variant="ghost"
              type="submit"
              disabled={busy}
              className="cta-gold w-full rounded-xl px-5 py-3.5 text-[15px] font-semibold disabled:opacity-50"
            >
              {mode === "signin" ? "Sign in" : "Create account"}
            </Button>
          </form>

          {confirmationPending && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
              <span>Still waiting for the email?</span>
              <Button
                type="button"
                variant="link"
                disabled={busy || !email.trim()}
                onClick={() => void resendConfirmation()}
                className="h-auto p-0 text-[13px] font-medium text-gold"
              >
                Resend confirmation
              </Button>
            </div>
          )}

          <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>

          <Button
            variant="ghost"
            type="button"
            onClick={google}
            className="google-signin-button h-11 w-full gap-2.5 rounded-xl px-3 text-[14px] font-medium leading-5 transition-colors"
          >
            <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="size-[18px] shrink-0">
              <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
              <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
            </svg>
            <span>Continue with Google</span>
          </Button>

          <p className="mt-6 text-center text-[13px] text-muted-foreground">
            {mode === "signin" ? "New here?" : "Already have an account?"}{" "}
            <Button
              variant="link"
              className="h-auto p-0 text-[13px] font-medium text-gold hover:underline"
              type="button"
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setError(null);
                setMessage(null);
                setConfirmationPending(false);
              }}
            >
              {mode === "signin" ? "Create an account" : "Sign in"}
            </Button>
          </p>
        </div>
      </div>
    </div>
  );
}
