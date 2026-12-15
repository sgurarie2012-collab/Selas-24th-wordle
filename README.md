# Sela's 24th Birthday Wordle

A mobile-friendly, classic dark Wordle-style party game for five bar stops:

1. Flying Iguana
2. Angie's
3. Upstairs Lounge
4. The Grande
5. Pete's

## What is included
- Flexible answer lengths and custom clues
- Teams create their own names on the opening screen (one phone per team)\n- Leaderboard
- Six guesses per puzzle
- Green / yellow / gray letter feedback
- Incorrect-guess penalties
- Host dashboard (default event PIN: `2424`)
- Host-controlled stop unlocks

## Important: local vs. shared play
The included starter app currently stores team names, scores, puzzles, and progress in the browser's local storage. Each team should use one phone and enter its team name on that phone. That means it is useful for testing on one device, but **scores and progress do not automatically sync between different phones yet**.

The `supabase/schema.sql` file is an optional database foundation for shared play. The app is not yet wired to Supabase. Do not announce a shared-play QR code until the database integration has been completed and tested.

## Add the files to your GitHub repository from iPhone
1. Download and unzip `selas-24th-wordle-files.zip`.
2. Open your repository in Safari: https://github.com/sgurarie2012-collab/Selas-24th-wordle
3. If GitHub opens a mobile page, use the browser's **Request Desktop Website** option if needed.
4. Open the repository's file list. Use **Add file → Upload files**.
5. Upload `index.html`, `app.js`, `styles.css`, and `README.md` to the repository root.
6. Create a folder named `supabase` if needed, then upload `schema.sql` inside it.
7. Commit the changes.

## Preview locally / deploy
For a quick public preview, deploy the repository with Netlify or another static host. The site entry point is `index.html`. `netlify.toml` is included.

## Change the host PIN
Open `app.js` and change:
```js
const HOST_PIN = "2424";
```

## Before party night
- Replace the sample answers and clues in the host dashboard.
- Add the actual team names.
- Unlock each stop as the group arrives.
- Test every puzzle on a phone.
- For true multi-phone live scoring, complete Supabase integration before the event.
