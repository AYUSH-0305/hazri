# Progress

## Done

- The app: setup, Today, subjects, subject history, planner, timetable, holidays, extra classes, reminder,
  and backup.
- Unit, property, database, screen and route tests. CI runs them with types, lint and formatting.
- Device check on an Android 15 emulator: main flow, light, dark, large text, small phone, tablet, and a
  reminder arriving. Screenshots are in `docs/screenshots/` and reports in `results/`.
- README, LEARN, RESUME_FACTS, PRIVACY, store listing draft and release checklist.

## Next

- Nothing is left that can be done without Ayushman.

## Notes

- Native builds and the emulator run on GitHub Actions, not on this PC, which was short of disk and
  memory on 23 December 2026.
- One light-mode run failed when the emulator's debug connection dropped. If a set fails, read its
  `maestro-<set>.txt` before changing the app.

## Needs Ayushman

- EAS login and the preview APK. Exact commands are in `store/RELEASE_CHECKLIST.md`.
- A check on a real phone: reminder timing, haptics, sunlight, TalkBack, and saving and restoring a backup.
- Free some disk space on C: before building Android locally.
