---
name: frontend-design
description: Create distinctive, production-grade frontend interfaces with high design quality. Use this skill whenever building or redesigning web components, pages, dashboards, or applications to avoid generic AI aesthetics.
---

# Frontend Design Skill

This skill guides creation of distinctive, production-grade frontend interfaces that avoid generic "AI slop" aesthetics. Implement real working code with exceptional attention to aesthetic details and creative choices.

## Design Thinking

Before coding, understand the context and commit to a BOLD aesthetic direction:
- **Purpose**: What problem does this interface solve? Who uses it?
- **Tone**: Pick a clear direction—e.g., editorial/magazine, Swiss precision data-journalism, refined financial terminal, warm tactile paper, or crisp modernist—and execute it consistently.
- **Differentiation**: What makes this unforgettable? What's the one thing someone will remember?

## Frontend Aesthetics Guidelines

Focus on:
- **Typography**: Choose fonts that are beautiful, unique, and interesting. Avoid generic defaults like Arial, Inter, Roboto, or system fonts alone. Pair a distinctive display/editorial font with a refined body font and tabular monospace figures (`font-variant-numeric: tabular-nums`) for data.
- **Color & Theme**: Commit to a cohesive aesthetic. Use CSS variables for consistency. Dominant surfaces with sharp accents outperform timid, evenly-distributed palettes. Support polished Light and Dark modes without harsh pure-black (`#000`) or muddy gray contrast.
- **Motion**: Use animations for effects and micro-interactions. Prioritize CSS-only solutions where possible. Focus on high-impact moments: one well-orchestrated page load with staggered reveals (`animation-delay`), smooth transitions (`cubic-bezier(0.22, 1, 0.36, 1)`), and responsive hover states—while respecting `prefers-reduced-motion`.
- **Spatial Composition**: Generous whitespace, clear visual hierarchy, crisp card elevation/borders, and intentional grid alignment rather than cluttered boxes.
- **Backgrounds & Visual Details**: Create atmosphere and depth rather than flat solid blocks—use subtle surface layering, hairline borders, and clean data-ink ratios.

NEVER use generic AI-generated clichés: overused purple/indigo gradients on white backgrounds, cookie-cutter Bootstrap-like cards, or unaligned numerical tables.
