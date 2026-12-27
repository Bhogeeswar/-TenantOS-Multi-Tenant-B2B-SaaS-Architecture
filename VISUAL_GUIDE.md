# 🎨 TenantOS 2.0 - Visual Design Guide

## Interface Overview

This document describes the visual design and user interface of TenantOS 2.0.

---

## 🏠 Landing Page (Login/Signup)

### Layout
```
┌────────────────────────────────────────────────────────────┐
│  DESKTOP LAYOUT (Split Screen)                             │
├─────────────────────────────┬──────────────────────────────┤
│  LEFT SIDE (Dark Emerald)   │  RIGHT SIDE (White)          │
│                              │                              │
│  🏢 TenantOS Logo           │   Welcome back               │
│                              │                              │
│  One team.                   │   📧 Email                   │
│  One workspace.              │   🔒 Password                │
│                              │                              │
│  Keep projects, tasks        │   [Sign in →]                │
│  and people together.        │                              │
│                              │   New to TenantOS?           │
│  [Decorative Art Pattern]    │   Sign up                    │
│                              │                              │
└─────────────────────────────┴──────────────────────────────┘

MOBILE LAYOUT (Stacked)
┌──────────────────────────────┐
│  🏢 TenantOS Logo            │
│  One team. One workspace.    │
├──────────────────────────────┤
│  Welcome back                │
│  📧 Email                    │
│  🔒 Password                 │
│  [Sign in →]                 │
└──────────────────────────────┘
```

### Color Scheme
- **Background Left**: Deep emerald `#0b3531`
- **Background Right**: White `#ffffff`
- **Accent**: Lime green `#c1f578`
- **Text**: Dark slate `#182e2c`

---

## 📊 Dashboard (Main View)

### Layout
```
┌──────────────────────────────────────────────────────────────────────┐
│  HEADER                                                               │
│  ☰ Dashboard                                      🌙 🔔 👤          │
├──────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  Hello, [Name]                                   [+ New Project]     │
│  Here's what's happening at [Company].                               │
│                                                                       │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐  │
│  │ 📁 Projects │ │ ⏰ In Progress│ │ ✅ Completed │ │ 👥 Members  │  │
│  │     8       │ │     12       │ │     45       │ │     6       │  │
│  │   ↑ 12%    │ │   ↑ 8%      │ │   ↑ 15%     │ │   ↑ 5%     │  │
│  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘  │
│                                                                       │
│  ⚠️ 2 tasks are overdue. Review and update deadlines.               │
│                                                                       │
│  ┌─────────────────────────────┐  ┌──────────────────────────────┐ │
│  │ Recent Tasks                │  │ Project Progress             │ │
│  │                             │  │                              │ │
│  │ 🔴 [Urgent] Design homepage │  │ Website Launch               │ │
│  │    Website Launch           │  │ ████████░░ 80%              │ │
│  │    John Doe | Tomorrow      │  │ 8 of 10 tasks complete      │ │
│  │                             │  │                              │ │
│  │ 🟠 [High] Review mockups    │  │ Mobile App                   │ │
│  │    Mobile App               │  │ ████░░░░░░ 40%              │ │
│  │    Jane Smith | 2 days      │  │ 2 of 5 tasks complete       │ │
│  │                             │  │                              │ │
│  └─────────────────────────────┘  └──────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────┘
```

### Key Elements

**Metric Cards**:
- Large numbers (3xl font)
- Trend indicators (↑ +12%)
- Color-coded icons
- Rounded corners
- Subtle shadows

**Task List**:
- Priority badges (colored)
- Project name below task
- Assignee and due date
- Hover effects

