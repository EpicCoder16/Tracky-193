const applications = [];
let database;
let firestoreSdk;
let applicationsUserId = null;
/*
  accountVersion is set to 0 and is used to track account changes so old requests can't update the current dashboard.
*/
let accountVersion = 0;
let applicationsBusy = false;
let applicationsLoaded = false;
let editingApplicationId = null;

const applicationsTotal = document.getElementById("applications-total");
const applicationsBody = document.getElementById("applications-body");
const showFormButton = document.getElementById("show-form-button");
const applicationForm = document.getElementById("application-form");
const cancelButton = document.getElementById("cancel-button");
const companyInput = document.getElementById("company");
const roleInput = document.getElementById("role");
const linkInput = document.getElementById("internship-link");
const statusSelect = document.getElementById("status");
const formHeading = document.getElementById("form-heading");
const submitButton = document.getElementById("submit-button");
const applicationsMessage = document.getElementById("applications-message");
const applicationsError = document.getElementById("applications-error");
const retryLoadButton = document.getElementById("retry-load-button");
const formError = document.getElementById("form-error");

function formatDate(dateString) {
  const date = new Date(dateString + "T00:00:00");
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

function createRowButton(text, className, handleClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.disabled = applicationsBusy;
  button.className = className;
  button.textContent = text;
  button.addEventListener("click", handleClick);
  return button;
}

function createApplicationRow(application) {
  const row = document.createElement("tr");

  const companyCell = document.createElement("td");
  companyCell.textContent = application.company;

  const roleCell = document.createElement("td");
  roleCell.textContent = application.role;

  const linkCell = document.createElement("td");
  if (application.link && isValidLink(application.link)) {
    const applicationLink = document.createElement("a");
    applicationLink.href = application.link;
    applicationLink.textContent = "View posting";
    applicationLink.target = "_blank";
    applicationLink.rel = "noopener noreferrer";
    linkCell.appendChild(applicationLink);
  } else {
    linkCell.textContent = "—";
  }

  const statusCell = document.createElement("td");
  const rowStatusSelect = document.createElement("select");
  rowStatusSelect.className = "status status-" + application.status.toLowerCase();
  rowStatusSelect.setAttribute("aria-label", "Status for " + application.company + " - " + application.role);
  Array.from(statusSelect.options).forEach(function (statusOption) {
    rowStatusSelect.appendChild(statusOption.cloneNode(true));
  });
  rowStatusSelect.value = application.status;
  rowStatusSelect.disabled = applicationsBusy;
  rowStatusSelect.addEventListener("change", function () {
    const status = rowStatusSelect.value;
    /*
      Shows the status as whatever is saved until the Firestore update works.
    */
    rowStatusSelect.value = application.status;
    updateApplicationStatus(application, status);
  });
  statusCell.appendChild(rowStatusSelect);

  const dateCell = document.createElement("td");
  dateCell.textContent = formatDate(application.dateAdded);

  const actionsCell = document.createElement("td");
  const actions = document.createElement("div");
  actions.className = "row-actions";

  const editButton = createRowButton("Edit", "secondary-button", function () {
    editApplication(application.id);
  });
  const deleteButton = createRowButton("Delete", "secondary-button delete-button", function () {
    deleteApplication(application.id);
  });

  actions.append(editButton, deleteButton);
  actionsCell.appendChild(actions);

  row.append(companyCell, roleCell, linkCell, statusCell, dateCell, actionsCell);

  return row;
}

function createEmptyMessageRow() {
  const row = document.createElement("tr");
  const messageCell = document.createElement("td");
  messageCell.colSpan = 6;
  messageCell.className = "empty-message";
  row.appendChild(messageCell);
  return row;
}

function renderApplications(applications) {
  applicationsTotal.textContent = "Total: " + applications.length;
  applicationsTotal.hidden = !applicationsLoaded;
  applicationsBody.replaceChildren();

  if (applications.length === 0) {
    applicationsBody.appendChild(createEmptyMessageRow());
    return;
  }

  applications.forEach(function (application) {
    applicationsBody.appendChild(createApplicationRow(application));
  });
}

function getTodayDate() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return today.getFullYear() + "-" + month + "-" + day;
}

function isValidLink(link) {
  if (link === "") {
    return true;
  }

  try {
    const parsedLink = new URL(link);
    return parsedLink.protocol === "http:" || parsedLink.protocol === "https:";
  } catch (error) {
    return false;
  }
}

