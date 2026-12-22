# Decisions

Each entry: the choice, what else was possible, and why.

1. **Whole numbers for all attendance maths.** Alternative: floating-point percentages with rounding.
   0.07 × 100 is 7.000000000000001 in JavaScript, so a student exactly on target could be told they
   are below it. Comparing `attended × 100` with `target × held` can't go wrong that way.
2. **Percentages are cut, not rounded.** 74.97% shows as 74.9%. Rounding would show 75% to someone
   who is short.
3. **A class has no database row until it is marked.** Alternative: create a semester of rows up
   front. That needs repairing after every timetable, holiday or date change. Working classes out from
   the timetable needs no repair.
4. **Marks copy the time and weight they were made with.** Changing a lab from 2 to 3 classes next
   month must not change last month.
5. **Dates are `YYYY-MM-DD` text.** Alternative: timestamps. A UTC timestamp for an early class in
   India falls on the day before.
6. **One in-memory snapshot, reloaded after each write.** Alternative: a query per screen, or a state
   library. The whole data set is small, and one source can't disagree with itself.
7. **Writes run one at a time.** Two fast taps could otherwise overlap inside a transaction.
8. **The planner assumes you attend everything except the days you pick,** and says so. It saves
   nothing. Alternative: save plans, which adds state to clean up when plans change.
9. **Labs are counted in sittings** when all of a subject's classes weigh the same. With mixed weights
   the number is in class units and the sentence says how a lab counts.
10. **Marked classes on a holiday still count.** The student said the class happened. Hiding it would
    change their percentage without telling them.
11. **Reminders are single notifications for the next 14 days,** rebuilt after every change.
    Alternative: weekly repeating ones, which would fire on holidays and for classes already marked.
    The cost: they stop if the app isn't opened for two weeks.
12. **Inexact alarms.** Exact ones need a special permission that Google Play restricts, and a class
    reminder can be a few minutes late.
13. **No internet permission in released builds.** It is removed from the manifest, so "your data stays
    on the phone" is enforced by Android. Google account backup is off for the same reason.
14. **expo-file-system's own file picker** instead of adding expo-document-picker. One fewer package.
15. **zod checks backup files.** A backup is the only outside input, and hand-written checks for about
    30 fields are easy to get wrong.
16. **Database version 1 is the first working slice, not a public release.** Nobody has version 1 data.
    Its migration is kept because it is a real step with a test, and new ones follow the same path.
17. **Tests run the app's SQL on Node's built-in SQLite.** Alternative: mock the database. Mocks can't
    catch a broken migration or constraint.
18. **Screen tests use a small stand-in for Expo Router.** Importing the real one took about a minute
    per test file here. One test drives the real routes, and the Maestro flow covers them on a device.
19. **Android only.** Forms use Android's date and time dialogs, and no iPhone was available to check.
20. **Theme follows the phone.** No in-app switch, because the phone already has one.
21. **The emulator runs on GitHub Actions.** Alternative: this PC, which had too little free disk and
    memory. Actions is free for public repositories, and anyone can run the check again.
22. **The dock ignores a second tap within half a second.** After a tap it moves to the next class, so a
    double tap would otherwise mark a class the student didn't mean.