**Progress Bars**:
- Green fill (#1e8467)
- Percentage display
- Task count below

---

## 🎯 Kanban Board View

### Layout
```
┌──────────────────────────────────────────────────────────────────────┐
│  Kanban                                          [+ New Task]         │
├──────────────────────────────────────────────────────────────────────┤
│                                                                       │
│ ┌──────────────┐  ┌──────────────┐  ┌──────────────┐               │
│ │ To Do (5)    │  │ In Progress  │  │ Completed    │               │
│ │              │  │      (3)     │  │     (8)      │               │
│ ├──────────────┤  ├──────────────┤  ├──────────────┤               │
│ │ ┌──────────┐ │  │ ┌──────────┐ │  │ ┌──────────┐ │               │
│ │ │🔴 Urgent  │ │  │ │🟠 High    │ │  │ │🟢 Low     │ │               │
│ │ │Design app │ │  │ │Code API   │ │  │ │Setup repo │ │               │
│ │ │icon       │ │  │ │endpoints  │ │  │ │          │ │               │
│ │ │           │ │  │ │           │ │  │ │          │ │               │
│ │ │👤 John    │ │  │ │👤 Jane    │ │  │ │👤 Mike    │ │               │
│ │ │📅 Today   │ │  │ │📅 2 days  │ │  │ │          │ │               │
│ │ └──────────┘ │  │ └──────────┘ │  │ └──────────┘ │               │
│ │              │  │              │  │              │               │
│ │ ┌──────────┐ │  │ ┌──────────┐ │  │ ┌──────────┐ │               │
│ │ │🟠 High    │ │  │ │🔵 Medium  │ │  │ │🔵 Medium  │ │               │
│ │ │...        │ │  │ │...        │ │  │ │...        │ │               │
│ │ └──────────┘ │  │ └──────────┘ │  │ └──────────┘ │               │
│ │              │  │              │  │              │               │
│ └──────────────┘  └──────────────┘  └──────────────┘               │
│                                                                       │
│      ↑ Drag cards between columns ↑                                 │
└──────────────────────────────────────────────────────────────────────┘
```

### Card Design
```
┌────────────────────────────────┐
│ 🔴 Urgent                      │  ← Priority badge (top right)
├────────────────────────────────┤
│ Design app icon                │  ← Task name (bold)
│ Create 1024x1024 icon for...   │  ← Description (truncated)
├────────────────────────────────┤
│ 👤 J  📅 Tomorrow               │  ← Avatar + Due date
└────────────────────────────────┘
```

### Interactions
- **Drag Start**: Card lifts with shadow
- **Drag Over**: Column highlights (light green)
- **Drop**: Smooth transition, status updates
- **Click**: Opens edit modal

---

## 📊 Analytics Dashboard

### Layout
```
┌──────────────────────────────────────────────────────────────────────┐
│  Analytics                                                            │
├──────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐               │
│  │📋 Total  │ │⏰ Active  │ │✅ Done   │ │⚠️ Overdue │               │
│  │   57     │ │   12     │ │   45     │ │    2     │               │
│  │  ↑ 10%   │ │  ↓ 3%    │ │  ↑ 18%   │ │  ↓ 5%    │               │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘               │
│                                                                       │
│  ┌────────────────────────────────┬──────────────────────────────┐  │
│  │ Task Distribution by Priority  │ Team Performance             │  │
│  │                                │                              │  │
│  │ 🔴 Urgent     █░░░░░░░░  10%  │ John Doe                     │  │
│  │ 🟠 High       ████░░░░░  40%  │ ████████░░ 80% (12/15)      │  │
│  │ 🔵 Medium     █████░░░░  50%  │                              │  │
│  │ 🟢 Low        ░░░░░░░░░   5%  │ Jane Smith                   │  │
│  │                                │ ██████████ 100% (8/8)       │  │
│  │ Total: 57 tasks                │                              │  │
│  │                                │ Mike Johnson                 │  │
│  │                                │ █████░░░░░ 50% (3/6)        │  │
│  └────────────────────────────────┴──────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
```

### Visual Elements
- **Charts**: Horizontal progress bars
- **Colors**: Priority-based (red, orange, blue, gray)
- **Percentages**: Large, prominent numbers
- **Trends**: Up/down arrows with % change

---

## 📅 Calendar View

### Layout
```
┌──────────────────────────────────────────────────────────────────────┐
│  Calendar                                                             │
│  January 2027                      [←] [Today] [→]                   │
├──────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  Sun    Mon    Tue    Wed    Thu    Fri    Sat                      │
│ ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐                   │
│ │    │ │    │ │    │ │ 1  │ │ 2  │ │ 3  │ │ 4  │                   │
│ │    │ │    │ │    │ │    │ │    │ │Task│ │    │                   │
│ └────┘ └────┘ └────┘ └────┘ └────┘ └────┘ └────┘                   │
│                                                                       │
│ ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐                   │
│ │ 5  │ │ 6  │ │ 7  │ │ 8  │ │ 9  │ │ 10 │ │ 11 │                   │
│ │    │ │Task│ │Task│ │TODAY│ │    │ │Task│ │    │                   │
│ │    │ │Task│ │+2  │ │Task│ │    │ │Task│ │    │                   │
│ └────┘ └────┘ └────┘ └🟩──┘ └────┘ └────┘ └────┘                   │
│                                                                       │
│ ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐                   │
│ │ 12 │ │ 13 │ │ 14 │ │ 15 │ │ 16 │ │ 17 │ │ 18 │                   │
│ │Task│ │    │ │Task│ │    │ │    │ │    │ │    │                   │
│ └────┘ └────┘ └────┘ └────┘ └────┘ └────┘ └────┘                   │
│                                                                       │
│ [... rest of month ...]                                              │
└──────────────────────────────────────────────────────────────────────┘
```

### Visual Elements
- **Today**: Green highlight (#4eaa89)
- **Task Bars**: Color-coded by status
  - Gray: To Do
  - Amber: In Progress  
  - Green: Completed
- **Overflow**: "+2 more" indicator
- **Hover**: Task name tooltip

---

## 🌙 Dark Mode Comparison

### Light Mode Colors
```
Background:    #f5f7f6  (Light gray)
Panels:        #ffffff  (White)
Text:          #182e2c  (Dark slate)
Borders:       #e2e8f0  (Light slate)
Primary:       #126755  (Emerald)
Accent:        #c1f578  (Lime)
```

### Dark Mode Colors
```
Background:    #0f172a  (Slate 900)
Panels:        #1e293b  (Slate 800)
Text:          #f1f5f9  (Slate 100)
Borders:       #334155  (Slate 700)
Primary:       #10b981  (Emerald)
Accent:        #c2f88a  (Lime)
```

### Toggle Transition
- **Smooth fade**: 200ms ease-in-out
- **All elements** transition simultaneously
- **Preference saved** in localStorage

---

## 📱 Responsive Design

### Desktop (1024px+)
```
┌────────┬──────────────────────────────────────┐
│        │                                      │
│ SIDE   │   MAIN CONTENT                      │
│ BAR    │   - Full width                      │
│        │   - Multi-column layouts            │
│ Always │   - 4-column stats                  │
│ Visible│   - 3-column Kanban                 │
│        │                                      │
└────────┴──────────────────────────────────────┘
```

### Tablet (768-1023px)
```
┌───────────────────────────────────────────────┐
│ [☰] Header                                    │
├───────────────────────────────────────────────┤
│                                               │
│ MAIN CONTENT                                  │
│ - 2-column stats                              │
│ - Stacked Kanban (scrollable)                │
│ - Collapsible sidebar                         │
│                                               │
└───────────────────────────────────────────────┘
```

### Mobile (< 768px)
```
┌─────────────────────┐
│ [☰] Header          │
├─────────────────────┤
│                     │
│ STACKED LAYOUT      │
│ - 1-column stats    │
│ - Vertical Kanban   │
│ - Hamburger menu    │
│ - Touch-friendly    │
│                     │
└─────────────────────┘
```

---

## 🎨 Component Library

### Buttons

**Primary Button**
```
┌────────────────┐
│  [+] New Task  │  ← Icon + Text
└────────────────┘
Color: #126755 (Emerald)
Hover: Brightness +12%
Padding: 12px 16px
Border Radius: 8px
```

**Ghost Button**
```
┌──────┐
│  ✏️  │  ← Icon only
└──────┘
Color: Transparent
Hover: #eef5f2 (Light emerald)
Padding: 8px
```

**Text Link**
```
View all →
Color: #146551 (Dark emerald)
Hover: Underline
No background
```

### Badges

**Status Badges**
```
┌───────────┐  ┌──────────────┐  ┌───────────┐
│  To do    │  │ In progress  │  │ Completed │
└───────────┘  └──────────────┘  └───────────┘
   Gray            Amber            Emerald
```

**Priority Badges**
```
┌──────┐  ┌────────┐  ┌──────┐  ┌─────────┐
│ Low  │  │ Medium │  │ High │  │ Urgent  │
└──────┘  └────────┘  └──────┘  └─────────┘
  Gray       Blue      Orange       Red
```

### Cards

**Task Card**
```
┌────────────────────────────────┐
│  Strong Title                  │
│  Secondary text                │
│  Badge  Badge                  │
└────────────────────────────────┘
Background: White (#ffffff)
Border: 1px solid #e2e8f0
Border Radius: 12px
Padding: 16px
Shadow: 0 2px 8px rgba(0,0,0,0.04)
Hover: Shadow increased
```

### Forms

**Input Field**
```
┌────────────────────────────────┐
│ placeholder text               │
└────────────────────────────────┘
Background: White
Border: 1px solid #cbd5e1
Border Radius: 8px
Padding: 12px
Focus: 2px outline #4eaa89
```

**Select Dropdown**
```
┌────────────────────────────────┐
│ Select option              ▼   │
└────────────────────────────────┘
Same styling as input
Chevron icon right-aligned
```

**Textarea**
```
┌────────────────────────────────┐
│ Multi-line text input          │
│                                │
│                                │
└────────────────────────────────┘
Same styling as input
Min height: 100px
Resizable
```

---

## 🎯 Icon Usage

### Navigation Icons
- Dashboard: `LayoutDashboard`
- Analytics: `BarChart3`
- Kanban: `FolderKanban`
- Calendar: `Calendar`
- Projects: `FolderKanban`
- Tasks: `ListChecks`
- Members: `Users`
- Activity: `Activity`
- Settings: `Settings`

### Action Icons
- Add: `Plus`
- Edit: `Pencil`
- Delete: `Trash2`
- Close: `X`
- Link: `Link2`
- Search: `Search`
- Filter: `Filter`
- Menu: `Menu`
- Bell: `Bell`
- Dark Mode: `Moon` / `Sun`

### Status Icons
- Completed: `CheckCircle2`
- In Progress: `Clock`
- Alert: `AlertCircle`
- Trending: `TrendingUp`
- Target: `Target`

**Library**: Lucide React (https://lucide.dev/)

---

## 🎨 Typography

### Font Family
```
Primary: Inter (sans-serif fallback: Arial)
Loaded from: Google Fonts or system
```

### Font Sizes
```
Page Title (h1):  2.25rem (36px)  - font-bold
Section Title:    1.125rem (18px) - font-bold
Card Title:       0.875rem (14px) - font-semibold
Body Text:        0.875rem (14px) - font-normal
Small Text:       0.75rem (12px)  - font-normal
Badge:            0.75rem (12px)  - font-semibold
```

### Font Weights
```
Normal:    400
Semibold:  600
Bold:      700
```

### Line Heights
```
Page Title:  1.02 (tight)
Headings:    1.2
Body:        1.5
Small:       1.4
```

---

## 🌈 Complete Color Palette

### Primary Colors
```
Emerald Dark:   #0b3531  (Sidebar background)
Emerald:        #126755  (Buttons, links)
Emerald Light:  #4eaa89  (Focus outlines)
Lime:           #c1f578  (Accents, highlights)
Lime Alt:       #c2f88a  (Accent variant)
```

### Grayscale (Light Mode)
```
White:          #ffffff
Background:     #f5f7f6
Panel:          #ffffff
Border:         #e2e8f0
Text Dark:      #182e2c
Text Medium:    #647672
Text Light:     #94a3b8
```

### Grayscale (Dark Mode)
```
Background:     #0f172a  (Slate 900)
Panel:          #1e293b  (Slate 800)
Border:         #334155  (Slate 700)
Text Light:     #f1f5f9  (Slate 100)
Text Medium:    #cbd5e1  (Slate 300)
Text Dark:      #64748b  (Slate 500)
```

### Status Colors
```
To Do:          #64748b  (Slate 600)
Active:         #f59e0b  (Amber 500)
Completed:      #10b981  (Emerald 500)
```

### Priority Colors
```
Low:            #64748b  (Slate 600)
Medium:         #3b82f6  (Blue 500)
High:           #f97316  (Orange 500)
Urgent:         #ef4444  (Red 500)
```

### Semantic Colors
```
Success:        #10b981  (Emerald 500)
Warning:        #f59e0b  (Amber 500)
Error:          #ef4444  (Red 500)
Info:           #3b82f6  (Blue 500)
```

---

## 📐 Spacing System

### Padding/Margin Scale
```
xs:  4px   (0.25rem)
sm:  8px   (0.5rem)
md:  12px  (0.75rem)
lg:  16px  (1rem)
xl:  20px  (1.25rem)
2xl: 24px  (1.5rem)
3xl: 32px  (2rem)
4xl: 40px  (2.5rem)
```

### Common Patterns
```
Card Padding:       16px (lg)
Button Padding:     12px 16px (md lg)
Modal Padding:      20px (xl)
Section Margin:     32px (3xl)
Grid Gap:           16px (lg)
```

---

## 🎭 Animations

### Transitions
```
Default:        200ms ease-in-out
Fast:           100ms ease-out
Slow:           300ms ease-in-out
Hover:          150ms ease-out
```

### Effects
```
Button Hover:   brightness(1.12)
Card Hover:     translateY(-2px) + shadow increase
Modal Open:     opacity 0 → 1 (200ms)
Dark Mode:      all properties (200ms)
Drag Card:      scale(1.02) + shadow large
```

---

## 📱 Touch Targets

### Minimum Sizes
```
Buttons:        44x44px
Links:          44x44px (with padding)
Cards:          Touch-friendly spacing
Drag handles:   48x48px
Icons:          24x24px minimum
```

---

## ♿ Accessibility

### ARIA Labels
```
<button aria-label="Close modal">
<input aria-label="Search tasks">
<nav aria-label="Main navigation">
<main aria-label="Main content">
```

### Focus Indicators
```
Outline:        2px solid #4eaa89
Outline Offset: 2px
Visible on:     All interactive elements
```

### Keyboard Navigation
```
Tab:            Next element
Shift + Tab:    Previous element
Enter/Space:    Activate button
Escape:         Close modal
Arrow keys:     Navigate lists (future)
```

---

## 🎨 Design Principles

1. **Consistency** - Same patterns throughout
2. **Clarity** - Clear visual hierarchy
3. **Efficiency** - Quick access to common actions
4. **Feedback** - Immediate visual response
5. **Accessibility** - WCAG 2.1 AA compliant
6. **Responsiveness** - Works on all devices
7. **Performance** - Fast load times, smooth animations
8. **Delight** - Pleasant interactions, smooth transitions

---

## 📸 Screenshots Reference

For actual screenshots, run the application and capture:

1. **Landing Page** - Login/Signup split screen
2. **Dashboard** - Full dashboard with metrics
3. **Kanban Board** - 3-column board with cards
4. **Calendar View** - Monthly grid with tasks
5. **Analytics** - Charts and team performance
6. **Task Modal** - Create/edit form
7. **Dark Mode Dashboard** - Side-by-side comparison
8. **Mobile View** - Responsive layouts

---

## 🎯 Brand Guidelines

### Logo Usage
```
🏢 TenantOS

Font:        Bold, 24px
Icon:        Layers (Lucide)
Icon Color:  #c1f578 (Lime)
Text Color:  White (sidebar) or #182e2c (main)
```

### Brand Voice
- **Professional** but not corporate
- **Modern** and innovative
- **Clear** and direct
- **Helpful** and supportive

---

**This visual guide provides a complete reference for TenantOS 2.0's design system.**

For implementation details, see the actual code in:
- `src/main.jsx` - React components
- `src/style.css` - Tailwind styling
- `tailwind.config.js` - Design tokens

**Version**: 2.0.0  
**Last Updated**: January 2027
