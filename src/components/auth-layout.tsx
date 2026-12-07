import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { brand } from "@/lib/brand";
import { AuthTestimonial } from "@/components/auth-testimonial";
import heroImg from "@/assets/hero-learner.jpeg";

/**
 * Shared split-screen shell used by the auth screens (/auth, /signin).
 * Renders the mobile banner, the desktop image panel and the form column.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col min-h-[100dvh] lg:grid lg:grid-cols-[min(45%,75vh)_1fr] lg:min-h-screen bg-background selection:bg-primary selection:text-primary-foreground">
      {/* Mobile Top Image Banner — tighter crop on the learner, safe-area aware */}
      <div className="relative w-full h-56 sm:h-64 lg:hidden overflow-hidden bg-muted shrink-0 pt-[env(safe-area-inset-top)]">
        <img
          src={heroImg}
          alt="Architecture student"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: "center 8%" }}
        />
        {/* Top scrim keeps the back button and logo legible over the photo */}
        <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/70 via-black/25 to-transparent pointer-events-none" />
        {/* Bottom fade runs into the sheet below so the banner and card read as one surface */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B12]/95 via-[#0B0B12]/25 to-transparent pointer-events-none" />

        {/* Mobile Header elements inside top banner */}
        <div className="relative z-10 flex h-full flex-col justify-between p-4 pb-10 pt-5">
          <div className="flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-xs font-semibold text-white hover:bg-black/70 transition-all shadow-md"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
            <Link to="/">
              <img
                src={brand.logoUrl}
                alt={brand.name}
                className="h-7 w-auto object-contain brightness-0 invert drop-shadow-md"
              />
            </Link>
          </div>

          <div className="text-white drop-shadow-md pb-0">
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-white/90 bg-white/20 backdrop-blur-xs px-2 py-0.5 rounded-full mb-1 border border-white/20">
              ArchitectureNext
            </span>
            <p className="text-sm font-semibold leading-tight text-white/95 drop-shadow-sm">
              Master design workflows, presentation &amp; verified certification
            </p>
          </div>
        </div>
      </div>

      {/* Left Panel: Full-Bleed Split Image + Logo + Quote (Desktop: 40% width) */}
      <div className="relative hidden h-full flex-col bg-muted p-10 lg:p-12 text-white dark:border-r lg:flex justify-between overflow-hidden">
        {/* Full-bleed background hero photo anchored to top */}
        <img
          src={heroImg}
          alt="Architecture student"
          className="absolute inset-0 h-full w-full object-cover object-top"
          style={{ objectPosition: "center top" }}
        />

        {/* Ambient Dark & Brand Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B12]/95 via-[#0B0B12]/80 to-[#1F3375]/75" />
        <div className="pointer-events-none absolute -top-40 -right-32 h-[28rem] w-[28rem] rounded-full bg-[#294398]/30 blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-40 -left-32 h-[28rem] w-[28rem] rounded-full bg-[#643A91]/40 blur-[120px]" />

        {/* Top Logo */}
        <div className="relative z-20 flex items-center">
          <Link to="/" className="inline-block">
            <img
              src={brand.logoUrl}
              alt={brand.name}
              className="h-8 w-auto object-contain brightness-0 invert drop-shadow-md"
            />
          </Link>
        </div>

        {/* Bottom Testimonial / Quote (following 21st.dev login pattern) */}
        <div className="relative z-20 mt-auto pt-12">
          <AuthTestimonial />
        </div>
      </div>

      {/* Right Panel: Clean, Spacious Authentication Form */}
      <div className="relative z-20 -mt-6 lg:mt-0 flex-1 rounded-t-[28px] lg:rounded-none bg-background border-t border-border/40 lg:border-t-0 flex flex-col justify-between px-5 pt-7 pb-6 sm:p-10 lg:p-12 lg:min-h-full overflow-y-auto">
        <div className="mx-auto flex w-full flex-col justify-center my-auto max-w-[420px] sm:max-w-[460px] pt-6 sm:pt-8 lg:pt-10">
          {/* Top navigation row: < Home on left (Desktop only, mobile has it in banner) */}
          <div className="mb-6 hidden lg:flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors group cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1" />
              <span>Home</span>
            </Link>
          </div>

          {children}
        </div>

        {/* Bottom copyright footer */}
        <div className="pt-6 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} ArchitectureNext. All rights reserved.
        </div>
      </div>
    </div>
  );
}
