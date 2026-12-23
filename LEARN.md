# Learn Hazri from zero

## What it is

Many Indian colleges won't let you sit exams below 75% attendance. The question students ask is "can I
skip this class?", and the answer takes awkward arithmetic. Hazri does that arithmetic.

It is an Android app written in TypeScript. **React Native** turns TypeScript components into real
Android views. **Expo** is a set of libraries and build tools on top of it. **SQLite** is a small
database that lives in a single file on the phone. There is no server.

## The one piece of maths

You attended `A` of `H` classes and need `T` percent. You meet the target when:

    A / H ≥ T / 100       which is the same as       100 × A ≥ T × H

The second form has only whole numbers, so nothing gets rounded.

**How many can I miss?** Missing `k` classes raises `H` by `k` and leaves `A` alone. We need
`100A ≥ T(H + k)`. Solve for `k` and round down:

    k = floor((100A − TH) / T)

At 27 of 33 with a 75% target: (2700 − 2475) / 75 = 3. Miss 3 and you are at 27 of 36, exactly 75%.

**How many must I attend?** Attending `n` in a row raises both. We need `100(A + n) ≥ T(H + n)`. Solve
for `n` and round up:

    n = ceil((TH − 100A) / (100 − T))

At 10 of 15: (1125 − 1000) / 25 = 5. Attend 5 and you are at 15 of 20, exactly 75%.

If `T` is 100, that divides by zero. This is the maths telling you something true: after one absence,
100% can never come back. The code returns `unreachable`.

## The layers

Each layer may use the ones below it, never the ones above.

| Layer            | Job                                   | Knows about         |
| ---------------- | ------------------------------------- | ------------------- |
| `src/app`        | Which URL shows which screen          | screens             |
| `src/screens`    | What each screen shows and does       | everything below    |
| `src/components` | Reusable pieces such as mark boxes    | theme, domain types |
| `src/state`      | Holds the data and saves changes      | data, platform      |
| `src/platform`   | Notifications, files, haptics, SQLite | Expo                |
| `src/data`       | SQL                                   | domain types        |
| `src/domain`     | Rules and maths                       | nothing else        |

ESLint fails the build if `src/domain` imports React or Expo.

## One tap, start to finish

You open Hazri after Operating Systems and tap **Present**.

1. `src/screens/today.tsx` had asked `classesOn(register, today)` for the day's classes. That function,
   in `src/domain/schedule.ts`, takes the timetable slots for this weekday, removes holidays and dates
   outside the semester, and puts saved marks in place of the slots they belong to.
2. `src/components/mark-dock.tsx` picked the first class with no status and drew three big buttons. Your
   tap calls `mark(item, 'present')` in the screen.
3. The phone gives a small tick of vibration, from `src/platform/haptics.ts`.
4. The screen calls `save(...)` from `src/state/app-data.tsx`. `save` waits for any earlier write, then
   runs this one.
5. `setMark` in `src/data/repository.ts` runs `INSERT ... ON CONFLICT (slot_id, date) DO UPDATE`. If the
   class was already marked it changes the mark. It can't create a second one.
6. `save` calls `loadAll`, which reads everything back, and React redraws the screens that use it.
7. `currentStanding` in `src/domain/standing.ts` counts again, asks `verdict` in
   `src/domain/attendance.ts`, and makes the sentence "You can miss 3 more".
8. The screen remembers the class **as it was before the tap**. Undo saves that old status again.
9. Because the data changed, `planReminders` works out new reminder times, leaving out today if every
   class is now marked.

If step 5 fails, `save` shows a message, returns `false`, and the screen keeps its old state.

## Every important file

**Rules (`src/domain`)**

- `attendance.ts`: the maths above. Refuses impossible input, such as attended more than held.
- `dates.ts`: dates as `YYYY-MM-DD` text, plus weekdays, months and formatting.
- `schedule.ts`: which classes happen on a date, counts, classes left, and earlier unmarked classes.
- `standing.ts`: turns numbers into the sentence and a tone (safe, edge, below).
- `planner.ts`: walks from today to your last day off, counting absences and assumed attendance.
- `reminders.ts`: decides when reminders should fire. It doesn't create them.
- `backup.ts`: writes the backup file, and checks one completely before it is used.
- `subject-form.ts`: checks what was typed into the subject form.
- `types.ts` and `limits.ts`: shared shapes and maximums.

**Storage (`src/data`)**

- `db.ts`: the four database operations the app needs, as an interface.
- `migrations.ts`: the steps from an empty file to the current tables.
- `repository.ts`: every SQL query.

**The rest**

- `src/state/app-data.tsx`: starts the database, holds the data, runs writes in order.
- `src/components/pen-percent.tsx`: the red pen circle and underline.
- `src/components/touchable.tsx`: every tappable thing, with a clear ring for keyboard focus.
- `src/components/month-grid.tsx`: the calendar used for both history and planning.
- `src/theme/tokens.ts`: every colour, size and text style. `contrast.test.ts` checks the colours.
- `src/testing/node-db.ts`: runs the app's SQL on Node's SQLite.
- `app.config.ts`: app name, icons, fonts, permissions.

