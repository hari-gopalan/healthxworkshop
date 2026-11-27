# A Glimpse into the Future: Building Applications to Solve Everyday Problems

This is the static companion site for the 120-minute Health X 26 workshop. Open `index.html` in a browser to review it locally. Keep `styles.css`, `script.js` and `favicon.png` alongside it and include the `assets/` folder. There is no installation or build step. When a browser blocks clipboard access, the Copy button selects the text for manual copying.

For a local preview that also tests hosting under a project path, run `python3 -m http.server 8000 --bind 127.0.0.1` from a staging folder that contains the `health-x-26` folder, then open `http://127.0.0.1:8000/health-x-26/`. Stop the server with Ctrl+C when finished.

## Update workshop content

- Edit the sections directly in `index.html`. Keep `section-1` through `section-5` stable so existing links and navigation keep working.
- Update prompts inside their existing `pre` elements. Each Copy button uses its `data-copy` attribute to find the element with the matching ID. Keep each prompt in a single place and encode literal `<` and `&` as HTML entities when editing. The clipboard receives the decoded text.
- The prompt builder reads its labels and fields from `index.html` and assembles the result locally in `script.js`. Appearance and responsive layouts are in `styles.css`.
- The Activity 1 previews and downloads use `assets/mri-explainer-v1.html` and `assets/mri-explainer-v2.html`. To replace either example, update its file and test both controls. Edit the V2 upgrade prompt in the `v2-upgrade-prompt` block in `index.html`.
- The V3 preview uses the static files in `assets/mri-guide-v3/`. Keep its endpoint empty for this workshop. After editing the static demo, regenerate `assets/mri-guide-v3.zip` with the same folder and files. Edit the workshop prompt in the `v3-upgrade-prompt` block.
- Update the routes and resource lists in sections 3 and 5. Recheck links and access claims before changing the visible “Links last checked” date and its machine-readable `datetime`.

## Add Activity 2

Find `id="section-4"` in `index.html`. Each of the eight labeled rows has an `activity-2-` ID. Replace each “To be added” with the supplied material. For a supplied prompt, reuse an Activity 1 prompt block with a new unique `pre` ID and a matching `data-copy` value. Add an example or download link when its destination is ready. Remove the materials notice once all content has been added.

## Publish with GitHub Pages

1. Put the contents of this folder in the root of your chosen GitHub repository and commit them to the publishing branch. If using the branch’s `/docs` publishing option instead, put the files there together.
2. Open **Settings → Pages** in that repository. Set **Source** to **Deploy from a branch**, select the branch and its **/(root)** or **/docs** folder, and save.
3. When GitHub Pages reports deployment is complete, use the URL shown under **Settings → Pages**. A typical project URL is `https://USERNAME.github.io/REPOSITORY/`. Confirm that a participant link such as `#section-2` opens the intended section.
4. To update afterward, edit these same files, check them locally and push the changes to the publishing branch. When the deployment completes, reopen the live page and confirm the edited content.

See [GitHub’s publishing source guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
