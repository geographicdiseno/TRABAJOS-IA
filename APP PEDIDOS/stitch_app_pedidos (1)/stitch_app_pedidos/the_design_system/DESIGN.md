---
name: The Design System
colors:
  surface: '#131316'
  surface-dim: '#131316'
  surface-bright: '#39393c'
  surface-container-lowest: '#0e0e11'
  surface-container-low: '#1b1b1e'
  surface-container: '#1f1f22'
  surface-container-high: '#2a2a2d'
  surface-container-highest: '#353438'
  on-surface: '#e4e1e6'
  on-surface-variant: '#c4c7c8'
  inverse-surface: '#e4e1e6'
  inverse-on-surface: '#303033'
  outline: '#8e9192'
  outline-variant: '#444748'
  surface-tint: '#c6c6c7'
  primary: '#ffffff'
  on-primary: '#2f3131'
  primary-container: '#e2e2e2'
  on-primary-container: '#636565'
  inverse-primary: '#5d5f5f'
  secondary: '#adc6ff'
  on-secondary: '#002e6a'
  secondary-container: '#0566d9'
  on-secondary-container: '#e6ecff'
  tertiary: '#ffffff'
  on-tertiary: '#2f3037'
  tertiary-container: '#e2e1eb'
  on-tertiary-container: '#63646c'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#e2e2e2'
  primary-fixed-dim: '#c6c6c7'
  on-primary-fixed: '#1a1c1c'
  on-primary-fixed-variant: '#454747'
  secondary-fixed: '#d8e2ff'
  secondary-fixed-dim: '#adc6ff'
  on-secondary-fixed: '#001a42'
  on-secondary-fixed-variant: '#004395'
  tertiary-fixed: '#e2e1eb'
  tertiary-fixed-dim: '#c6c6cf'
  on-tertiary-fixed: '#1a1b22'
  on-tertiary-fixed-variant: '#45464e'
  background: '#131316'
  on-background: '#e4e1e6'
  surface-variant: '#353438'
typography:
  display:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  h1:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  h2:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
    letterSpacing: -0.01em
  h3:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: '1.4'
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
    letterSpacing: '0'
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.5'
    letterSpacing: '0'
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: '1'
    letterSpacing: 0.05em
  data-tabular:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '500'
    lineHeight: '1'
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  grid_columns: '12'
  gutter: 16px
  margin: 24px
---

## Brand & Style

This design system is engineered for high-stakes environments where clarity and precision are paramount. The aesthetic is defined as **Sober Minimalism**—a philosophy that strips away visual noise to prioritize data density and cognitive ease. By utilizing a high-contrast, monochromatic foundation, the system creates a focused "cockpit" experience for the user.

The brand personality is authoritative yet quiet, evoking a sense of institutional stability. The visual language relies on architectural discipline: clean lines, generous but intentional whitespace, and a strict adherence to a geometric grid. This approach ensures that when color is used (for semantic alerts or primary actions), it carries maximum signal strength.

## Colors

The palette is strictly anchored in a neutral Zinc/Slate spectrum, specifically curated to eliminate blue or warm undertones. The background uses a near-black (#09090b) to provide depth while maintaining a softer contrast than pure black for long-term readability.

- **Surface Strategy:** Layers are defined by tonal shifts. The primary background (#09090b) hosts cards and containers (#18181b), which are then demarcated by subtle borders (#27272a).
- **Accents:** The primary blue is desaturated to maintain a professional, "utility-first" appearance. It should be used exclusively for active states, focus indicators, or critical interactive elements.
- **Financial Semantics:** Green and Red are used at high saturation to ensure they "pop" against the dark background, providing immediate visual cues for market movement or system status.

## Typography

Inter is selected for its exceptional legibility in data-heavy interfaces. The typeface acts as a systematic tool rather than a decorative element.

- **Hierarchy:** Use `label-md` for table headers and small captions to provide clear categorization without overwhelming the data.
- **Data Display:** For financial figures and metrics, utilize `data-tabular` to ensure that numbers align vertically in tables, facilitating quick scanning of values.
- **Contrast:** Primary information must use `Bright White (#fafafa)`, while supplementary or "helper" text must use `Muted Gray (#a1a1aa)` to maintain clear visual importance.

## Layout & Spacing

The layout philosophy follows a **Fluid Grid** model to maximize screen real estate on professional monitors.

- **Grid System:** A 12-column grid provides the structural skeleton. For data dashboards, components should span 3, 4, 6, or 12 columns.
- **Density:** In "Data-Heavy" views, utilize the `sm` (12px) spacing unit for internal padding to increase information density. For "Overview" or "Executive" views, use `md` (16px) or `lg` (24px) units to create breathing room.
- **Alignment:** All elements must snap to the 4px base unit to ensure a rigorous, mathematical feel to the interface.

## Elevation & Depth

This design system avoids traditional drop shadows in favor of **Tonal Layering** and **Low-Contrast Outlines**.

- **Level 0 (Base):** Pure Black (#000000) or Near-Black (#09090b) for the global background.
- **Level 1 (Containers):** Deep Neutral Gray (#18181b) for cards, sidebars, and navigation headers. These surfaces should use a 1px border (#27272a) to define their edges.
- **Level 2 (Overlays):** For modals and dropdowns, use a slightly lighter gray (#202023) with a subtle ambient glow (a very soft, 10% opacity white shadow) to simulate physical lift without breaking the minimalist aesthetic.
- **Interactive States:** Hovering over a list item or card should trigger a background shift to #27272a rather than an elevation change.

## Shapes

The shape language is controlled and geometric. By selecting a `roundedness` level of 1, we achieve the requested **xl (12px)** radius for major components like cards and primary buttons.

- **Standard Radius:** 12px (rounded-xl) for main dashboard cards, modals, and primary action buttons.
- **Internal Radius:** For elements nested inside cards (like input fields or smaller buttons), use a 4px (rounded) or 8px (rounded-lg) radius to create a nested visual harmony.
- **Strictness:** Do not use pills or circles except for user avatars or status pips. All structural elements must maintain the rectangular 12px radius.

## Components

### Buttons
- **Primary:** Bright White (#fafafa) background with Pure Black (#000000) text. High contrast for immediate visibility.
- **Secondary:** Transparent background with a 1px border (#27272a) and White text.
- **Ghost:** No border or background; uses Muted Gray (#a1a1aa) text that turns White on hover.

### Input Fields
- Inputs should use the Deep Neutral Gray (#18181b) background with a 1px Subtle Gray (#27272a) border. 
- On focus, the border should transition to the Primary White or Desaturated Blue.

### Data Tables
- Header rows should use the `label-md` typography style with a subtle bottom border.
- Row zebra-striping is discouraged; use 1px horizontal dividers (#27272a) to maintain a clean, "lined paper" feel.

### Cards
- Cards are the primary container. They must have a 12px corner radius and a Subtle Gray (#27272a) border. 
- Avoid inner shadows; the distinction between the card and the background is strictly tonal.

### Chips & Tags
- Used for status (e.g., "Active", "Pending"). Use a desaturated background of the semantic color (e.g., dark green at 10% opacity) with the vibrant semantic text for readability against the black background.