const applications = [];
let nextApplicationId = 1;
let editingApplicationId = null;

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
const formError = document.getElementById("form-error");

function formatDate(dateString) {
  const date = new Date(dateString + "T00:00:00");
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

function createApplicationRow(application) {
  const row = document.createElement("tr");

  const companyCell = document.createElement("td");
  companyCell.textContent = application.company;

  const roleCell = document.createElement("td");
  roleCell.textContent = application.role;

  const linkCell = document.createElement("td");
  if (application.link) {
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
    const option = document.createElement("option");
    option.value = statusOption.value;
    option.textContent = statusOption.textContent;
    rowStatusSelect.appendChild(option);
  });
  rowStatusSelect.value = application.status;
  rowStatusSelect.addEventListener("change", function () {
    application.status = rowStatusSelect.value;
    if (editingApplicationId === application.id) {
      statusSelect.value = application.status;
    }
    renderApplications(applications);
  });
  statusCell.appendChild(rowStatusSelect);

  const dateCell = document.createElement("td");
  dateCell.textContent = formatDate(application.dateAdded);

  const actionsCell = document.createElement("td");
  const actions = document.createElement("div");
  actions.className = "row-actions";

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.className = "secondary-button";
  editButton.textContent = "Edit";
  editButton.addEventListener("click", function () {
    editApplication(application.id);
  });

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "secondary-button delete-button";
  deleteButton.textContent = "Delete";
  deleteButton.addEventListener("click", function () {
    deleteApplication(application.id);
  });

  actions.appendChild(editButton);
  actions.appendChild(deleteButton);
  actionsCell.appendChild(actions);

  row.appendChild(companyCell);
  row.appendChild(roleCell);
  row.appendChild(linkCell);
  row.appendChild(statusCell);
  row.appendChild(dateCell);
  row.appendChild(actionsCell);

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

function deleteApplication(applicationId) {
  const applicationIndex = applications.findIndex(function (application) {
    return application.id === applicationId;
  });
  const application = applications[applicationIndex];

  if (!window.confirm("Delete the application for " + application.role + " at " + application.company + "?")) {
    return;
  }

  applications.splice(applicationIndex, 1);
  if (editingApplicationId === applicationId) {
    closeForm();
  }
  renderApplications(applications);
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

function handleFormSubmit(event) {
  event.preventDefault();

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
    showFormError("Enter a full link starting with http:// or https://.", linkInput);
    return;
  }

  if (editingApplicationId === null) {
    applications.push({
      id: nextApplicationId,
      company: company,
      role: role,
      link: link,
      status: status,
      dateAdded: getTodayDate()
    });
    nextApplicationId += 1;
  } else {
    const application = applications.find(function (application) {
      return application.id === editingApplicationId;
    });
    application.company = company;
    application.role = role;
    application.link = link;
    application.status = status;
  }

  renderApplications(applications);
  closeForm();
}

showFormButton.addEventListener("click", openForm);
cancelButton.addEventListener("click", closeForm);
applicationForm.addEventListener("submit", handleFormSubmit);

renderApplications(applications);

export function resetApplications() {
  applications.length = 0;
  nextApplicationId = 1;
  closeForm();
  renderApplications(applications);
}
