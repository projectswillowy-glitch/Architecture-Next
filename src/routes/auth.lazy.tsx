import { createLazyFileRoute, Link } from "@tanstack/react-router";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { AuthLayout } from "@/components/auth-layout";

interface AuthSearch {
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

export const Route = createLazyFileRoute("/auth")({
  component: AuthPage,
});

function AuthPage() {
  const search = Route.useSearch();
  const safeRedirect = getSafeRedirect(search.redirect);

  return (
    <AuthLayout>
      <div className="mb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
          Sign In or Join Now!
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground">
          Login or create your ArchitectureNext account.
        </p>
      </div>

      {/* Continue with Google */}
      <div className="w-full max-w-full min-w-0">
        <GoogleAuthButton
          redirect={safeRedirect || undefined}
          text="continue_with"
          shape="rectangular"
          size="large"
          hideTrustBadge={true}
        />
      </div>

      {/* Clean OR Divider */}
      <div className="relative my-5 flex items-center justify-center">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border/80" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-3 font-semibold text-muted-foreground tracking-wider">
            OR
          </span>
        </div>
      </div>

      {/* Sign In / Create Account choice */}
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-border/80 bg-muted/40 p-1">
        <Link
          to="/signin"
          search={safeRedirect ? { redirect: safeRedirect } : undefined}
          className="flex h-10 items-center justify-center rounded-lg bg-background text-sm font-bold text-foreground shadow-xs"
        >
          Sign In
        </Link>
        <Link
          to="/signup"
          search={safeRedirect ? { redirect: safeRedirect } : undefined}
          className="flex h-10 items-center justify-center rounded-lg text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          Create Account
        </Link>
      </div>
    </AuthLayout>
  );
}
