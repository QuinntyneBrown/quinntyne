# Quinntyne Life OS

Quinntyne Life OS includes a local workspace under development, six static public sites and a separate HTML prototype. See the [journey tracker](docs/journeys.md) and [implementation backlog](docs/issues/README.md) for coverage.

## Run the workspace

Use Windows with Node.js 22.13 or later. Run `npm ci`, then `npm start` and open [Today](http://127.0.0.1:4280/today). The service binds to loopback. SQLite stores records in `~/.life-os/workspace.sqlite`. Some fields use Windows account protection. Other data, including task titles and calendar entries, is stored as plain text. Use a single-user computer and avoid sensitive data during development.

Run `npm start -- --read-only` to block API writes. Use Settings → Storage to stage and approve a local folder before registering repositories or attaching local videos.

Run `npm start -- --viewer` for a limited session with read access to Today and Calendar. The local bots retrieve matching passages from explicitly attached document text, video transcripts and image descriptions. They do not generate new prose or send messages. GitHub inspection reads publicly accessible metadata on request.

### Optional remote host

Remote hosting is disabled by default. To enroll, run `npm start -- --enroll` from an interactive terminal. Store the random password and add the TOTP secret to an authenticator. The local OS keyring holds the password hash and authenticator secret. Then start with `npm start -- --remote <interface-ipv4> <hostname> <certificate.pem> <private-key.pem>` using a trusted certificate for that hostname. Open the HTTPS hostname on port 4280. This replaces the loopback listener for that process. Stop the process and run plain `npm start` to return to local mode.

Settings → Storage creates encrypted backups under `~/.life-os/backups`. Restores require the same Windows account. Confirming restore replaces application records and requires revalidation of trusted folders. Credentials stay in the OS keyring.

Run `npx playwright install chromium` once, then `npm test` for the acceptance suite. Tests use isolated databases. Run `npm run build` to render the [six public sites](public-sites/README.md) locally.

See [implementation evidence and operating limits](docs/verification.md) for the local journeys, security boundaries and performance measurements.

## Explore the HTML prototype

The prototype runs offline in a browser. It uses sample data. Actions such as sending messages, accepting estimates, and publishing sites are simulated.

![Today in Life OS, showing the calendar, task list, and a photography collection awaiting review](docs/assets/life-os-today.png)

### Get started

[Download the ZIP](https://github.com/QuinntyneBrown/quinntyne/archive/refs/heads/main.zip) and extract it, or clone the repository with Git.

```sh
git clone https://github.com/QuinntyneBrown/quinntyne.git
cd quinntyne
```

Open one of these files in a browser. No build, server, or account is required.

| File | What you'll see |
| --- | --- |
| `docs/mocks/pages/today/default.html` | The starting point for exploring the workspace |
| `docs/mocks/index.html` | An inventory of pages, dialogs, and notifications |

## Explore the prototype

- **Plan a day.** Open **Today**, review the calendar, and select **Add task**.
- **Review a collection.** Open **Photography**, select **Northern light**, and choose a photograph. Use the arrow keys to move between frames.
- **Run a meeting.** Open **Meetings**, select **Weekly planning**, and follow the meeting through to saved minutes.

Press **Ctrl+K** on Windows or Linux, or **Command+K** on macOS, to search the workspace. Press **Esc** to dismiss a dialog. Press **T** outside a text field to switch between light and dark themes.

Use the toolbar at the bottom of a mock to switch states. To review a screen without the toolbar, append `?chrome=0` to its URL.

## Contribute

The [mock guide](docs/mocks/README.md) documents the sample data, walkthroughs, and coverage for 39 pages, 63 dialogs, and 39 notification groups.

1. Edit the relevant HTML under [docs/mocks](docs/mocks/) and shared styles under [assets](docs/mocks/assets/).
2. Update the [manifest](docs/mocks/manifest.json) when adding a screen or state.
3. From the repository root, use Python 3 to regenerate the gallery and check the HTML, links, and state coverage.

```sh
python .agents/skills/writing-html-mocks/scripts/check_mocks.py docs/mocks --write
```

Review your changes at phone, tablet, and desktop widths in both themes. Include the affected screen names and screenshots in your pull request.

## License and credits

This project is licensed under the [MIT License](LICENSE). It started from [Bozza](https://github.com/QuinntyneBrown/bozza). See the [asset notes](docs/mocks/README.md#scope-and-open-questions) for photography sources and font and icon licenses.
