---
name: Sovereign UI
colors:
  surface: '#f7f9fb'
  surface-dim: '#d8dadc'
  surface-bright: '#f7f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f6'
  surface-container: '#eceef0'
  surface-container-high: '#e6e8ea'
  surface-container-highest: '#e0e3e5'
  on-surface: '#191c1e'
  on-surface-variant: '#45464d'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eff1f3'
  outline: '#76777d'
  outline-variant: '#c6c6cd'
  surface-tint: '#565e74'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#131b2e'
  on-primary-container: '#7c839b'
  inverse-primary: '#bec6e0'
  secondary: '#515f74'
  on-secondary: '#ffffff'
  secondary-container: '#d5e3fd'
  on-secondary-container: '#57657b'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#0b1c30'
  on-tertiary-container: '#75859d'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae2fd'
  primary-fixed-dim: '#bec6e0'
  on-primary-fixed: '#131b2e'
  on-primary-fixed-variant: '#3f465c'
  secondary-fixed: '#d5e3fd'
  secondary-fixed-dim: '#b9c7e0'
  on-secondary-fixed: '#0d1c2f'
  on-secondary-fixed-variant: '#3a485c'
  tertiary-fixed: '#d3e4fe'
  tertiary-fixed-dim: '#b7c8e1'
  on-tertiary-fixed: '#0b1c30'
  on-tertiary-fixed-variant: '#38485d'
  background: '#f7f9fb'
  on-background: '#191c1e'
  surface-variant: '#e0e3e5'
typography:
  display-data:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '700'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: '1.4'
    letterSpacing: -0.01em
  body-base:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.6'
    letterSpacing: '0'
  label-caps:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.08em
  table-data:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '500'
    lineHeight: '1.2'
    letterSpacing: -0.01em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 4px
  container-margin: 32px
  gutter: 16px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 24px
---

## Brand & Style

This design system is built on the pillars of **Quiet Authority** and **Operational Excellence**. It is specifically architected for data-heavy environments where clarity is the highest form of luxury. The brand personality is stoic, reliable, and impeccably organized, favoring functional density over decorative flair.

The visual style leans into **Modern Corporate Minimalism**. It eschews the trend of "playful" SaaS aesthetics in favor of a more sober, institutional feel. By utilizing tonal layering and meticulous typographic hierarchy, the design system creates a focused workspace that minimizes cognitive load while projecting a sense of premium precision.

## Colors

The palette is anchored by "Slate-900" (#0F172A) as the primary accent, providing a deep, intellectual foundation for the UI. Instead of pure black, we use these midnight-adjacent slates to reduce eye strain during prolonged sessions. Surfaces are constructed using a hierarchy of cool off-whites and pale grays, ensuring that the interface feels airy despite high information density.

- **Primary Background:** A soft off-white (#F8FAFC) to prevent screen glare.
- **Surface Elevation:** Gradations of cool gray to distinguish between navigation, sidebars, and workspaces.
- **Accents:** Reserved strictly for interactive elements and data highlights to maintain a professional, muted environment.
- **Semantic Colors:** Muted emeralds and crimsons are used for financial indicators, keeping saturation low to avoid breaking the sober aesthetic.

## Typography

The design system utilizes **Inter** for its exceptional legibility in data-dense layouts and its neutral, geometric character. 

For financial figures and critical metrics, high-impact weights (700+) are used to ensure immediate scannability. To provide a sophisticated editorial touch, all secondary labels and metadata use "Small Caps" with generous letter spacing, creating a clear visual distinction from primary data. Line heights are kept tight for data grids but generous for long-form reading to maintain a balanced rhythm.

## Layout & Spacing

This design system employs a **Fixed-Fluid Hybrid** layout. The primary navigation and utility bars remain fixed to optimize accessibility, while the main dashboard area utilizes a 12-column fluid grid. 

A strict 4px baseline grid governs all spacing decisions. Large data tables use high-density padding (8px) to maximize the "above the fold" information, while the surrounding layout uses generous outer margins (32px) to provide the eye with necessary resting points. This juxtaposition of "tight" internal data and "loose" external layout is what gives the system its sophisticated feel.

## Elevation & Depth

Depth in this design system is achieved through **Ambient Tonal Layering** rather than harsh structural lines. We use three levels of soft, diffused shadows to indicate hierarchy:

1.  **Level 0 (Floor):** The base background, typically the soft off-white surface.
2.  **Level 1 (Card):** Used for primary content containers. Features a very subtle 4px blur shadow with 2% opacity to lift it slightly from the floor.
3.  **Level 2 (Overlay):** Used for dropdowns and tooltips. Features a more pronounced 12px blur with a slight tint of the primary navy in the shadow to maintain color harmony.

Borders are used sparingly and should be low-contrast (1px Slate-200) to act as a guide rather than a barrier.

## Shapes

The shape language is defined by **Compact Precision**. By using `rounded-sm` (0.25rem) and `rounded-lg` (0.5rem) radii, we maintain a crisp, professional edge that aligns with the system's technical focus while avoiding the harshness of zero-radius corners.

Interactive elements like buttons and input fields utilize the standard 0.25rem radius, while large dashboard cards and modular sections use 0.5rem. This subtle curvature provides a modern, "tailored" appearance that emphasizes structure and stability over fluidity.

## Components

- **Buttons:** Primary buttons use the deep navy background with white text. Secondary buttons should be ghost-style with a subtle Slate-200 border. 
- **Data Grids:** Rows should utilize zebra-striping with a very faint gray (#F1F5F9) rather than vertical lines. This maintains a clean, horizontal flow for reading across data points.
- **Input Fields:** Use a subtle background fill rather than a heavy border. Upon focus, the border should transition to a 1px solid Primary Navy.
- **Chips & Badges:** These should be rectangular with the standard 0.25rem radius. Use muted, pastel-adjacent backgrounds for status indicators (e.g., a very pale blue for "Processing").
- **Cards:** Cards are the primary container for data visualizations. They must feature the Level 1 diffused shadow and no border, creating a seamless, floating appearance on the off-white background.
- **Progressive Disclosure:** For data-heavy views, use "Expandable Rows" and "Contextual Side-panels" to keep the primary view clean while allowing deep-dives into specific metrics.