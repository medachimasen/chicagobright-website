# ChicagoBright website

Public website for [ChicagoBright](https://www.chicagobright.com), maintained as a static GitHub Pages site.

## Updating ACT dates

1. Open the [schedule editor](https://www.chicagobright.com/schedule-editor.html) in a fresh tab. It reads the published schedule. The editor runs entirely in your browser. It has no special account access or publishing credentials.
2. Select a class, duplicate it or add one. To generate four weeks, choose a Monday, Tuesday or Saturday start and use **Fill four weeks**. Check start and end times, holiday skips and every meeting. The first date is the start of the class. The finder hides it on that day in Chicago.
3. Choose **Proposed** for inquiries. Enter only the city, public times and dates. Never put private venue names, student details or notes in this repository. Choose **Open** only after confirming the room, tuition and registration page. Check the linked page and form independently. They have their own content.
4. Select **Apply to draft** for each change. To stop listing a section, use **Remove from draft**. Changes remain in this tab until you publish. **Download JSON** saves a backup.
5. Select **Copy schedule**. In the [GitHub editor](https://github.com/medachimasen/chicagobright-website/edit/main/act-schedule.json) sign in with repository write access. Replace the full file with the copied text. Review the diff and commit to main. If someone else has updated the file, reload the schedule editor and reapply your changes first.
6. After Pages deploys, refresh the [class finder](https://www.chicagobright.com/act-classes.html) and check the changed dates, inquiry or registration link and calendar download.

The finder reads `act-schedule.json` directly. No build or install is needed. All meeting dates use YYYY-MM-DD and times use Chicago time in 24-hour HH:MM format. Each class uses one time range. Conflicting meetings, invalid links, duplicate dates and extra fields in proposals fail validation. The legacy January registration page and promotion are specific to the original winter course.

Use `act-classes.html?city=Hinsdale` in a local campaign, replacing Hinsdale with the exact city name. Optional filters include `&slot=Sat%20AM` and `&test=2027-04-10`. Never include student information in campaign links.

