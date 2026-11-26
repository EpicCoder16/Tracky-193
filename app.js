const applications = [];

const applicationsBody = document.getElementById("applications-body");
const showFormButton = document.getElementById("show-form-button");
const applicationForm = document.getElementById("application-form");
const cancelButton = document.getElementById("cancel-button");
const companyInput = document.getElementById("company");
const roleInput = document.getElementById("role");
const linkInput = document.getElementById("internship-link");
const statusSelect = document.getElementById("status");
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
  const statusBadge = document.createElement("span");
  statusBadge.className = "status status-" + application.status.toLowerCase();
  statusBadge.textContent = application.status;
  statusCell.appendChild(statusBadge);

  const dateCell = document.createElement("td");
  dateCell.textContent = formatDate(application.dateAdded);

  row.appendChild(companyCell);
  row.appendChild(roleCell);
  row.appendChild(linkCell);
  row.appendChild(statusCell);
  row.appendChild(dateCell);

  return row;
}

function createEmptyMessageRow() {
  const row = document.createElement("tr");
  const messageCell = document.createElement("td");
  messageCell.colSpan = 5;
  messageCell.className = "empty-message";
  messageCell.textContent = "No applications yet. Your applications will show up here.";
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

function closeForm() {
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

  applications.push({
    company: company,
    role: role,
    link: link,
    status: status,
    dateAdded: getTodayDate()
  });

  renderApplications(applications);
  closeForm();
}

showFormButton.addEventListener("click", openForm);
cancelButton.addEventListener("click", closeForm);
applicationForm.addEventListener("submit", handleFormSubmit);

renderApplications(applications);
