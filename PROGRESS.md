# Progress

## Done

- Maths, dates, schedule, planner, reminders and backup modules with tests.
- Database migrations and repository, tested on real SQLite.
- All screens, with component tests and one test through the real routes.
- Icons drawn from `scripts/build-icons.mjs`.
- CI workflow, EAS config, Maestro flow written.

## Next

- Read the device check on GitHub Actions (`gh run list --workflow device.yml`), look at the
  screenshots, fix what is wrong, run it again.
- Copy the good screenshots to `docs/screenshots/`, and the reports to `results/`.
- Fill in `README.md` (screenshots and results) and write `RESUME_FACTS.md`.

## Notes

- Native builds and the emulator run on GitHub Actions, not on this PC. It had under 1 GB of disk and
  about 1 GB of memory free on 23 December 2026, with other projects running.

## Needs Ayushman

- EAS login and the preview APK. Exact commands are in `store/RELEASE_CHECKLIST.md`.
- A check on a real phone: reminder timing, haptics, sunlight, TalkBack.
- Free some disk space on C: before building Android locally.
