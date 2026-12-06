# Use the dashboard with a keyboard

Titan targets the Web Content Accessibility Guidelines (WCAG), version 2.2, level AA. These rules help people read and use a website. Automated checks cover part of these rules. They do not prove full conformance. Screen reader checks and user testing remain open.

## Find your place

The page heading names the current area. The menu marks the current page. Use **Search titles**, **Items per page**, and **Next page** to find saved items. Knowledge also has a space filter.

Press **Tab** to move forward. Press **Shift + Tab** to move back. The first link is **Skip to content**. Press **Enter** to move to the main area.

Select **Menu** to open or close navigation. Press **Escape** within the menu to close it. Focus returns to the menu button.

## Edit a draft

Every field has a label. Markdown formatting buttons follow the text field. They preserve your selection and return focus to the editor. The preview shows the draft before you save.

After you add a workflow step, focus moves to its first field. After you remove a step, focus moves to **Add step**. In a saved item picker, press **Enter** in the search field to find items. This does not submit the whole draft.

Code blocks in guides accept keyboard focus. Use arrow keys to scroll them. The JSON editor keeps its text visible when your system uses forced colors. Forced colors replace page colors with your system's chosen colors.

```mermaid
flowchart LR
  menu[Choose an area] --> filter[Find a saved item]
  filter --> edit[Edit its draft]
  edit --> preview[Read the preview]
  preview --> save[Save a new version]
```

## Control live updates

Select **Pause live updates** to stop changes to the status and time display. The pressed state means updates are paused. Select it again to resume. Titan still reads events in the background. Live events do not replace your draft. Select **Reload saved items** to read later changes. Reloading discards unsaved edits.

## Repeat the checks

Use the local PostgreSQL test database and Chrome. Run:

```bash
bun test testing/e2e/server/accessibility.test.ts
```

The tests scan visible controls, including expanded editors, in light and dark themes. Narrow cases use a width of 320 CSS pixels. They check page width, keyboard navigation, focus recovery, and forced colors. Fault cases add an unnamed button and unreadable text. Both must fail their checks.

Read the [WCAG 2.2 standard](https://www.w3.org/TR/WCAG22/) for the full rules. Manual checks must also cover screen readers, text spacing, magnification, error recovery, and real user tasks. These remain release checks.

## Test results

Producer: `dashboard-accessibility`.

Chrome checked 23 page, theme, and width combinations with axe-core. All scanned pages had no reported violations. Each scan opened the available editors and details. Keyboard checks covered skip links, menu focus, pause controls, and workflow row focus. Each fault check caught an unnamed button and text with poor contrast. Screen reader checks, text spacing, and user testing remain open. This is not a full conformance report.

Runtime: Bun 1.4.5.

Input SHA-256: `85bfe3fd0f1e155632429b9e2164bbd33138faa7635d4b094681ca8d6913eb59`.

This output remains staged. The complete documentation gate has not passed.