function showFormError(message, field) {
  formError.textContent = message;
  field.focus();
}

function openForm() {
  applicationForm.hidden = false;
  showFormButton.hidden = true;
  formError.textContent = "";
  companyInput.focus();
}

function editApplication(applicationId) {
  const application = applications.find(function (application) {
    return application.id === applicationId;
  });

  editingApplicationId = application.id;
  companyInput.value = application.company;
  roleInput.value = application.role;
  linkInput.value = application.link;
  statusSelect.value = application.status;
  formHeading.textContent = "Edit application";
  submitButton.textContent = "Save changes";
  openForm();
}

async function deleteApplication(applicationId) {
  if (applicationsBusy || !applicationsLoaded) return;
  const applicationIndex = applications.findIndex(function (application) {
    return application.id === applicationId;
  });
  const application = applications[applicationIndex];

  if (!window.confirm("Delete the application for " + application.role + " at " + application.company + "?")) {
    return;
  }

  const version = accountVersion;
  const reference = firestoreSdk.doc(database, "users", applicationsUserId, "applications", applicationId);
  setApplicationsBusy(true, "Deleting...");
  try {
    await firestoreSdk.deleteDoc(reference);
    if (version !== accountVersion) return;
    applications.splice(applicationIndex, 1);
    if (editingApplicationId === applicationId) closeForm();
  } catch (error) {
    if (version === accountVersion) applicationsError.textContent = "Could not delete. Try again.";
  } finally {
    if (version === accountVersion) setApplicationsBusy(false);
  }
}

function closeForm() {
  editingApplicationId = null;
  formHeading.textContent = "Add application";
  submitButton.textContent = "Save application";
  applicationForm.reset();
  formError.textContent = "";
  applicationForm.hidden = true;
  showFormButton.hidden = false;
}

async function handleFormSubmit(event) {
  event.preventDefault();
  if (applicationsBusy || !applicationsLoaded) return;

  const company = companyInput.value.trim();
  const role = roleInput.value.trim();
  const link = linkInput.value.trim();
  const status = statusSelect.value;

  if (company === "") {
    showFormError("Enter a company name.", companyInput);
    return;
  }

  if (role === "") {
    showFormError("Enter a role.", roleInput);
    return;
  }

  if (!isValidLink(link)) {
    showFormError("Enter a full link", linkInput);
    return;
  }

  const version = accountVersion;
  const applicationId = editingApplicationId;
  const data = { company: company, role: role, link: link, status: status };
  const collection = firestoreSdk.collection(database, "users", applicationsUserId, "applications");
  const reference = applicationId === null
    ? firestoreSdk.doc(collection)
    : firestoreSdk.doc(collection, applicationId);

  setApplicationsBusy(true, "Saving...");
  try {
    if (applicationId === null) {
      data.dateAdded = getTodayDate();
      await firestoreSdk.setDoc(reference, data);
    } else {
      /*
        This line updated the edited fields, leaving the date added the same.
      */
      await firestoreSdk.updateDoc(reference, data);
    }
    if (version !== accountVersion) return;
    if (applicationId === null) {
      applications.push({ ...data, id: reference.id });
    } else {
      const application = applications.find(function (application) {
        return application.id === applicationId;
      });
      application.company = company;
      application.role = role;
      application.link = link;
      application.status = status;
    }
    closeForm();
  } catch (error) {
    if (version === accountVersion) applicationsError.textContent = "Could not save. Try again.";
  } finally {
    if (version === accountVersion) setApplicationsBusy(false);
  }
}

showFormButton.addEventListener("click", openForm);
cancelButton.addEventListener("click", closeForm);
applicationForm.addEventListener("submit", handleFormSubmit);

renderApplications(applications);

export function configureFirestore(firebaseApp, sdk) {
  firestoreSdk = sdk;
  database = sdk.getFirestore(firebaseApp);
}

function setApplicationsBusy(busy, message = "") {
  applicationsBusy = busy;
  applicationsMessage.textContent = message;
  if (busy) applicationsError.textContent = "";
  showFormButton.disabled = busy || !applicationsLoaded;
  retryLoadButton.disabled = busy;
  Array.from(applicationForm.elements).forEach(function (element) {
    element.disabled = busy;
  });
  if (applicationsLoaded) renderApplications(applications);
}

