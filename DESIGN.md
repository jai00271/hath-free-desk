---
name: Hath-Free Desk
description: "Station Board: a voice billing desk that announces each bill like a railway departures board."
colors:
  board-yellow: "#FFC20E"
  slate: "#1F2E34"
  ground: "#EDEFF2"
  surface: "#FFFFFF"
  surface-subtle: "#F5F6F8"
  primary-soft: "#F1F2F4"
  muted-text: "#4A4F57"
  hairline: "#D3D7DD"
  hairline-strong: "#C9CDD3"
  signal-red: "#BE1E17"
  signal-green: "#0A7438"
  success-soft: "#E9F5EE"
  success-border: "#BFE0CB"
  memory-blue: "#0B4EA2"
  memory-blue-soft: "#E4ECF8"
  warning: "#5A4300"
  warning-soft: "#FFF4D6"
  warning-border: "#E2B23A"
  banter-text: "#5F656D"
  on-slate-muted: "#C9D3D7"
  on-slate-red: "#FF9A90"
  whatsapp-bubble: "#E8F7EA"
  whatsapp-bubble-border: "#CBE7CF"
  web-backdrop: "#DCE3EA"
  landing-ink: "#121212"
  slate-line: "#2F424A"
  slate-chip: "#2E4048"
  slate-chip-text: "#E3E9EC"
  on-slate-struck: "#8FA0A7"
  on-slate-strike: "#FF7A6E"
typography:
  display:
    fontFamily: "Anek Latin, system-ui, sans-serif"
    fontSize: "70px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.015em"
    fontVariation: "'wdth' 84"
  headline:
    fontFamily: "Anek Latin, system-ui, sans-serif"
    fontSize: "46px"
    fontWeight: 800
    lineHeight: 1.06
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 86"
  speech:
    fontFamily: "Anek Latin, system-ui, sans-serif"
    fontSize: "33px"
    fontWeight: 500
    lineHeight: 1.36
    fontVariation: "'wdth' 92"
  title:
    fontFamily: "Anek Latin, system-ui, sans-serif"
    fontSize: "27px"
    fontWeight: 800
    lineHeight: 1.1
    fontVariation: "'wdth' 88"
  figure:
    fontFamily: "Anek Latin, system-ui, sans-serif"
    fontSize: "66px"
    fontWeight: 800
    lineHeight: 0.86
    fontFeature: "'tnum' 1"
    fontVariation: "'wdth' 104"
  board-state:
    fontFamily: "Anek Latin, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 800
    letterSpacing: "0.1em"
    fontVariation: "'wdth' 112"
  body:
    fontFamily: "Anek Latin, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "'tnum' 1"
    fontVariation: "'wdth' 96"
  app-total:
    fontFamily: "AnekHeavy, system-ui, sans-serif"
    fontSize: "48px"
    fontWeight: 800
    lineHeight: "54px"
    fontFeature: "'tnum' 1"
  app-figure:
    fontFamily: "AnekHeavy, system-ui, sans-serif"
    fontSize: "46px"
    fontWeight: 800
    lineHeight: "52px"
    fontFeature: "'tnum' 1"
  app-headline:
    fontFamily: "AnekHeavy, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: "40px"
  app-amount:
    fontFamily: "AnekHeavy, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 800
    fontFeature: "'tnum' 1"
  app-title:
    fontFamily: "AnekBold, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: "26px"
  app-body:
    fontFamily: "AnekRegular, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 500
    lineHeight: "27px"
  app-label:
    fontFamily: "AnekSemiBold, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
  app-board-state:
    fontFamily: "AnekWide, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    letterSpacing: "1.4px"
  app-shop-name:
    fontFamily: "AnekCondensed, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: "26px"
  hindi:
    fontFamily: "AnekHindi, Anek Devanagari, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: "24px"
rounded:
  tag: "3px"
  chip: "4px"
  md: "7px"
  board: "8px"
  sheet: "18px"
spacing:
  pad-sm: "8px"
  pad-md: "12px"
  pad-card: "14px"
  gutter-narrow: "16px"
  gutter-wide: "40px"
  section-narrow: "60px"
  section: "92px"
