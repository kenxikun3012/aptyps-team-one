---
name: Atu Hlan
description: Bilingual learning platform with light and dark themes
colors:
  navy: "#092758"
  accent: "#125bc2"
  tint: "#d8eaff"
  sky: "#ffffff"
  canvas: "#ecf4ff"
  haze: "#ccdeff"
  ink: "#081d43"
  muted: "#344d70"
  line: "#153e701c"
  paper: "#ffffff"
typography:
  display:
    fontFamily: "Inter Variable, Noto Sans Myanmar Variable, sans-serif"
    fontSize: "clamp(44px, 5.35vw, 76px)"
    fontWeight: 715
    lineHeight: 1.055
    letterSpacing: "-.065em"
  headline:
    fontFamily: "Inter Variable, Noto Sans Myanmar Variable, sans-serif"
    fontSize: "clamp(32px, 3.3vw, 48px)"
    fontWeight: 680
    lineHeight: 1.14
    letterSpacing: "-.045em"
  title:
    fontFamily: "Inter Variable, Noto Sans Myanmar Variable, sans-serif"
    fontSize: "clamp(24px, 2.1vw, 32px)"
    fontWeight: 680
    lineHeight: 1.14
    letterSpacing: "-.045em"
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
  field: "15px"
  control: "999px"
  panel: "30px"
  feature: "40px"
spacing:
  icon: "10px"
  compact: "12px"
  form: "17px"
  row: "20px"
  panel: "24px"
components:
  button-primary:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 23px"
  button-secondary:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 23px"
  field:
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "{spacing.compact}"
  navigation-current:
    backgroundColor: "{colors.tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "14px"
  course-paper:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.feature}"
    padding: "{spacing.panel}"
  progress:
    backgroundColor: "{colors.tint}"
    height: "7px"
---

# Atu Hlan

## Visual identity

A book opens into a flower beside the wordmark. Use real photographs from credited photographers. Frame the study photograph with rounded corners. Keep the lesson preview below both faces, including when Burmese text wraps.

## Color and contrast

Use the variables in `src/app/globals.css`. Light mode pairs navy actions with a white canvas. Dark mode uses a midnight background, pale text, light actions and blue highlights. The header switch saves the choice in `atu-theme`. Light mode is the default.

Use a thin reflective edge and a translucent gradient on cards. The blue curves in public/glass-waves.svg show through the blur. Use a deeper navy tint under white text on a photograph. Provide solid panels when the reader requests reduced transparency. Keep search results opaque. Focus rings, icons, progress counts and text labels remain distinct in either theme.

## Type and interaction

Use the Apple system font on Apple devices and Inter elsewhere. Use tight tracking on large English headings. Use Noto Sans Myanmar with upright emphasis, normal tracking and generous line height. Show the active page with a rounded selection and a heavier label. Respect reduced motion preferences.

## Responsive layout

Center the content at a maximum width of 1200px. Collapse the site menu at 980px and move the learner navigation to the bottom at 940px. Stack the invitation, photo and cards at 740px. On narrow phones, keep language and theme switches accessible by icon.

## Photography

Both photographs are stored locally under the [Unsplash License](https://unsplash.com/license).

- [Two women studying together at a table with laptop](https://unsplash.com/photos/two-women-studying-together-at-a-table-with-laptop-2FDdgn0-W_o) by Chidera Faustina Okeke is saved as public/study-together.jpg.
- [Camera, coffee and magazine on a table](https://unsplash.com/photos/a-table-with-a-coffee-cup-camera-cell-phone-and-magazine-on-it-jzCxk36bMgc) by Syauqy Ayyash is saved as public/camera-cafe.jpg.
