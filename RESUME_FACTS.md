# Resume facts

Every number here comes from a saved output in this repo. If you change the code, run the command again
before you use the number.

## Claims you can make

| Claim                                                                                       | Number                                                                           | Command that proves it                                               | Where it lives                                              |
| ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------- |
| Built an offline-first Android attendance app with Expo, React Native and strict TypeScript | 58.1.4 (Expo SDK)                                                                | `npm ls expo`                                                        | `package.json`, `src/`                                      |
| Wrote an automated test suite covering maths, database, screens and routes                  | 172 tests in 21 suites, all passing                                              | `npm run test:report`                                                | `results/tests.txt`                                         |
| Line coverage of `src/`, without test helpers                                               | 90.43%                                                                           | `npm run test:report`                                                | `results/tests.txt`                                         |
| Property-tested the attendance maths and dates                                              | 8 properties. 3 of them try 2,000 random cases each                              | `npm test -- src/domain/attendance.test.ts src/domain/dates.test.ts` | `src/domain/attendance.test.ts`, `src/domain/dates.test.ts` |
| Attendance rule uses whole numbers only, in a module that lint keeps free of UI imports     | No number                                                                        | `npm run lint`                                                       | `src/domain/attendance.ts`, `eslint.config.js`              |
| Versioned SQLite migrations, tested with data from the first version                        | 3 migrations                                                                     | `npm test -- src/data`                                               | `src/data/migrations.ts`, `src/data/database.test.ts`       |
| Release build can't use the internet, and the build fails if that changes                   | 0 internet permissions                                                           | `sh scripts/inspect-apk.sh`                                          | `results/apk.txt`, `app.config.ts`                          |
| Release APK size, for x86_64 only                                                           | 35,746,924 bytes                                                                 | `sh scripts/inspect-apk.sh`                                          | `results/apk.txt`                                           |
| Automated checks of the release build on an Android 15 emulator                             | 6 parallel sets: main flow, light, dark, 2x text, 360 x 640 dp and 800 x 1280 dp | `sh scripts/device-check.sh <apk> <set>`                             | `results/maestro-*.txt`, `.github/workflows/device.yml`     |
| Reminder arrives on the emulator with the app in the background                             | 1 reminder, after moving the clock past its time                                 | `sh scripts/device-check.sh <apk> light`                             | `results/notification.txt`                                  |
| CI checks types, lint, formatting and tests on every push                                   | 4 checks                                                                         | `gh run list --workflow ci.yml`                                      | `.github/workflows/ci.yml`                                  |

## A resume line that holds up

> Built Hazri, an offline-first Android attendance planner (Expo, React Native, TypeScript, SQLite).
> Property-tested integer maths, versioned migrations, 172 automated tests, and release builds checked
> on an Android 15 emulator in CI.

## Do not claim

- That it is published, on Google Play, or in any store. It isn't.
- Any users, downloads, ratings or feedback. There are none recorded.
- That it was tested on a real phone, outdoors, or with TalkBack. It wasn't.
- That it works on iPhone. It was never built for iOS.
- That it is WCAG certified or fully accessible. Contrast has a test, and large text and keyboard focus
  were looked at in screenshots. No full audit was done.
- Startup time, battery use, frame rate or memory. Not measured.
- That marking takes under ten seconds. That was the design goal. Not measured.
- The APK size as the size on a phone. It is an emulator build for one processor type.
- That coverage includes the emulator checks. 90.43% is from the Jest tests alone.
- That reminders always arrive on time. Android can delay them, and they stop after 14 days without
  opening the app.
- That backup files are encrypted. They aren't.
- That saving, sharing or restoring a backup was tried on a device. The checks and the database swap have
  automated tests, but Android's file picker was replaced by a stand-in.
- That you wrote it alone without help. It was built with an AI coding assistant, and the commits say so.
