import { createLazyFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Lock, AtSign, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthLayout } from "@/components/auth-layout";
import { authService } from "@/lib/services/auth.service";
import { dispatchAuthChange } from "@/hooks/use-auth";
import { tokenStorage } from "@/lib/api-client";

interface SigninSearch {
  redirect?: string;
}

function getSafeRedirect(redirect?: string): string | null {
  if (!redirect) return null;
  // Must be a relative URL starting with / and not // (to prevent open redirect vulnerabilities)
  if (redirect.startsWith("/") && !redirect.startsWith("//") && !redirect.includes("javascript:")) {
    return redirect;
  }
  return null;
}

export const Route = createLazyFileRoute("/signin")({
  component: SignInPage,
});

function SignInPage() {
  const search = Route.useSearch();
  const safeRedirect = getSafeRedirect(search.redirect);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [err, setErr] = useState("");
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMsg, setForgotMsg] = useState("");

  const navigate = useNavigate();

  const handlePostAuthRedirect = (user: any) => {
    if (user?.role === "admin") {
      navigate({ to: "/admin" });
    } else if (!user?.onboarded) {
      navigate({
        to: "/onboarding",
        search: safeRedirect ? { redirect: safeRedirect } : undefined,
      });
    } else if (safeRedirect) {
      window.location.href = safeRedirect;
    } else {
      navigate({ to: "/" });
    }
  };

  useEffect(() => {
    let active = true;
    if (tokenStorage.get()) {
      authService
        .getMe()
        .then(({ user }) => {
          if (!active) return;
          handlePostAuthRedirect(user);
        })
        .catch(() => {
          tokenStorage.clear();
        });
    }
    return () => {
      active = false;
    };
  }, [navigate, safeRedirect]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErr("Please enter both email and password");
      return;
    }
    setIsLoading(true);
    setErr("");
    try {
      const { user } = await authService.login({
        email: email.trim(),
        password: password,
      });

      dispatchAuthChange();
      handlePostAuthRedirect(user);
    } catch (error: any) {
      if (error?.code === "UNVERIFIED_EMAIL" || error?.data?.code === "UNVERIFIED_EMAIL" || error?.message?.includes("not verified")) {
        navigate({
          to: "/verify-otp",
          search: {
            email: email.trim(),
            purpose: "signup",
            redirect: safeRedirect || undefined,
          },
        });
        return;
      }
      setErr(error?.message || "Invalid email or password.");
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = forgotEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErr("Please enter a valid email address.");
      return;
    }

    setForgotLoading(true);
    setErr("");
    setForgotMsg("");

    try {
      await authService.forgotPassword(cleanEmail);
      setForgotMsg("Verification code sent! Redirecting...");
      setTimeout(() => {
        navigate({
          to: "/verify-otp",
          search: { email: cleanEmail, purpose: "reset" },
        });
      }, 600);
    } catch (error: any) {
      setErr(error?.message || "Failed to process forgot password request.");
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <AuthLayout>
      {!isForgotPassword ? (
        /* EMAIL & PASSWORD SIGN IN */
        <>
          <div className="mb-6">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              Sign In or Join Now!
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground">
              Login or create your ArchitectureNext account.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            {/* Email Address with @ icon */}
            <div>
              <div className="relative flex items-center">
                <AtSign className="absolute left-3.5 h-4.5 w-4.5 text-muted-foreground pointer-events-none" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErr("");
                  }}
                  placeholder="your.email@example.com"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  className="h-12 rounded-xl bg-background border-border/80 pl-10 pr-4 text-sm font-medium focus-visible:ring-2 focus-visible:ring-primary shadow-xs"
                  required
                />
              </div>
            </div>

            {/* Password with Lock icon & Eye toggle */}
            <div>
              <div className="relative flex items-center">
                <Lock className="absolute left-3.5 h-4.5 w-4.5 text-muted-foreground pointer-events-none" />
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErr("");
                  }}
                  placeholder="Password"
                  className="h-12 rounded-xl bg-background border-border/80 pl-10 pr-11 text-sm font-medium focus-visible:ring-2 focus-visible:ring-primary shadow-xs"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 text-muted-foreground hover:text-foreground transition-colors p-1"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Forgot Password */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setForgotEmail(email.trim().toLowerCase());
                  setIsForgotPassword(true);
                  setErr("");
                }}
                className="text-xs font-semibold text-[#294398] dark:text-primary hover:underline cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>

            {err && (
              <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs font-semibold text-destructive">
                {err}
              </div>
            )}

            {/* Sign In Primary Button */}
            <Button
              type="submit"
              size="lg"
              disabled={isLoading}
              className="w-full h-12 bg-gradient-to-r from-[#294398] to-[#643A91] hover:brightness-110 font-bold text-white shadow-sm transition-all rounded-xl text-base cursor-pointer mt-1"
            >
              {isLoading ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          {/* Terms Agreement notice */}
          <p className="mt-5 text-center text-xs text-muted-foreground leading-normal">
            By clicking continue, you agree to our{" "}
            <a href="#" onClick={(e) => e.preventDefault()} className="underline underline-offset-4 hover:text-primary">
              Terms of Service
            </a>{" "}
            and{" "}
            <a href="#" onClick={(e) => e.preventDefault()} className="underline underline-offset-4 hover:text-primary">
              Privacy Policy
            </a>.
          </p>

          {/* Don't have an account link */}
          <div className="pt-4 text-center text-xs sm:text-sm text-muted-foreground">
            Don't have an account?{" "}
            <Link
              to="/signup"
              search={safeRedirect ? { redirect: safeRedirect } : undefined}
              className="font-bold text-[#294398] dark:text-primary hover:underline"
            >
              Sign Up
            </Link>
          </div>
        </>
      ) : (
        /* FORGOT PASSWORD FORM */
        <>
          <div>
            <button
              type="button"
              onClick={() => {
                setIsForgotPassword(false);
                setErr("");
              }}
              className="inline-flex min-h-[36px] items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold text-muted-foreground hover:text-primary bg-muted/40 hover:bg-primary/10 border border-border/60 hover:border-primary/25 transition-all duration-200 mb-4 group cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-transform group-hover:-translate-x-1" />
              <span>Return to Sign In</span>
            </button>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Reset Password
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground">
              Enter your account email to receive a 6-digit verification code.
            </p>
          </div>

          {forgotMsg && (
            <div className="mt-4 rounded-md border border-primary/20 bg-primary/10 p-3 text-xs font-semibold text-primary flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{forgotMsg}</span>
            </div>
          )}

          {err && (
            <div className="mt-4 rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs font-semibold text-destructive">
              {err}
            </div>
          )}

          <form onSubmit={handleForgotPassword} className="space-y-3.5 pt-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Email Address
              </label>
              <Input
                type="email"
                value={forgotEmail}
                onChange={(e) => {
                  setForgotEmail(e.target.value);
                  setErr("");
                }}
                placeholder="name@example.com"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                inputMode="email"
                className="h-11 rounded-md bg-white dark:bg-card border-border/80 px-3.5 text-sm font-medium focus-visible:ring-2 focus-visible:ring-primary shadow-xs"
                required
              />
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={forgotLoading}
              className="w-full h-12 bg-gradient-to-r from-[#294398] to-[#643A91] hover:brightness-110 font-bold text-white shadow-sm transition-all rounded-xl cursor-pointer text-base"
            >
              {forgotLoading ? "Sending Code..." : "Send Verification Code"}
            </Button>
          </form>
        </>
      )}
    </AuthLayout>
  );
}
