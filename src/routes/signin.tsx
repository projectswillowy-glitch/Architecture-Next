import { createFileRoute } from "@tanstack/react-router";

interface SigninSearch {
  redirect?: string;
}

export const Route = createFileRoute("/signin")({
  validateSearch: (search: Record<string, unknown>): SigninSearch => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
  }),
  head: () => ({ meta: [{ title: "Sign In — ArchitectureNext" }] }),
});
