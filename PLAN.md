# Plan

Hazri ("attendance" in Hindi) tells a college student how many classes they can miss and still meet
their attendance requirement. Offline, no account, Android first.

## Scope

- Subjects with a weekly timetable, a required percentage, and starting counts.
- Today: mark each class present, absent or cancelled in one tap, with undo.
- Subject detail: percentage, one plain sentence, and a calendar that can be edited.
- Planner: try days off and see the effect on every subject. Nothing is saved.
- Labs that count as several classes, extra classes, holidays, semester dates.
- Optional reminder after the last class. Backup export and import.

## Out of scope

- Accounts, sync, analytics, ads, over-the-air updates.
- iOS release. The code is cross-platform, but it is only built and checked on Android.
- Fractional requirements (66.67%), rotating or odd/even-week timetables, more than one semester.
- Condonation, medical leave and other college-specific rules.

## Architecture

    src/app        Expo Router routes, no logic
    src/screens    screen bodies
    src/components shared UI pieces
    src/state      React context: one in-memory snapshot, reloaded after each write
    src/platform   thin wrappers over Expo native modules
    src/data       SQLite migrations and repository, behind a small `Db` interface
    src/domain     pure functions: attendance maths, dates, schedule, planner, reminders, backup

Dependencies point downwards only. `src/domain` imports neither React nor Expo, and ESLint enforces
it. `Db` is an interface so tests run the real SQL against Node's built-in SQLite.

## Data model

- `settings`: one row. Default target, semester start and end, reminder on/off and delay.
- `subjects`: name, target (null means "use the default"), opening held and attended, count-from date.
- `slots`: subject, weekday (1 = Monday), start and end minute of the day, weight.
- `records`: subject, date, slot (null for a one-off class), times, weight, status.
- `holidays`: name, first and last date.

A timetable class has no row until it is marked, so changing the timetable never rewrites history. A
record copies the time and weight it was marked with. A one-off class is a record with no slot, and
its status is null until it is marked. Dates are `YYYY-MM-DD` text in the phone's calendar.

## Milestones

1. Maths, dates and schedule, with property tests.
2. Database with migrations, repository, and tests from old data.
3. Thin slice: add a subject, mark it today, see the sentence.
4. Subject calendar, extra classes, holidays, semester, planner.
5. Reminder and backup.
6. Icon, accessibility pass, screenshots on the emulator, Maestro flow.
7. CI, EAS config, privacy and store documents, README, LEARN and RESUME_FACTS.
