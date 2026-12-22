# Release checklist

Nothing here has been published. Tick these off when you release.

## Preview APK on the free EAS plan

The free plan has a monthly build limit and a queue. Check https://expo.dev/pricing first, and don't add
a card.

```sh
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build --platform android --profile preview
```

- `init` creates a project on your Expo account and prints a project ID. `app.config.ts` is code, so EAS
  can't edit it for you. Add the line it shows: `extra: { eas: { projectId: '...' } }`.
- The first build asks to create a keystore. Say yes. Then save a copy with
  `npx eas-cli@latest credentials --platform android`. Losing it means you can't update the app.
- The build page has a link and QR code for installing the APK.

## Before every release

- [ ] Raise `version` and `versionCode` in `app.config.ts`.
- [ ] `npm run typecheck && npm run lint && npm run format:check && npm test`
- [ ] If the database changed: a new migration was added, no old one was edited, and there is a test
      from the previous version.
- [ ] If the backup shape changed: `BACKUP_VERSION` went up and old files still restore.
- [ ] `maestro test maestro/main-flow.yaml` passes on a release build.
- [ ] Install over the previous version and check that old data is still there.
- [ ] Released build has no internet permission: `sh scripts/inspect-apk.sh`.
- [ ] `sh scripts/scan-secrets.sh`

## On a real phone

- [ ] Reminder arrives after the last class, and still does after a restart.
- [ ] Haptics feel right, and absent feels different.
- [ ] Readable outdoors at normal brightness.
- [ ] TalkBack: mark a class, undo it, plan a day off.
- [ ] Largest font size: every button can be reached.
- [ ] Save a backup, clear the app's storage, restore the file.

## Google Play (paid, so not done)

A Play Console account has a one-time fee, and this project's budget is zero. New personal accounts must
also run a closed test before going public. Check the current rules first.
