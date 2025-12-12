# Branded Social Image Generator

## Overview

This is a web application for generating branded social media images with custom text, logos, and aspect ratios. The tool allows users to select clients, upload images, add headlines and subheadlines, and generate branded images in multiple aspect ratios for social media platforms. Built as a utility-focused creative tool with a Material Design 3-inspired interface.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React 18+ with TypeScript using Vite as the build tool

**Routing**: Wouter for client-side routing (lightweight alternative to React Router)

**State Management**: 
- TanStack Query (React Query) for server state and API data fetching
- React Hook Form with Zod resolvers for form state and validation

**UI Component Library**: Shadcn/ui (Radix UI primitives) with Tailwind CSS
- Component system follows the "New York" style variant
- Comprehensive set of accessible components including forms, dialogs, dropdowns, tooltips, and data visualization
- Design system based on CSS custom properties for theming

**Styling Strategy**:
- Tailwind CSS with custom configuration extending the default theme
- CSS variables for color system supporting light/dark modes
- Material Design 3 principles: clarity, generous spacing, progressive disclosure
- Typography: Inter font family loaded from Google Fonts
- Spacing: Consistent 4/8px grid system using Tailwind's spacing scale

**Key Design Patterns**:
- Single-column layout optimized for form workflows
- Progressive disclosure - results shown only after generation
- Form-first interface without hero sections (utility tool, not marketing page)
- Responsive breakpoints at 768px (md) and 1024px (lg)

### Backend Architecture

**Server Framework**: Express.js with TypeScript running on Node.js

**API Pattern**: RESTful endpoints registered through a centralized route handler

**File Upload Handling**: Multer middleware for multipart/form-data processing
- File storage: Disk-based storage in `uploads` directory
- Validation: Type checking (PNG, JPG, JPEG, WEBP only)
- Size limit: 10MB maximum file size
- Unique filename generation using timestamps and random suffixes

**Development Server**: Custom Vite integration for HMR in development
- Middleware mode for seamless integration with Express
- Template injection for cache-busting with nanoid
- Automatic process exit on Vite errors

**Production Build**: 
- Client built with Vite to `dist/public`
- Server bundled with esbuild to `dist/index.cjs`
- Selective bundling strategy with allowlist for frequently-used dependencies to optimize cold starts
- Static file serving from compiled dist directory

**Logging**: Custom request logging middleware tracking method, path, status code, and duration

### Data Storage

**Client Data**: Airtable integration via `server/airtable.ts`
- Fetches client data from Airtable base using REST API
- Required secrets: AIRTABLE_API_KEY, AIRTABLE_BASE_ID
- Table name configurable via AIRTABLE_TABLE_ID (defaults to "Clients")

**Airtable Table Structure**:
- Name (text) - Client name
- PrimaryColors (text) - Comma-separated hex colors
- SecondaryColors (text) - Comma-separated hex colors  
- Fonts (text) - Comma-separated font names
- Tone (text) - Brand tone
- DesignStyle (text) - Design style description
- VisualElements (text) - Visual elements description

**Schema Types**: Plain Zod schemas in `shared/schema.ts`
- BrandGuide schema for brand configuration
- Client schema for client data

### External Dependencies

**AI/ML Services**: Google Generative AI (@google/genai) - likely for image generation or text processing capabilities

**UI Component Libraries**:
- Radix UI primitives (20+ component packages for accessible UI primitives)
- Embla Carousel for image carousels
- cmdk for command palette functionality
- Vaul for drawer components
- React Day Picker for calendar/date selection

**Form Management**:
- React Hook Form for performant form state
- Hookform Resolvers for schema validation integration
- Zod for runtime type validation and schema definition

**Styling & Design**:
- Tailwind CSS with autoprefixer via PostCSS
- Class Variance Authority (CVA) for component variant management
- clsx and tailwind-merge for conditional className composition
- Lucide React for icon components

**Development Tools**:
- Replit-specific plugins: cartographer, dev-banner, runtime-error-modal
- TypeScript for type safety across the stack
- tsx for running TypeScript directly in development

**Date Handling**: date-fns for date manipulation and formatting

**Utilities**:
- getBase64FromImageUrl function in objectStorage.ts for fetching images and converting to base64