# Hazri

An offline Android app that tells college students how many classes they can miss and still meet their
attendance requirement.

[![CI](https://github.com/AYUSH-0305/hazri/actions/workflows/ci.yml/badge.svg)](https://github.com/AYUSH-0305/hazri/actions/workflows/ci.yml)
[![Device check](https://github.com/AYUSH-0305/hazri/actions/workflows/device.yml/badge.svg)](https://github.com/AYUSH-0305/hazri/actions/workflows/device.yml)

| Today                                                                                             | Subject                                                                                        | Planner                                                                                               | Dark                                                   |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| ![Today: four classes with present, absent and cancelled boxes](docs/screenshots/light-today.png) | ![Subject: 61.2% circled in red, with a calendar of marks](docs/screenshots/light-subject.png) | ![Planner: two days off picked and each subject's new percentage](docs/screenshots/light-planner.png) | ![Today in dark mode](docs/screenshots/dark-today.png) |

The data shown is made up. More screens, sizes and text settings are in
[docs/screenshots](docs/screenshots).

- **Today:** mark each class present, absent or cancelled in one tap, with undo.
- **Subjects:** your percentage and one sentence, "You can miss 3 more" or "Attend the next 5 to reach
  75%". Fix past marks on a calendar.
- **Planner:** pick days off and see what each subject would drop to. Nothing is saved.
- Labs that count as several classes, extra classes, holidays, semester dates, and starting counts if you
  join midway.
- An optional reminder after the last class, and a backup file you control.

There is no account, no server and no tracking. Released builds don't have the internet permission.

It isn't on any app store.

## Try it

**On a phone or emulator.** Every successful
[device check](https://github.com/AYUSH-0305/hazri/actions/workflows/device.yml) attaches an APK built for
x86_64 emulators. For a real phone, build one yourself, below, or follow the EAS steps in
[store/RELEASE_CHECKLIST.md](store/RELEASE_CHECKLIST.md).

**From source.** You need Node 22.13 or newer, JDK 17, and the Android SDK with `ANDROID_HOME` set.

```sh
git clone https://github.com/AYUSH-0305/hazri.git
cd hazri
npm ci
npm test
```

Build and install a release version on a connected phone or running emulator:

```sh
npx expo run:android --variant release
```

For live reload while developing, let the app use the network:

```sh
APP_VARIANT=development npx expo prebuild --platform android --clean
APP_VARIANT=development npx expo run:android
```

In PowerShell, run `$env:APP_VARIANT = 'development'` first instead. Expo Go won't work, because the app
has its own fonts and permissions built in.

## Checks

| Command                   | What it does                                         |
| ------------------------- | ---------------------------------------------------- |
| `npm run typecheck`       | TypeScript, strict                                   |
| `npm run lint`            | ESLint, including the rule that keeps the maths pure |
| `npm run format:check`    | Prettier                                             |
| `npm test`                | Unit, property, database and screen tests            |
| `npm run test:report`     | The same with coverage, saved to `results/tests.txt` |
| `scripts/device-check.sh` | Maestro flows and screenshots on a rooted emulator   |

## How it works

```mermaid
flowchart TD
  routes["src/app: routes"] --> screens["src/screens"]
  screens --> components["src/components"]
  screens --> state["src/state: one snapshot, writes in order"]
  state --> data["src/data: migrations and SQL"]
  state --> platform["src/platform: Expo modules"]
  data --> sqlite[("SQLite on the phone")]
  screens --> domain["src/domain: maths, dates, schedule, planner"]
  data --> domain
  state --> domain
```

`src/domain` is plain TypeScript, and lint stops it importing React or Expo. The attendance rule is
compared as `attended × 100 ≥ target × held`, in whole numbers, so nobody on exactly 75% is told they are
below it. Dates are stored as `YYYY-MM-DD`, not timestamps.

More: [LEARN.md](LEARN.md) explains the project from zero, [DECISIONS.md](DECISIONS.md) gives the reasons,
and [DESIGN.md](DESIGN.md) covers the look.

## Results

Each number comes from a saved output in [results/](results).

| What                                         | Result                                                                   | Output                                       |
| -------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------- |
| Tests                                        | 172 passed in 21 suites                                                  | [tests.txt](results/tests.txt)               |
| Line coverage of `src/`, from the Jest tests | 90.43%                                                                   | [tests.txt](results/tests.txt)               |
| Emulator checks, Android 15                  | 6 of 6 sets passed: main flow, light, dark, 2x text, small phone, tablet | `results/maestro-*.txt`                      |
| Reminder                                     | Arrived on the emulator after the clock was moved past its time          | [notification.txt](results/notification.txt) |
| Release APK, x86_64 only                     | 35,746,924 bytes, no internet permission                                 | [apk.txt](results/apk.txt)                   |
| Startup time, battery, memory                | Not measured                                                             |                                              |

## Limits

- Hazri only knows what you mark. Your college's record is the one that counts.
- Targets are whole percentages, so 66.67% can't be entered.
- Timetables repeat weekly. Odd and even weeks, or rotating days, aren't supported.
- One semester at a time. To start a new one, save a backup and delete the old subjects.
- Reminders are set for 14 days ahead. They stop if you don't open the app for that long, and Android may
  deliver them late.
- Backup files aren't encrypted.
- English only.
- Checked on an Android 15 emulator. Not tested on a real phone, with TalkBack running, or outdoors. Not
  built for iPhone.
- Backup rules and restoring have automated tests, but saving, sharing and picking a file through
  Android's own screens hasn't been tried on a device.

## Privacy and licence

[PRIVACY.md](PRIVACY.md). Code is under the [MIT licence](LICENSE). The typeface is
[Anek Latin](https://github.com/EkType/Anek) by Ek Type, under the SIL Open Font License.
