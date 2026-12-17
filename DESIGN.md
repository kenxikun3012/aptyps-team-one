---
name: Atu Hlun
description: English and Burmese landing page and learner dashboard
colors:
  plum: "#583d72"
  lavender: "#e9dff5"
  coffee: "#814833"
  peach: "#f1dfd0"
  green: "#406348"
  cream: "#faf7f2"
  paper: "#ffffff"
  ink: "#292631"
  muted: "#686472"
  line: "#e8e2dc"
typography:
  display:
    fontFamily: "Playfair Display Variable, Noto Sans Myanmar Variable, serif"
    fontSize: "clamp(52px, 5.6vw, 80px)"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-.027em"
  headline:
    fontFamily: "Playfair Display Variable, Noto Sans Myanmar Variable, serif"
    fontSize: "clamp(32px, 3.3vw, 48px)"
    fontWeight: 600
    lineHeight: 1.16
    letterSpacing: "-.027em"
  title:
    fontFamily: "Playfair Display Variable, Noto Sans Myanmar Variable, serif"
    fontSize: "clamp(24px, 2.1vw, 32px)"
    fontWeight: 600
    lineHeight: 1.16
    letterSpacing: "-.027em"
  body:
    fontFamily: "Inter Variable, Noto Sans Myanmar Variable, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Inter Variable, Noto Sans Myanmar Variable, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.45
rounded:
  field: "9px"
  control: "12px"
  panel: "16px"
  feature: "24px"
spacing:
  icon: "10px"
  compact: "12px"
  form: "18px"
  row: "20px"
  panel: "24px"
components:
  button-primary:
    backgroundColor: "{colors.plum}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 23px"
  button-secondary:
    textColor: "{colors.plum}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 23px"
  field:
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "{spacing.compact}"
  navigation-current:
    backgroundColor: "{colors.lavender}"
    textColor: "{colors.plum}"
    rounded: "{rounded.control}"
    padding: "14px 16px"
  course-paper:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.feature}"
    padding: "{spacing.compact}"
  progress:
    backgroundColor: "{colors.lavender}"
    height: "7px"
---

# Design System: Atu Hlun

## Overview

**Creative North Star: "The course notebook"**

Cream pages and white sheets frame the landing page and learner dashboard. An eight-petal flower and a coffee-colored full stop distinguish the Atu Hlun wordmark.

The invitation pairs an upright serif statement with an italic reply. In the workspace, the same voice introduces the course while plain labels keep the controls easy to scan.

**Key Characteristics:**
- Plum actions on warm paper
- Lavender course previews
- Room for Myanmar script

## Colors

### Primary
Plum ties the wordmark to actions, focus rings and completed progress. Lavender supports selected navigation and course material.

### Secondary
Coffee marks community spaces and pairs with peach on the avatar. Green marks portfolio and opportunity icons and confirms completed work.

### Neutral
Cream surrounds white paper panels. Ink carries titles, muted gray carries supporting copy and warm hairlines divide rows.

## Typography

Playfair Display sets the invitation, greeting and course titles. Inter carries paragraphs and controls. Noto Sans Myanmar supports both families. Keep introductory copy within 49ch and use tabular numerals for progress.

**The Script Rule.** Keep Burmese emphasis upright and plum. Restore normal tracking and allow taller lines. Burmese headings use 1.65 line height, buttons 1.9 and body copy 2.

## Layout

Center the landing content at 88% width up to 1184px. The learner workspace reserves a 232–288px rail and caps main content at 1370px. At 1080px, tighten gaps. At 940px, move learner navigation to five bottom tabs and collapse landing links into a menu. At 740px, stack the feature text above its placeholder and give search a full row. At 375px, stack the opening actions.

## Elevation & Depth

Fine borders and faint shadows separate white panels. Search results float above them. The strongest shadow lifts the sample course above two rotated sheets. On hover, those sheets open from 8 to 10 degrees on each side.

## Shapes

Controls have gently rounded corners. Larger panels soften further around course content. Reserve circles for the profile control, flower center and selection dot.

## Components

- **Buttons** use a solid plum fill or a fine outline. Hover deepens the fill or adds a lavender wash. Keyboard focus uses a 3px plum outline offset by 4px.
- **Fields** use a thin gray outline. Search pairs an icon with a lightly tinted field and opens matching rows beneath it.
- **Navigation** pairs a lavender selection with stronger type and a trailing plum dot on desktop. Mobile keeps the selected fill and type weight.
- **Course preview** pairs a lavender placeholder with an inset title and slim progress bar. Lesson count and percentage sit on opposite sides below the bar.
- **Workspace panels** use white surfaces and warm borders. Shortcuts highlight on hover. The community form uses a warmer background and peach border.

## Do's and Don'ts

- Do show lesson counts and percentages alongside progress.
- Do keep navigation labels visible beside or below icons.
- Don't rely on color alone to show the current destination.
- Don't fan the course sheets on hover when reduced motion is requested.
