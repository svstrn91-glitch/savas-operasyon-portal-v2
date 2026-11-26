---
version: 1.0.0
name: Salke-Logistics-Cobalt-Obsidian
description: A 2026 enterprise-grade B2B logistics operation and financial analytics design system. Combines Linear's precise obsidian surfaces (#090D16), Stripe's vibrant electric cobalt primary (#4F46E5), and Supabase's signature emerald profit accent (#10B981) with tabular-figure typography for high-density shipment tables and KPI bento grids.

colors:
  primary: "#4f46e5"
  primary-hover: "#4338ca"
  primary-glow: "rgba(79, 70, 229, 0.15)"
  primary-light: "#6366f1"

  canvas-dark: "#090d16"
  surface-card-dark: "#0f172a"
  surface-elevated-dark: "#162036"
  hairline-dark: "rgba(255, 255, 255, 0.08)"
  border-dark: "#1e293b"

  canvas-light: "#f8fafc"
  surface-card-light: "#ffffff"
  surface-elevated-light: "#f1f5f9"
  hairline-light: "rgba(15, 23, 42, 0.08)"
  border-light: "#e2e8f0"

  ink-dark: "#f8fafc"
  ink-muted-dark: "#94a3b8"
  ink-light: "#090d16"
  ink-muted-light: "#64748b"

  profit-emerald: "#10b981"
  profit-emerald-bg: "rgba(16, 185, 129, 0.12)"
  profit-emerald-border: "rgba(16, 185, 129, 0.25)"

  status-billable:
    text: "#34d399"
    bg: "rgba(16, 185, 129, 0.12)"
    border: "rgba(16, 185, 129, 0.25)"
  status-in-transit:
    text: "#38bdf8"
    bg: "rgba(14, 165, 233, 0.12)"
    border: "rgba(14, 165, 233, 0.25)"
  status-loading:
    text: "#fbbf24"
    bg: "rgba(245, 158, 11, 0.12)"
    border: "rgba(245, 158, 11, 0.25)"
  status-hold:
    text: "#f87171"
    bg: "rgba(239, 68, 68, 0.12)"
    border: "rgba(239, 68, 68, 0.25)"

typography:
  fontFamily: "var(--font-sans), Inter, -apple-system, BlinkMacSystemFont, sans-serif"
  tabularNums: "tabular-nums (mandatory for currency, quantities, dates)"
  weights:
    regular: 400
    medium: 500
    semibold: 600
    bold: 700
    extrabold: 800

components:
  kpiCards:
    style: "glass-card with subtle hairline borders, elevated hover elevation, and distinct micro-accent glows"
  table:
    density: "high-density tabular rows with subtle zebra striping, sticky glass header, and copyable badges"
  navbar:
    style: "frosted glass header with sticky elevation, live sync status pulse, and modern tab pill toggle"
---