components:
  button-primary:
    backgroundColor: "{colors.board-yellow}"
    textColor: "{colors.landing-ink}"
    rounded: "{rounded.md}"
    padding: "0 24px"
    height: "56px"
  button-primary-large:
    backgroundColor: "{colors.board-yellow}"
    textColor: "{colors.landing-ink}"
    rounded: "{rounded.md}"
    padding: "0 30px"
    height: "64px"
  button-dark:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.board-yellow}"
    rounded: "{rounded.md}"
    padding: "0 30px"
    height: "64px"
  app-button-dark:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.board-yellow}"
    typography: "{typography.app-title}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "56px"
  app-button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.slate}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "56px"
  app-talk:
    backgroundColor: "{colors.board-yellow}"
    textColor: "{colors.slate}"
    rounded: "{rounded.board}"
    padding: "0 8px"
    height: "72px"
  app-talk-live:
    backgroundColor: "{colors.signal-red}"
    textColor: "{colors.surface}"
  app-confirm:
    backgroundColor: "{colors.board-yellow}"
    textColor: "{colors.slate}"
    rounded: "{rounded.board}"
    padding: "4px 10px"
    height: "72px"
  app-confirm-resend:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.slate}"
  station-board:
    backgroundColor: "{colors.board-yellow}"
    textColor: "{colors.slate}"
    rounded: "{rounded.md}"
    padding: "6px 14px 10px"
  station-board-landing:
    backgroundColor: "{colors.board-yellow}"
    textColor: "{colors.landing-ink}"
    rounded: "{rounded.board}"
    padding: "14px 24px 20px"
  tag-due:
    backgroundColor: "{colors.signal-red}"
    textColor: "{colors.surface}"
    rounded: "{rounded.tag}"
    padding: "2px 8px"
  tag-paid:
    backgroundColor: "{colors.signal-green}"
    textColor: "{colors.surface}"
    rounded: "{rounded.tag}"
    padding: "2px 8px"
  chip-banter:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.muted-text}"
    typography: "{typography.app-label}"
    rounded: "{rounded.chip}"
    padding: "3px 9px"
  chip-banter-on-slate:
    backgroundColor: "{colors.slate-chip}"
    textColor: "{colors.slate-chip-text}"
    rounded: "{rounded.chip}"
    padding: "4px 10px"
  chip-memory:
    backgroundColor: "{colors.memory-blue-soft}"
    textColor: "{colors.memory-blue}"
    rounded: "{rounded.chip}"
    padding: "3px 9px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.slate}"
    rounded: "{rounded.md}"
    padding: "12px 14px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.slate}"
    typography: "{typography.app-body}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "56px"
  nav-bar-landing:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.surface}"
    height: "76px"
  app-bar:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.surface}"
    height: "72px"
  tab:
    textColor: "{colors.muted-text}"
    height: "56px"
  tab-active:
    textColor: "{colors.slate}"
  segment-selected-paid:
    backgroundColor: "{colors.signal-green}"
    textColor: "{colors.surface}"
    height: "56px"
  segment-selected-due:
    backgroundColor: "{colors.signal-red}"
    textColor: "{colors.surface}"
    height: "56px"
  segment-selected-part:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.surface}"
    height: "56px"
---

# Design System: Hath-Free Desk

## Overview

**Creative North Star: "The Station Board"**

The system borrows from an Indian railway station board: a flat yellow panel with a dark 3px edge that says, in large condensed letters, what is happening right now. It sits against the slate of the logo's own background. Each state has an English name in wide capitals with a small Hindi line beside it, the way a station is named twice. Money is the heaviest thing on any screen, and a red or green tag says whether it is still owed.

It is built for a shop counter in daylight or tube light, with the phone on a stand about two feet away and hands that are busy. Surfaces are flat and opaque, contrast is high, controls are large, and state is written in words as well as shown in colour. One family, Anek, does all the work, and changes of width and weight carry the hierarchy.

Two surfaces share this system: the React Native app (an operating surface) and the web landing page (a persuading surface). They share the palette, the type family, the board, the tags, the transcript treatment and the line icons. Where their values differ, each is recorded under its own token or noted in the relevant section.

**Key Characteristics:**
- Yellow status boards with a 3px dark edge on slate and cool grey.
- Bilingual board states: English wide capitals with a small Hindi line.
- Anek Latin throughout, with condensed headings, wide state names and heavy tabular figures.
- Red DUE and green PAID tags written as words.
- What was said shown beside the bill it became, with side talk struck out and short names marked blue.
- Flat app surfaces, gently squared corners and 24-grid line icons.

## Colors

A signal palette: one loud yellow, one deep slate, cool greys, and three colours that each carry a single meaning.

