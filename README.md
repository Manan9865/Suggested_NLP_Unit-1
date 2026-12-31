# Unit 1: Introduction to NLP in Healthcare

An interactive learning site for **Introduction to Natural Language Processing in Healthcare**, written for learners from the medical domain.

**Syllabus covered (the 12-step learning path)**
1. NLP in Healthcare (introduction)
2–5. **Basics of NLP:** text preprocessing, tokenization, stemming, lemmatization
6–8. **Key challenges in healthcare text:** medical jargon, abbreviations and acronyms, unstructured data
9–12. **Types of healthcare data:** EHRs, clinical notes, medical literature, patient-generated data

## What learners get

- **Guided learning path.** A *Start the learning path* button and **Prev / Next** buttons with a progress bar lead learners through the 12 steps in order. Each topic shows learning objectives, an estimated reading time and a "3 things to remember" summary.
- **One patient case through every topic.** A fictional discharge summary (Mr. R.K., community-acquired pneumonia with uncontrolled type 2 diabetes) appears in every topic's in-depth view. Learners see what each idea does to the same note: de-identifying it, tokenizing it, expanding its abbreviations, detecting negation, and placing it in the EHR. The full note opens from the **Patient case** button.
- **Zoom = depth.**
  - **One-liner:** a single sentence and the whole learning path.
  - **Brief:** objectives, a short explanation and the summary.
  - **In-depth:** full academic notes, clinical tables, the patient case and related topics.
- **Two ways to explore, switchable at the top right:**
  - 🌐 **Globe:** drag it in any direction, flip it upside down, spin it. The topic facing you is explained.
  - 🏥 **Hospital:** each topic is a room. The NLP Laboratory holds the basics, the Clinical Floor holds the challenges, and Records & Wards hold the data types. Click a room to enter it, drag to move around.
- **Pipeline Lab.** Run any clinical note, including the patient case, through a live teaching pipeline: sentence segmentation, tokenization, abbreviation expansion with context-based disambiguation, stop-word removal, Porter stemming vs lemmatization, and NegEx/ConText-style detection of negated, uncertain, hypothetical and family-history findings.
- **Light textbook theme** with a 🌙 dark-mode toggle. The learner's choices of theme and map are remembered on their device.
- **Works on phones, tablets and desktops.** On phones and on tablets held upright, the explanation sits in a bottom panel you can drag. Touch controls: drag, pinch, tap. Keyboard on desktop: `N`/`P` next/previous, `+`/`−` zoom, arrow keys rotate the globe, `F` flips it.
- Needs no build tools, frameworks or external libraries. It is plain HTML, CSS and JavaScript.

## Student progress, quizzes and visitor count

- **Sign-in.** On the first visit, students enter their name and enrolment number. The details are remembered on that device. If all the unit sites are published under the same GitHub account (the same `username.github.io` address), students sign in only once for all of them.
- **Topic quizzes.**
  - Every topic ends with a quiz of 5 questions, drawn at random from the bank in `topics.json` (the `quiz` field). The options are shuffled on each attempt.
  - By default, students need 70% (4 of 5) to pass and may retake as often as they like.
  - Each topic opens only after the previous topic's quiz is passed.
  - A quiz becomes available after 90 seconds of active reading on that topic.
- **Study time.** Active time is counted for each topic and pauses when the page is hidden or idle.
- **My progress** (the 👤 button) shows each student their time, attempts, best score and status for every topic.
- **Visitor count.** Once the results sheet is connected, the number of visits and visitors appears at the end of the contents list.

Results go to a Google Sheet that you own. Follow **TRACKING_SETUP.md** to connect it: about 10 minutes, once. All settings, including the pass mark and the reading time, are in **tracking.json**.

Teachers can open every topic without anything being recorded by adding `?review=yourkey` to the end of the site address, using the key set in `tracking.json`.

## Files (all at the top level — no folders)

```
index.html         Page layout
style.css          Light/dark themes and the phone/tablet layouts
app.js             Learning path, explanation panel, zoom levels, theme, data loading
globe.js           The 3D globe view
hospital.js        The hospital-map view (room layout lives here)
lab.js             Pipeline Lab logic (Porter stemmer, lemmatizer, NegEx-style rules)
progress.js        Student sign-in, study time, topic quizzes, topic locking, visitor count
topics.json        All teaching content: topics, objectives, summaries, quizzes, patient case, room names
lab.json           Pipeline Lab dictionaries: abbreviations, context rules, concepts, sample notes
tracking.json      Settings: results sheet address, pass mark, reading time, review key
icon.svg           App icon
manifest.json      Lets learners "Add to Home Screen" on phones
.nojekyll          Tells GitHub Pages to serve the files as-is (optional)
README.md          This guide
TRACKING_SETUP.md  How to connect the Google Sheet
```

## Publish on GitHub Pages

1. On GitHub, create a **public** repository, e.g. `nlp-healthcare-globe`.
2. Click **Add file → Upload files**, select **all the files above** together, drag them in, and click **Commit changes**. Every file should sit next to `index.html`, with no folders.
3. Open the repository's own **Settings** tab (in the row of tabs under the repository name) → **Pages**. Choose **Deploy from a branch → `main` → `/ (root)`** and click **Save**.
4. After a minute or two, the same page shows **"Your site is live at …"**. That's the link for learners:
   `https://<your-username>.github.io/<repo-name>/`

To update the site, upload a changed file with the same name and commit. GitHub replaces the old one.

## Editing the content

Everything learners read is in **`topics.json`**. On GitHub, open it, click ✏️, edit, and commit.

Each topic has these fields:

| Field | What it is |
|---|---|
| `id` | Short unique name of the topic, used by `related` and in the results sheet. Do not change it after students have started |
| `order` | Position on the learning path (1, 2, 3…) |
| `title`, `one` | Topic name and one-line summary |
| `minutes` | Estimated reading time |
| `objectives` | List of learning objectives |
| `brief` / `deep` | HTML for the Brief and In-depth views |
| `case` | HTML for the "Follow the patient case" box |
| `summary` | List of three key points |
| `room` | Hospital room `name`, `icon` and `hint` (the analogy) |
| `lat`, `lon` | Position on the globe |
| `cluster` | `core`, `basics`, `chal` or `data` |
| `related` | Other topic `id`s shown as chips |
| `lab` | `true` adds a Pipeline Lab button |
| `quiz` | The topic's quiz bank: each item has `q`, four `options`, `answer` (counting from 0) and `explain` |

The full patient note is under `patientCase` at the end of the file.

Styled boxes you can use in the HTML: `<div class="ex"><b class="t">Example</b>…</div>`, `<div class="key">…</div>`, `<div class="warn">…</div>`, and tables with `<table class="t">`.

**Check the JSON before committing.** A missing comma or quote stops the site from loading. Paste the file into any online JSON validator if you're unsure.

## Previewing on your own computer

Browsers block a page opened by double-clicking from loading its data files. Instead, run this in the folder:

```
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Notes for instructors

- The patient case is **fictional** and written for teaching. It is not treatment guidance.
- The Pipeline Lab is deliberately small and transparent. It is not a clinical tool. Extend its dictionaries in `lab.json`.
- Resources referred to: UMLS, SNOMED CT, MeSH, ICD-10/11, LOINC, RxNorm, HL7 FHIR, NegEx (Chapman et al., 2001), ConText (Harkema et al., 2009), Porter stemmer (Porter, 1980), BioBERT, ClinicalBERT, PubMedBERT, MIMIC-III/IV, the Joint Commission "Do Not Use" list, India's ABDM and EHR Standards (2016), and the DPDP Act 2023.