export function resetApplications() {
  accountVersion += 1;
  applicationsUserId = null;
  applicationsLoaded = false;
  applications.length = 0;
  applicationsTotal.hidden = true;
  closeForm();
  applicationsBody.replaceChildren();
  applicationsError.textContent = "";
  retryLoadButton.hidden = true;
  setApplicationsBusy(false);
}

export async function loadApplications(userId) {
  resetApplications();
  applicationsUserId = userId;
  const version = accountVersion;
  setApplicationsBusy(true, "Loading applications...");
  try {
    const collection = firestoreSdk.collection(database, "users", userId, "applications");
    const snapshot = await firestoreSdk.getDocsFromServer(collection);
    if (version !== accountVersion) return;
    snapshot.forEach(function (document) {
      applications.push({ ...document.data(), id: document.id });
    });
    applicationsLoaded = true;
  } catch (error) {
    if (version === accountVersion) {
      applicationsError.textContent = "Could not load applications. Try again.";
      retryLoadButton.hidden = false;
    }
  } finally {
    if (version === accountVersion) setApplicationsBusy(false);
  }
}

async function updateApplicationStatus(application, status) {
  if (applicationsBusy || !applicationsLoaded) return;
  const version = accountVersion;
  const reference = firestoreSdk.doc(database, "users", applicationsUserId, "applications", application.id);
  setApplicationsBusy(true, "Saving...");
  try {
    await firestoreSdk.updateDoc(reference, { status: status });
    if (version !== accountVersion) return;
    application.status = status;
    if (editingApplicationId === application.id) statusSelect.value = status;
  } catch (error) {
    if (version === accountVersion) applicationsError.textContent = "Could not save status. Try again.";
  } finally {
    if (version === accountVersion) setApplicationsBusy(false);
  }
}

retryLoadButton.addEventListener("click", function () {
  if (applicationsUserId && !applicationsBusy) loadApplications(applicationsUserId);
});

const notesText = document.getElementById("notes-text");
const saveNotesButton = document.getElementById("save-notes-button");
const notesMessage = document.getElementById("notes-message");
const notesError = document.getElementById("notes-error");
const retryNotesButton = document.getElementById("retry-notes-button");
let notesUserId = null;
let notesVersion = 0;
let notesLoaded = false;
let notesSaving = false;

export function resetNotes() {
  notesVersion += 1;
  notesUserId = null;
  notesLoaded = false;
  notesSaving = false;
  notesText.value = "";
  notesText.disabled = true;
  saveNotesButton.disabled = true;
  notesMessage.textContent = "";
  notesError.textContent = "";
  retryNotesButton.hidden = true;
}

export async function loadNotes(userId) {
  resetNotes();
  notesUserId = userId;
  const version = notesVersion;
  notesMessage.textContent = "Loading notes...";
  try {
    const reference = firestoreSdk.doc(database, "users", userId, "notes", "notepad");
    const snapshot = await firestoreSdk.getDocFromServer(reference);
    if (version !== notesVersion) return;
    notesText.value = snapshot.exists() ? snapshot.data().text : "";
    notesLoaded = true;
    notesText.disabled = false;
    saveNotesButton.disabled = false;
  } catch (error) {
    if (version === notesVersion) {
      notesError.textContent = "Could not load notes. Try again.";
      retryNotesButton.hidden = false;
    }
  } finally {
    if (version === notesVersion) notesMessage.textContent = "";
  }
}

async function saveNotes() {
  if (!notesLoaded || notesSaving) return;
  const version = notesVersion;
  const text = notesText.value;
  const reference = firestoreSdk.doc(database, "users", notesUserId, "notes", "notepad");
  notesSaving = true;
  notesText.disabled = true;
  saveNotesButton.disabled = true;
  notesMessage.textContent = "Saving…";
  notesError.textContent = "";
  try {
    await firestoreSdk.setDoc(reference, { text: text });
    if (version !== notesVersion) return;
    notesMessage.textContent = "Saved";
  } catch (error) {
    if (version === notesVersion) {
      notesMessage.textContent = "";
      notesError.textContent = "Could not save notes. Try again.";
    }
  } finally {
    if (version === notesVersion) {
      notesSaving = false;
      notesText.disabled = false;
      saveNotesButton.disabled = false;
    }
  }
}

saveNotesButton.addEventListener("click", saveNotes);
notesText.addEventListener("input", function () {
  notesMessage.textContent = "";
});
retryNotesButton.addEventListener("click", function () {
  if (notesUserId) loadNotes(notesUserId);
});
