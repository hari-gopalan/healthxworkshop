# MRI self-scheduling (demo)

A static, patient-facing learning prototype for booking an MRI appointment online and getting ready for the scan:

1. **Find your referral**: requisition number plus date of birth, or last name (first name optional) plus date of birth. Or try a demo upload.
2. **Choose a time**: real calendar dates with fictional availability (available / limited / unavailable in grey / not bookable), and time slots as pill buttons.
3. **Pre-screen form**: 13 MRI safety questions, a care-team note box on some "Yes" answers, and a final comments box. Sending it confirms the booking, and a pop-up shows instructions being prepared.
4. **Get ready**: booking confirmation, exam-specific instructions shaped by the answers, a call-back confirmation when answers need a conversation, a checklist and FAQs. **Change date or time** reopens the calendar without the form. Searching again with the same details in the same session opens the existing booking.
5. **Question guide**: a rule-based FAQ helper in the bottom-right corner.

> **Learning prototype: clinical review required before patient use.**
> All patients, providers, locations and availability are fictional. Bookings and uploads are simulated, live only in memory and **reset on reload**. Nothing is sent, stored or charged. There is no backend, account system or analytics.

## Try it

| Search with | Date of birth | Result |
|---|---|---|
| Requisition `DEMO-024` | 1985-03-14 | Alex Morgan, MRI lumbar spine (Dr. Taylor Chen) |
| Requisition `DEMO-031` | 1972-07-02 | Jordan Lee, MRI brain |
| Last name `Rivera` | 1990-11-23 | Sam Rivera, MRI right knee |
| Last name `Nguyen` | 1968-05-30 | Casey Nguyen, MRI left shoulder |
| Requisition `DEMO-063` | 1979-09-08 | MRI pelvis: **can't be booked online, so the patient is asked to call** |
| Last name `Okafor` | 1995-01-17 | No body region on the referral, so the patient is asked to call |

The same details appear under "Demo details to try" on the first screen. The small grey **Load demo patient information** button under the requisition field fills in `DEMO-024` and its date of birth.

**Search rules**
- Date of birth is always required. It uses the browser's native date field, which has a drop-down calendar.
- Entering a requisition number hides the name fields; the patient only confirms their date of birth.
- Without a requisition number, last name is required and first name is optional. Matching ignores case and accents.
- A wrong combination always shows the same "couldn't find a referral" message, so the page never reveals whether a requisition number exists.

**Demo upload:** "Or upload a requisition" opens a file picker. The app reads only the file name and size shown by the browser. It never opens, sends or saves the file, and it doesn't pretend to read it. It offers a clearly labelled sample referral instead.

## Run locally

No build step and no dependencies.

- **Quickest:** open `index.html` in a browser. Classic scripts are used, so this works from `file://`.
- **Local server** (closest to GitHub Pages):
  ```sh
  cd mri-explained
  python3 -m http.server 8000
  # open http://localhost:8000
  ```

## Publish on GitHub Pages

1. Create a GitHub repository and add these files at the repository root (`index.html` at the top level).
2. Commit and push to `main`.
3. On GitHub, go to **Settings → Pages → Build and deployment**, set **Source** to *Deploy from a branch*, then choose `main` and `/ (root)`. Save.
4. After a minute the site is live at `https://<user>.github.io/<repo>/`.

All paths are relative and every asset is local. `index.html` includes `<meta name="robots" content="noindex">` to discourage indexing a demo. Remove it if you want the site indexed.

## Project structure

```
index.html              Page structure for all screens, the details dialog and the question guide
css/styles.css          Design tokens, layout, responsive and reduced-motion rules
js/data.js              ALL editable content (see below)
js/util.js              HTML escaping, date/time formatting
js/app.js               Booking flow: search, demo upload, calendar, confirmation
js/question-guide.js    Rule-based FAQ helper with feedback
js/ai-integration.js    Optional AI hook, disabled by default
assets/                 Favicon
```

## Editing the content (`js/data.js`)

| Key | What it controls |
|---|---|
| `site` | App name, fictional location, the phone wording shown when a scan can't be booked online, notices. |
| `referrals` | Fictional referrals. `dob` (YYYY-MM-DD), `patientLastName` and `id` are used for search. `modality` and `bodyRegion` decide whether online booking is offered. |
| `uploadSample` | The labelled sample referral offered after a demo upload. |
| `protocols`, `protocolRules` | **Never shown to patients.** A rule matches when the modality is equal and the lower-cased `bodyRegion` is in `regions`. With a match, online booking is offered and the linked preparation text is used. Without one, the patient sees "Please call us to book this scan". |
| `availability` | Booking window (`leadDays`, `horizonDays`), closed weekdays, closures, fixed times per date (`dateOverrides`), and the slot template. Other dates get deterministic fictional availability. |
| `preparation` | Exam instructions in four groups (before the day, on the day, during, after). A body-region entry `extends` the general set and appends items through `add`. Content is adapted from [RadiologyInfo.org](https://www.radiologyinfo.org/en/info/how-to-prepare-for-mri-exam) and assumes scans **without contrast**. |
| `screeningSections`, `screening` | The pre-screen form, adapted from items common to hospital MRI screening forms and grouped into sections. "Yes" or "Not sure" adds the entry's `instruction` and `checklist` item. With `details`, a "Yes" answer opens a free-text box for a note to the care team. `urgent: true` items appear under "One of our team will call you", next to the patient's `mobilePhone` from their referral (fictional 555-01xx numbers). The "preparing your instructions" step is a timed animation; nothing is generated or sent. |
| `checklist` | Base "Before your visit" items. |
| `faqs` | FAQ entries. `keywords` drive question-guide matching; `suggested: true` shows the entry as a quick-question chip. |

### How the question guide matches

The question is lower-cased and split into words, with stop-words removed and a simple plural strip. Each FAQ scores one point per keyword found, and the highest score wins. With no hits, the guide says it couldn't find an answer and points the patient to their MRI team. Answers are labelled **"From this site's FAQ"** and name the question they come from. Thumbs-up and thumbs-down feedback (with a reason and optional comment) is acknowledged on screen. In this demo it is not sent or stored anywhere.

## Optional AI integration point

`js/ai-integration.js` is **disabled** (`enabled: false`). Nothing is connected or simulated. If you enable it later, never put an API key in this static site: point `endpoint` at your own server-side proxy, label AI answers clearly, and get clinical and privacy review first.

## Accessibility notes

- Skip link, visible focus styles, and focus moves to each screen's heading. Form errors are listed in an alert, invalid fields are marked, and focus moves to the first one.
- Calendar: one Tab stop, arrow keys move by day or week, Home/End jump within the week, Page Up/Down change month, Enter/Space select. Every date has a full spoken label. Status is never shown by colour alone: limited dates have a dot, unavailable dates are struck through, and not-bookable dates are gray and unfilled.
- `prefers-reduced-motion` turns off animations. On phones the question-guide launcher shrinks to an icon, and space is reserved beneath the footer.

## Limitations

- Availability is generated, not real, and dates move relative to today's date.
- Session state is lost on reload by design.
- Instructions, safety questions and FAQs are adapted from public patient information for a fictional centre. They need clinical and MRI-safety review before real use, and an online questionnaire does not replace screening on the day.
- Date-of-birth matching is exact; a real service would need proper identity verification.
