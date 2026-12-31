---
name: JustOne Adaptive Bento & Pinterest Discovery System
mode: operate
direction_slug: adaptive-consumer-bento
voice_register: Witty Consumer
rejected_defaults:
  - stretched-mobile-column-on-desktop
  - harsh-dark-mode-neon-dashboards
  - rigid-sharp-newspaper-boxes
conviction_budget:
  signature_gesture: "Adaptive dual layout: 1240px desktop sticky left rail + 2-column Pinterest masonry discovery grid with pastel category bands, collapsing into a 390px thumb-first mobile app with a floating pill dock"
  intentional_rule_break: "Distinct desktop vs mobile spatial architecture with tactile spring micro-interactions (card hover lift, vouch pop, instant bookmark toggle)"
colors:
  bg: "#F3F3F0"
  surface: "#FFFFFF"
  text: "#141518"
  muted: "#62656D"
  border: "#E6E6E1"
  accent: "#141518"
  on-accent: "#FFFFFF"
  gold: "#FBD13B"
  gold-soft: "#FFFDF2"
  amber-ink: "#8A5200"
  success: "#16804B"
  warning: "#B45309"
  danger: "#C62828"
typography:
  display:
    fontFamily: "Instrument Sans"
    fontSize: 1.55rem
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "Instrument Sans"
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  mono:
    fontFamily: "IBM Plex Mono"
    fontSize: 0.85rem
rounded:
  sm: 12px
  md: 18px
  lg: 24px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
motion:
  fast:
    duration: 140ms
    timingFunction: "cubic-bezier(0.16, 1, 0.3, 1)"
  normal:
    duration: 260ms
    timingFunction: "cubic-bezier(0.16, 1, 0.3, 1)"
---

## Overview
- **Desktop (`>= 960px`):** Sticky 320px left command rail (Golden Daily Slot + Bento Pulse + 7-Day UTC Streak) beside a 2-column Pinterest-vibe masonry discovery grid.
- **Mobile (`<= 768px`):** Native thumb-first single-column app with floating white pill bottom dock.

## Public homepage

- `/` reads like a neighborhood field guide: a short personal hook, one annotated example, the daily-pick rule, then a direct path to Discover at `/app`. Circle share links still open Discover without a landing-page detour.
- Warm paper (`#F9F6EE`), deep green map ink (`#233A31`), and the app’s existing gold accent frame a single recommendation. The map is illustrative, and the example is labeled rather than presented as a live post.
- Fraunces is reserved for editorial headlines. Instrument Sans and IBM Plex Mono carry body copy and field labels. Keyboard focus stays visible; the example disclosure works without motion and needs no new dependency.
