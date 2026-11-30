# Tracky

Tracky is a web app for keeping track of internship applications and the next steps that are easy to forget.

## The Problem

When I apply to several internships, I end up with job links, application dates, and follow-up notes in different places. I want one place where I can see what I’ve applied to, where each application stands, and what I need to do next.

## How It Works

Users create an account or log in with their email and password. After signing in, Tracky loads their saved applications and notepad.

Users can add, edit, and delete applications, or change their status directly in the table. Each application includes a company, role, optional posting link, status, and automatic date added. A counter above the table shows the total number of applications.

The “My notes” panel saves one general notepad per account. Users must click "Save notes" to save whatever is in the notepad.

Firebase Authentication handles accounts. Cloud Firestore stores each user's applications and notes, and security rules prevent users from accessing another account's data.

![System diagram](Tracky%20flowchart.png)

## Tech Stack

- **Frontend:** HTML, CSS, and Vanilla JavaScript
- **Sign-in:** Firebase Authentication
- **Data storage:** Cloud Firestore
- **Version Control:** Git and Github
- **Local Development:** Python's built-in HTTP server

## How to Run Tracky

### What You Need

- Git
- Python
- A Firebase project with Email/Password authentication and Cloud Firestore enabled

### 1. Clone the repository

```bash
git clone https://github.com/EpicCoder16/Tracky-193.git
cd Tracky-193
```

### 2. Configure Firebase

To use your own Firebase project:

1. Open the Firebase Console and create or select a project.
2. Register a Web app from the project overview page.
3. Copy the web app's Firebase configuration.
4. Replace the configuration object in `firebase-config.js` with your project's values.
5. Under Authentication, enable the Email/Password sign-in provider.
7. Open Firestore Database and create the `(default)` database using Standard edition. Choose a location and start in Production mode.
8. In Firestore's Rules tab, replace the contents with the rules from `firestore.rules` and click Publish.

### 3. Start the local server

From the project folder, run:

```bash
python3 -m http.server 8000
```

On Windows, if `python3` is unavailable, use:

```bash
py -m http.server 8000
```

Open http://localhost:8000 in your browser. Do not open `index.html` directly.

To stop the server, press Ctrl+C in the terminal.

### 4. Try the app

Create an account with an email and password, then click Add application.

Example input:

| Field | Value |
| --- | --- |
| Company | IBM |
| Role | SWE Intern |
| Internship link | Leave blank |
| Status | Applied |

After saving, the table shows IBM, SWE Intern, Applied, and the current date. If this is the first application, the counter shows `Total: 1`.

Change the status to Interviewing and refresh the page. The application should still appear with the updated status.

In My notes, enter:

```text
Complete IBM OA by 12/17
Practice interview questions
```

Click Save notes. The message changes to Saved, and the text returns after refreshing or logging out and back in. Saving an empty notepad clears the previous text.

### Example dashboard
![dashboard](Trackydashboard.png)

## Roadmap

- [x] Build the application dashboard
- [x] Add applications with form validation and an automatic date
- [x] Edit and delete applications
- [x] Update application statuses from the table
- [x] Add account creation, login, and logout
- [x] Save and load applications with Cloud Firestore
- [x] Add a personal notepad saved to each account
- [x] Display the total application count
- [ ] Add sorting and filtering by status
- [ ] Add CSV export

## Demo

[Youtube Link](https://youtu.be/S4dNzmpan3Y)