### Primary
- **Board Yellow** (board-yellow): the status board, the bill total strip, the talk button, Confirm, and the landing page's Open the app button. It also letters and draws icons on the slate buttons that sit on yellow boards and the landing page's dark button, numbers the landing page's three stops, outlines keyboard focus on the landing page, rings the current step of the app's guided tour, and fills text selection on the landing page.
- **Logo Slate** (slate): the logo's own background. App bar, landing hero, nav, closing band and footer; app ink, board edges, dark buttons and the active tab bar.

### Secondary
- **Signal Red** (signal-red): money due, the live microphone (talk button and lamp), cancel and reset actions, and the strike line through side talk.
- **Signal Green** (signal-green): money paid and a completed send, with a soft green banner (success-soft, success-border).

### Tertiary
- **Short-Name Blue** (memory-blue on memory-blue-soft): a spoken short name that was matched to a shop item. It marks the phrase in the transcript and its chip.

### Neutral
- **Counter Grey** (ground): page and app background behind white surfaces.
- **White** (surface): cards, sheets, dock, panels and text on slate or signal fills. The landing page also uses it for a whole section.
- **Quiet Greys** (surface-subtle, primary-soft): the compact transcript card, neutral chips and toasts.
- **Muted Ink** (muted-text): secondary text on light surfaces. Struck side talk in the app uses the lighter banter-text.
- **Hairlines** (hairline, hairline-strong): card edges, dividers, outline controls, resting inputs and the sheet handle.
- **On-Slate Text** (on-slate-muted, on-slate-red): secondary text and due amounts on the slate app bar.
- **Amber Notice** (warning on warning-soft with warning-border): a missing UPI ID, a stock shortage, a failed send, items waiting for a photo.
- **Message Green** (whatsapp-bubble, whatsapp-bubble-border): only the preview of the outgoing message.
- **Desk Backdrop** (web-backdrop): the area around the 440px app column in a browser.

### Landing-only values
- **Board Black** (landing-ink): the landing page's body text and board edges. The app uses slate for both.
- **Slate Rule** (slate-line): hairlines between slate bands.
- **Slate Transcript** (slate-chip, slate-chip-text, on-slate-struck, on-slate-strike): the side-talk treatment when the transcript sits on slate.

### Named Rules
**The Next Action Rule.** A yellow panel or button is the status or the next thing to do. Once a bill is sent, Confirm turns white and becomes a quiet resend.

**The Logo Gold Rule.** The logo's gold stays inside the logo artwork. It is not a UI colour and has no token.

**The One Meaning Rule.** Red means owed, listening, destructive or struck out. Green means paid or done. Blue means a short name was understood. A word or icon states the same thing, so colour is never the only signal.

## Typography

**Display Font:** Anek Latin (with system-ui fallback)
**Body Font:** Anek Latin (with system-ui fallback)
**Hindi Font:** Anek Devanagari (the app registers it as AnekHindi)

**Character:** A single Indian-designed family stretched across its width axis: narrow for headlines and names, near-normal for reading, wide and tracked for state names. The landing page loads the variable fonts from Google Fonts. The app bundles static cuts from `assets/fonts` under the OFL: AnekRegular (500), AnekSemiBold, AnekBold, AnekHeavy, AnekCondensed, AnekWide and AnekHindi.

### Hierarchy
- **Display** (800, 70px, 1.0, narrow): the landing headline. 46px at 700px and below.
- **Headline** (800, 46px, 1.06, narrow): landing section headings. 33px at 700px and below. The closing board heading is 44px, then 34px.
- **Speech** (500, 33px, 1.36): the quoted order on the landing page. 23px when narrow.
- **Title** (800, 27px, 1.1): landing step headings, 24px when narrow.
- **Figure** (800, 66px, 0.86, tabular): the landing board total, 56px when narrow.
- **Board state** (800, 18px, 0.1em, wide, uppercase): landing board names. Column heads are the same voice at 15px and 0.12em.
- **Body** (400, 19px, 1.5): landing reading text, 18px when narrow. The lede is 21px at up to 46ch.
- **App total and figure** (800, 48px and 46px, tabular): the bill sheet total and the board amount or listening count.
- **App headline** (800, 32px): the board's idle and understanding lines.
- **App amount** (800, 24px, tabular): line totals and the amount still due. Queue amounts use 22px.
- **App title** (700, 22px): item names and board button labels. Customer names are 27px on the board and sheet, 21px in the order list.
- **App body** (500, 20px, 27px): transcript, status messages, controls and fields.
- **App label** (600, 16px): chips, lamp text, hints and tag lettering. 17px and 18px appear for secondary lines.
- **App board state** (700, 17px, 1.4px, wide): board names, 16px on the sheet strip and 16 to 17px on money tags.
- **App shop name** (700, 20px, condensed): the app bar, 18px below 380px.
- **Hindi** (700, 16px): the second line of a board state. The landing page sets it at 600: 18px on the board head and closing board, 15px on the small step boards.

