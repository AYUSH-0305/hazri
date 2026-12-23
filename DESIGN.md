# Design

## Who and when

An Indian college student in a corridor between classes: ten seconds, one hand, bright sun, often a
low-cost phone. They want to know "can I skip this one?" and to record what they did.

## The one job of each screen

- Today: mark the class in front of you, and know whether you could have skipped it.
- Subjects: see which subject is in trouble.
- Subject: understand one subject and correct its history.
- Planner: decide about days off before taking them.
- Settings: set the rules once, and keep a backup.

## The idea: your own row in the register

In a paper attendance register each student is a row, and each day is a box marked P or A. The teacher
rules a red margin down the page and circles low attendance in red pen. Hazri borrows three of these:

1. Rows. Lists are ruled lines on a page, not cards. Times sit left of a red margin line.
2. Marks. P, A and C are letters in ruled boxes. A subject shows its recent marks as one row.
3. The red pen. A subject below target has its percentage circled in red, drawn a little unevenly. One
   that has no classes to spare is underlined instead. Red appears nowhere else except the margin
   line and absent marks.

No paper grain, no handwriting font, no torn edges.

## Why it isn't a stock look

First pass was cream paper, a serif and a terracotta accent. That is the default "paper" look, and
Indian registers don't look like it. They are cool white with pale blue ruling and blue-black ink, so
the palette comes from there. Type is Anek Latin, from Mumbai foundry Ek Type: a sturdy sans that stays
readable at small sizes in glare.

## Colour

| Token   | Light   | Dark    | Use                               |
| ------- | ------- | ------- | --------------------------------- |
| page    | #F7FAFC | #131C31 | background                        |
| raised  | #E6EEF6 | #1E2A45 | dock, inputs, calendar panel      |
| rule    | #B4C7DB | #3A4A6B | row lines (decorative)            |
| boxLine | #60799A | #7F93B5 | control borders, 3:1 or better    |
| ink     | #15224A | #EDF2FA | text, present marks, main buttons |
| inkSoft | #44557A | #B3C0D8 | secondary text                    |
| onInk   | #FFFFFF | #131C31 | text on an ink fill               |
| pen     | #B3142B | #FF9A96 | absent, below target, margin line |
| onPen   | #FFFFFF | #131C31 | text on a pen fill                |

`src/theme/contrast.test.ts` checks text pairs at 4.5:1 and control borders at 3:1.

## Type

Anek Latin 400, 500 and 700. Sizes in sp, and they follow the phone's font setting.

- figure 44/48 bold: the percentage on a subject
- title 26/32 bold: screen titles
- heading 19/26 medium: subject names, section heads
- body 16/24 regular: sentences
- small 14/20 regular: times and notes. Nothing is smaller.

## Space and shape

- 4-point steps: 4, 8, 12, 16, 24, 32. Page gutter 16. The margin line sits 68 from the left edge.
- Touch targets are 48 or larger. Main actions are 56 high.
- Corners are 4 on controls and 0 on rows, as in a ruled book.

## Today, sketched

    Tuesday 23 December            ‹  ›
    2 of 4 marked
    ---------+----------------------------
     9:00    | Operating Systems  [P] A  C
             | Can miss 3
    ---------+----------------------------
     11:00   | DBMS                P  A  C
             | Attend next 5
    ---------+----------------------------
    ============ dock, in thumb reach ====
    DBMS, 11:00. Attend the next 5 to reach 75%.
    [  Present  ] [  Absent  ] [ Cancelled ]
    Marked Operating Systems present    Undo
    Today    Subjects    Planner    Settings

The dock always holds the earliest unmarked class, so the usual visit is one tap in the bottom third
of the screen. Text is left aligned. The rows above can mark any class in any order.

## States

- Loading: the splash screen stays up until the data is read. No spinners.
- Empty: says what to do next, with the button that does it.
- Error: says what happened, whether data is safe, and what to try.
- Long names wrap. Nothing that carries meaning is cut off.
- Font size over 1.3x: mark boxes move below the name, and dock buttons stack.

## Access

- Colour is never alone: P, A and C are letters, below target is a circle and a sentence.
- Each mark button is announced in full, such as "Mark DBMS, 11:00, absent".
- Keyboard focus draws a 3-point ink ring, because Android's own highlight is a very pale grey.
- Motion: only screen transitions, which follow the system's reduced-motion setting.
- Haptics: a light confirm for present and cancelled, a different one for absent.
