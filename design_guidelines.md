# Branded Social Image Generator - Design Guidelines

## Design Approach
**Selected Approach:** Design System - Material Design 3 inspired
**Rationale:** This is a utility-focused creative tool requiring clear visual hierarchy, efficient form interactions, and professional polish. Drawing from Material Design principles ensures accessibility, clear component structure, and a production-ready feel suitable for a professional image generation application.

## Core Design Principles
1. **Clarity Over Decoration** - Every element serves the workflow
2. **Generous Breathing Room** - Forms should never feel cramped
3. **Progressive Disclosure** - Show results only after generation
4. **Status Transparency** - Clear feedback at every step

## Typography System

**Primary Font:** Inter (Google Fonts)
**Secondary Font:** Inter (single family strategy)

**Type Scale:**
- Page Title: 32px, font-weight 700
- Section Headers: 24px, font-weight 600
- Form Labels: 14px, font-weight 500, uppercase, letter-spacing 0.5px
- Input Text: 16px, font-weight 400
- Helper Text: 14px, font-weight 400
- Buttons: 16px, font-weight 600

## Layout System

**Spacing Primitives:** Tailwind units of 2, 4, 6, 8, 12, 16
- Consistent use of p-8 for card padding
- m-6 for section spacing
- gap-4 for form field spacing
- gap-6 for larger component separation

**Container Strategy:**
- Max-width: 1200px centered container (max-w-6xl)
- Content padding: px-8 on desktop, px-4 on mobile
- Responsive breakpoints: md (768px), lg (1024px)

## Component Library

### Page Structure
**Single Column Layout:**
- Header with app title and tagline
- Main form card (elevated, rounded corners)
- Results section (hidden until generation)
- No hero section needed - this is a tool, not a marketing page

### Form Components

**Client Selector:**
- Full-width dropdown select
- Height: h-12
- Rounded corners: rounded-lg
- Label positioned above with mb-2 spacing

**Image Upload:**
- Drag-and-drop zone (border-2, border-dashed)
- Click-to-upload alternative
- Preview thumbnail appears after selection
- File type indicator (PNG, JPG accepted)
- Maximum size: 10MB shown below input

**Text Inputs:**
- Headline: Standard text input, h-12, required indicator (*)
- Subheadline: Same styling, no required indicator
- Design Notes: Textarea, rows: 4, resize-y enabled
- All inputs: rounded-lg, px-4 padding, border focus states

**Aspect Ratio Selection:**
- Three large checkbox cards in horizontal row (grid-cols-3 on desktop, grid-cols-1 on mobile)
- Each card shows: checkbox, ratio label (1:1, 4:5, 9:16), dimension preview
- Cards have hover and checked states with subtle elevation changes
- Height: h-24

**Generate Button:**
- Full-width on mobile, auto-width on desktop (aligned right)
- Height: h-14
- Prominent styling with elevation
- Loading spinner appears inside button during processing
- Disabled state when form incomplete

### Validation Feedback
- Inline error messages below fields (text-sm)
- Red accent for errors
- Success checkmarks for completed required fields
- Real-time validation on blur events

### Results Display

**Grid Layout:**
- Responsive grid: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- Each result card contains:
  - Generated image (full-width, aspect-ratio preserved)
  - Aspect ratio label badge
  - Download button (full-width within card)
  - Card spacing: p-4
  - Rounded corners: rounded-xl
  - Subtle elevation/shadow

**Download Buttons:**
- Height: h-10
- Icon + "Download PNG" text
- Full-width within result cards
- Primary button styling

### Loading States
- Form overlay with spinner and "Generating images..." text during API calls
- Skeleton placeholders in results grid while images load
- Progress indicator showing "X of Y complete" when generating multiple ratios

### Empty States
- "No images generated yet" message in results area initially
- Helpful illustration placeholder
- Centered, generous vertical padding (py-16)

## Responsive Behavior

**Mobile (< 768px):**
- Stack all form elements vertically
- Full-width inputs and buttons
- Aspect ratio cards stack (grid-cols-1)
- Results display in single column
- Reduced padding (px-4, py-6)

**Tablet/Desktop (≥ 768px):**
- Form maintains max-width constraint
- Aspect ratio cards display horizontally
- Results show 2-3 columns
- Generous padding (px-8, py-12)

## Accessibility Requirements
- All form inputs have associated labels (for attribute)
- ARIA labels on file upload zone
- Keyboard navigation for all interactive elements
- Focus visible states on all inputs and buttons
- Alt text structure for generated images (await API response)
- Color contrast ratios meet WCAG AA standards

## Images
No hero images or decorative imagery needed. This is a functional tool interface. The only images are:
1. **User-uploaded photo** - displayed as thumbnail preview
2. **Generated results** - displayed in result cards after generation

## Animations
**Minimal and Purposeful:**
- Subtle fade-in for results section (0.2s ease)
- Button press feedback (scale 0.98)
- Loading spinner rotation
- No scroll-based animations
- No decorative transitions