### Named Rules
**The Heavy Figure Rule.** Rupee amounts use the heaviest weight in their row and tabular figures.

**The Station Name Rule.** Wide tracked capitals name a board state, label a data column or letter a money tag. They do not sit above a section heading.

**The Second Line Rule.** English leads and carries the meaning. Hindi follows as a small line on boards, nudged down to level with the English where they share a row.

## Layout

Both surfaces are single-column stacks of full-width blocks, spaced tightly inside a block and generously between blocks.

**App.** The order from top to bottom is app bar, station board, two tabs, scrolling content, then a docked talk row. The talk button takes the remaining width between two 60px side buttons. Screen padding and gaps are pad-md, paired controls sit pad-sm apart, and cards pad pad-card at the sides. Sheets rise from the bottom with a strip of scrim left above, a fixed header and total strip, a scrolling body and a pinned footer action. On the web the app is a centred column capped at 440px. Below 380px the logo, shop name and talk label step down.

**Landing.** A centred container capped at 1160px with gutter-wide padding. Sections pad section vertically and alternate slate, grey, white, grey, slate. Layouts change with the content: a two-column hero head (1.15 to 1, bottom-aligned) over full-width speech and board; a departures row of customer, items, total and status; three stops joined by a 6px route line; a ruled specification list beside two offset app screenshots; a timetable table; a closing board.

**Responsive.** At 980px the two-column blocks stack. At 700px the gutter becomes gutter-narrow, sections pad section-narrow, nav links hide while the yellow button stays, the board row reflows to name and status, then items, then total, the route line turns vertical, screenshots stack, the table becomes stacked rows, and the hero and closing buttons go full width.

## Elevation & Depth

The system is flat. Depth comes from colour blocks (slate, grey, white, yellow), the 3px board edge and 1px hairlines. The app gives boards, cards and buttons no shadow. Modals separate with a dark translucent scrim: `rgba(10, 10, 12, 0.48)` for sheets and `0.72` for the guided tour.

### Shadow Vocabulary
- **Landing button rest** (`box-shadow: 0 2px 6px -2px rgba(0,0,0,.35)`): the yellow button on the landing page. The dark button uses `.3` alpha.
- **Landing button hover** (`box-shadow: 0 10px 18px -8px rgba(0,0,0,.55)`): with a 2px rise. The dark button uses `.5` alpha.
- **Screenshot drop** (`box-shadow: 0 26px 50px -24px rgba(15,23,42,.5)`): the framed app screenshots only.
- **Web shell** (offset 0 -3px, blur 14px, `#0F172A` at 0.08): the centred app column and the tour callout, web only.
- **Live lamp halo** (`box-shadow: 0 0 0 3px rgba(190,30,23,.25)`): the listening dot on the landing page's step board.

### Named Rules
**The Flat Board Rule.** Boards are painted panels: a solid fill and an edge, with no shadow at any size.

## Shapes

Gently squared corners. Controls, cards, inputs and the app board use md; the larger landing boards, the timetable and the app's talk and Confirm buttons use board; money tags use tag and chips use chip; bottom sheets round only their top corners at sheet. The message preview rounds to 10px with a 2px tail corner, and screenshot frames round to 30px (24px when narrow).

Border weight signals importance: 3px dark for boards, the talk button, Confirm, the QR box, the tour callout and the timetable; 2.5px dark for outline buttons sitting on yellow or amber; 2px for outline controls and inputs (dark when active, hairline at rest); 1px hairline for cards and dividers. Circles are kept for lamps, status dots, tour dots and numbered route stops.

Icons are inline line drawings on a 24 grid with a 2px stroke and round caps and joins.

## Components

Large, blunt and labelled: each control says what it does in words, usually with an icon beside it.

