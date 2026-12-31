# Setting up the results sheet

These steps connect a unit website to a Google Sheet. Once connected, the site records:

- the number of visits and visitors,
- each student's active study time on every topic,
- every quiz attempt.

You do this once. The same sheet can serve every unit.

The site works before you complete these steps. Until then, each student's progress is saved only on their own device, and no visitor count is shown.

## 1. Create the sheet and add the script

1. Sign in to Google with the account that should own the results, for example your university account.
2. Create a new Google Sheet and name it, for example, **NLP in Healthcare: Results**.
3. In the sheet, choose **Extensions → Apps Script**.
4. Delete the sample code, paste in the whole of **Code.gs**, and click **Save** (the disk icon).

## 2. Run the setup once

1. In the toolbar, choose the function **setup** from the drop-down list and click **Run**.
2. Google asks for permission. Click **Review permissions** and choose your account.
3. You may see "Google hasn't verified this app". This appears because the script is your own. Click **Advanced → Go to (project name)**, then **Allow**.
4. Return to the sheet. It now has five tabs: **Summary, Progress, QuizAttempts, Students, Visits**.

## 3. Publish the script as a web app

1. In Apps Script, click **Deploy → New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Set **Execute as: Me**.
4. Set **Who has access: Anyone**. The websites need this to send results. Students cannot open or read the sheet.
5. Click **Deploy** and copy the **Web app URL**. It ends in `/exec`.

## 4. Connect each website

In each unit's GitHub repository:

1. Open **tracking.json** and click the pencil icon to edit it.
2. Paste the URL between the quotes after `"endpoint"`.
3. Change `"reviewKey"` to a word of your own (see `reviewKey` in the settings table below).
4. Commit the change.

```json
{
  "endpoint": "https://script.google.com/macros/s/AKfycb.../exec",
  "unitId": "unit1",
  "unitName": "Unit 1: Introduction to NLP in Healthcare",
  "sectionWord": "topic",
  "requireStudentDetails": true,
  "questionsPerQuiz": 5,
  "passMark": 70,
  "minReadSeconds": 90,
  "lockSections": true,
  "idleSeconds": 90,
  "reviewKey": "change-this-key"
}
```

This example is this site's own **tracking.json** (`unit1`), with only the address filled in. In the Unit 2 repository, paste the **same URL** into its tracking.json but leave its own `unitId` and `unitName` unchanged, so the results of each unit stay apart in the sheet.

## 5. Test it

1. Open the website in a private browser window.
2. Sign in as a test student and read the first topic in Brief or In-depth view for a couple of minutes.
3. Take the quiz, then close the tab.
4. Within a minute or so, the **Progress**, **QuizAttempts** and **Visits** tabs should show your test rows, and **Summary** should show one line for the test student. Delete the test rows when you are done.

## Settings in tracking.json

| Setting | Meaning |
|---|---|
| `endpoint` | The web app URL. Leave empty to keep progress on students' devices only. |
| `unitId` | A short, unique name for the unit, used in the sheet. |
| `unitName` | The name shown to students and stored in the sheet. |
| `sectionWord` | The word used for each part of the unit in student messages: `topic` in Unit 1, `section` in Unit 2. |
| `requireStudentDetails` | Ask for name and enrolment number on the first visit. |
| `questionsPerQuiz` | Questions per quiz attempt, drawn at random from the topic's question bank. |
| `passMark` | Percentage needed to pass. 70% with 5 questions means 4 correct. |
| `minReadSeconds` | Active reading time on a topic before its quiz opens (90 = 1.5 minutes). Set to 0 to allow the quiz at once. |
| `lockSections` | If true, each topic opens only after the previous topic's quiz is passed. |
| `idleSeconds` | The timer pauses after this many seconds with no scrolling, clicking or typing. |
| `reviewKey` | Opening the site with `?review=yourkey` at the end of the address unlocks every topic and records nothing. Useful for teachers checking content. |

## 6. Reading the results

| Tab | Contents |
|---|---|
| **Summary** | One row per student per unit: total study time in minutes, quizzes passed, and sections or topics studied. It updates automatically. |
| **Progress** | One row per student per topic: time spent, quiz attempts, best score, whether passed, and when. Use **Data → Create a filter** to sort or filter by unit, student or topic. |
| **QuizAttempts** | Every attempt, with score, percentage, attempt number and time taken. |
| **Students** | Everyone who has registered, with the units they have used. |
| **Visits** | Every visit. The visit and visitor counts shown on the site are kept by the script itself. |

## Updating the script later

If you change **Code.gs**, publish the change without changing the URL:

1. Choose **Deploy → Manage deployments**.
2. Click the pencil icon.
3. Under **Version**, choose **New version**.
4. Click **Deploy**.

## Please note

- **Tell students what is recorded.** The sign-in screen states that their name, enrolment number, study time and quiz results are shared with the course teacher. Follow your institution's policy on student data.
- **Time is active time.** It is counted only while the page is open, in use, and showing a topic in Brief or In-depth view. It is sent to the sheet about every 30 seconds and when the page is closed.
- **Topic unlocking is stored on the student's device.** A student who changes device or clears the browser's data must pass the quizzes again on that device to reopen topics. Their earlier attempts remain in the sheet.
- **This is not secure exam software.** The web app address is public, so a determined user could send false entries, and the review key is visible to anyone who reads `tracking.json`. Use the quizzes for learning and progress monitoring, not for high-stakes assessment.