## The five hardest decisions

**1. Don't store classes that haven't been marked.** It is tempting to create a row for every class in
the semester. Then a student moves Maths to Thursday, or adds a holiday, and hundreds of rows need
fixing. Hazri works out unmarked classes from the timetable each time. Only marks are stored.

**2. Copy the time and weight into each mark.** With decision 1, editing the timetable could change
history. If a mark only pointed at its slot, changing a lab from 1 class to 2 would rewrite last month's
percentage. So a mark keeps its own copy, and it survives if the slot is deleted. Version 1 of the
database got this wrong: deleting a slot deleted its marks. Migration 2 fixes it by rebuilding the table.

**3. Dates are text, not moments in time.** A class at 4 am India time on Tuesday is still Monday in UTC.
Storing a timestamp and reading back its date gives the wrong day. A class belongs to a calendar day, so
that is what gets stored.

**4. Check the whole backup before touching anything.** A half-restored backup is worse than none. First
`parseBackup` checks shape, ranges and links between items, with no database access. Then the student
confirms. Then one transaction deletes the old data and inserts the new. If any row fails, SQLite puts
everything back.

**5. Decide what a lab means in the sentence.** If labs count as 2 and you have 3 units to spare, you
can miss one lab, not three. When every class of a subject is a lab, Hazri divides and says "1 more".
When a subject mixes lectures and labs there is no single right number, so it gives units and adds
"counting a lab as 2".

## Twenty interview questions

**1. Why not use floating point for a percentage?**
`0.07 * 100` is `7.000000000000001` in JavaScript. Comparing that with 7 of 100 says the student is
below target when they are exactly on it. Whole numbers don't have this problem at this size.

**2. What is a property-based test, and why use one here?**
It checks a rule on many random inputs instead of a few chosen ones. The rule here is: miss the allowed
number and you still meet the target, miss one more and you don't. That is the definition of correct, so
it tests the formula and not my examples. fast-check also shrinks a failure to the smallest case.

**3. How do you handle a 100% target?**
Before any absence, you can miss 0. After one, the formula would divide by `100 − 100`. The function
returns `unreachable` before that, and the sentence says so.

**4. What happens with zero classes?**
`verdict` returns `no-classes`. There is no percentage to show, because 0 of 0 has no value.

**5. How do migrations work?**
SQLite stores a number called `user_version` in the file. On start the app runs each step after that
number. Each step and its version number are in one transaction, so a crash can't leave a half-changed
database marked as done.

**6. How do you test a migration?**
Migrate an empty database to version 1, insert version 1 data with plain SQL, migrate to the latest, and
check what the app reads. Another test makes a step fail and checks that version 1 is untouched.

**7. What if someone installs an older app over newer data?**
`migrate` throws `NewerDatabaseError` and the app asks them to update. It changes nothing.

**8. How does undo work?**
The screen keeps the class as it was before the last tap. Undo writes that status back. If it had none,
the row is deleted. There is one level of undo, and any mark can also be changed later.

**9. What stops a double tap from causing two rows?**
Three things: writes run one at a time, the table has `UNIQUE (slot_id, date)`, and the insert updates on
conflict.

**10. Why React context and not Redux or Zustand?**
There is one value, the whole data set, and it changes in one way, by saving. A library would add
concepts without removing any code.

**11. Isn't reloading everything after each tap slow?**
It could be with a large data set. One student makes a few marks a day, so it stays small. I chose the
version that can't show out-of-date data. If it became slow, I would update only the changed record.

**12. How do tests use a real database without a phone?**
The repository depends on a four-function interface. On the phone, expo-sqlite implements it. In tests,
Node's built-in SQLite does. The SQL is the same.

**13. How do you know the app sends nothing?**
The internet permission is removed from the released build, so Android refuses any connection.
`scripts/inspect-apk.sh` fails if the permission comes back.

**14. How do reminders avoid holidays?**
They aren't repeating. The app works out the next 14 days from the timetable and schedules one
notification for each day that needs it. Every change replaces them.

**15. What is the weakness of that?**
If you don't open the app for 14 days, the reminders run out. Android can also deliver them late,
because the app doesn't ask for exact alarms.

**16. How is a backup checked?**
In three steps: is it JSON from this app and a version we know, do all fields have valid types and
ranges, and do the parts fit together, such as every mark belonging to a real subject.

**17. How is the app usable without seeing colour?**
P, A and C are letters. Below target is a drawn circle and a sentence, and the edge case is an underline.
Buttons have full labels for TalkBack. A test checks contrast in both themes.

**18. What does the planner assume?**
That you attend every class except on the days you pick, up to the last of those days. The screen says
this. Classes already marked don't change.

**19. Why is there both a component test and a Maestro flow?**
Component tests are quick and can fake failures such as a full disk. Maestro drives the installed app,
so it catches problems in the native build, navigation and fonts that component tests can't see.

**20. What would you do next?**
Odd and even week timetables, because some colleges use them. Then a home screen widget, since the
answer is one sentence. Before either, I would watch a few students use it.