### Station Board (signature)
- **Style:** yellow panel, 3px edge, flat. A head row names the state in wide capitals with its Hindi line; the full-size forms also hold a right-aligned note (mic state in the app, read-aloud on the landing page).
- **App states:** MIC OFF, LISTENING (red lamp and a large second count), HEARD, BILL READY, SENT and BILL CONFIRMED. The body shows the customer, a money tag and the amount, with up to two equal-height actions below.
- **Landing forms:** the full departures row, a compact step board (max 310px) and the closing board with a dark button.
- **Motion:** a split-flap change. In the app, three lines drop 10px and fade in over 130ms each, staggered 30ms. On the landing page, row cells rotate in from -80 degrees over 600ms, staggered 80ms. Reduced motion cuts straight to the new state.

### Said and Billed (signature)
- The spoken order appears in full, directly above the bill it produced (landing hero) or under its total (app bill sheet).
- Side talk is muted and struck through in red. A matched short name is bold blue on a blue tint. Chips below name both: "Chit-chat removed" and the short name with its item.
- In the app it is a card titled "Heard": white and clamped to four lines on the Bill tab, quiet grey and clamped to two in the bill sheet, with See all for long text.

### Buttons
- **Shape:** gently squared (md), at least 56px tall. Talk and Confirm are 72px with the board corner.
- **Primary (landing):** yellow with black lettering, 800 at 20px, or 22px at the large size. Rises 2px on hover. The mobile nav button steps down to 48px.
- **Dark:** slate. Lettered yellow for the strongest action on a yellow board; lettered white for save, next, send and Edit by voice on white surfaces. Edit by voice turns red while recording.
- **Outline:** 2px hairline on white, or 2.5px dark on yellow. Cancel letters in red.
- **Talk:** yellow, crossed-microphone icon, "Press & speak" over "Mic off" and the time limit. While recording it fills red with white "Stop" and a running count.
- **Confirm:** yellow, pinned to the sheet footer, with the amount in the label and a second line beneath.
- **Pressed / Focus:** app controls dim to about 0.8 opacity when pressed. The landing page shows a 3px yellow focus outline offset 3px, switched to slate on yellow boards. The app authors no focus style of its own.

### Money Tags
- **Style:** the words DUE or PAID in white wide capitals on solid red or green, tag corner. The bill sheet strip adds the amount to DUE.

### Chips
- **Style:** chip corner, icon and label, not interactive. Neutral for removed side talk, blue for short names.

### Cards / Containers
- **Style:** white, md corner, 1px hairline, no shadow. Lists share one card with 1px dividers between rows.
- **Order rows:** a 56px square slate play button (outlined with a check once billed), name, time and quote, then amount over tag. A billed row strikes through the name and quote and says BILLED.

### Inputs / Fields
- **Style:** 56px tall, md corner, 2px border (slate for the active entry fields, hairline-strong for resting ones), semibold 20px text. Money entry carries a rupee prefix.
- **Payment segments:** three equal parts in one 2px slate frame. The selected part fills green (paid), red (unpaid) or slate (part paid) with white text.
- **Quantity stepper:** minus, value and plus in one framed control.

### Navigation
- **Landing:** sticky slate bar, 76px (64px narrow), logo mark and name, two text links that underline and whiten on hover, and the yellow button.
- **App bar:** slate, logo mark, condensed shop name over today's paid and due, and one overflow button that opens a white panel closed by a 3px slate edge.
- **App tabs:** two equal tabs with icon and label; the active one is bold slate over a 4px bar.

### Timetable (landing)
A 3px slate-framed table with a slate head row in wide capitals, an icon and heavy label per row, muted description, and hairline rules.

## Do's and Don'ts

### Do:
- **Do** keep yellow panels and buttons for the status board and the next action.
- **Do** give app controls in the billing flow at least 56px of height, and 72px for talk and Confirm.
- **Do** set money in heavy tabular figures with DUE or PAID written beside it.
- **Do** keep customer names, item names and totals at 20px or larger in the billing flow.
- **Do** say the microphone state in words, "Mic off" whenever it is not listening.
- **Do** pair an English board name with its Hindi line.
- **Do** draw icons as inline 24-grid line art with a 2px stroke.
- **Do** honour reduced motion by cutting straight to the new state.

### Don't:
- **Don't** use the logo's gold anywhere outside the logo.
- **Don't** add drop shadows to boards, cards or app controls; the listed landing button, screenshot and web shell shadows are the existing exceptions.
- **Don't** put wide tracked capitals above a section heading as a kicker.
- **Don't** use red, green or blue as decoration; each carries one meaning.
- **Don't** show state by colour alone.
- **Don't** treat the Stock tab's smaller type and targets as a pattern; it has not been redesigned.
