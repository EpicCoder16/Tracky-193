import { firebaseConfig } from "./firebase-config.js";
import { resetApplications, configureFirestore, loadApplications, resetNotes, loadNotes } from "./app.js";

const authLoading = document.getElementById("auth-loading");
const authSection = document.getElementById("auth-section");
const dashboard = document.getElementById("dashboard");
const authForm = document.getElementById("auth-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("login-button");
const createAccountButton = document.getElementById("create-account-button");
const logoutButton = document.getElementById("logout-button");
const userEmail = document.getElementById("user-email");
const authError = document.getElementById("auth-error");
const logoutError = document.getElementById("logout-error");

let auth;
let authSdk;
let currentUserId = null;
let authRequestRunning = false;

function setAuthBusy(busy) {
  authRequestRunning = busy;
  loginButton.disabled = busy;
  createAccountButton.disabled = busy;
  logoutButton.disabled = busy;
}

function getAuthErrorMessage(error) {
  switch (error.code) {
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/missing-password":
      return "Enter your password.";
    case "auth/weak-password":
    case "auth/password-does-not-meet-requirements":
      return "Choose a stronger password that meets this project's password policy.";
    case "auth/email-already-in-use":
      return "An account already uses this email. Try logging in.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "The email or password is incorrect.";
    case "auth/user-disabled":
      return "This account has been disabled.";
    case "auth/too-many-requests":
      return "Too many attempts. Please try again later.";
    case "auth/network-request-failed":
      return "Could not connect. Check your internet connection and try again.";
    case "auth/operation-not-allowed":
      return "Enable Email/Password sign-in in the Firebase Console.";
    case "auth/invalid-api-key":
    case "auth/configuration-not-found":
    case "auth/unauthorized-domain":
      return "Check your Firebase web configuration and Authentication setup.";
    default:
      return "Authentication failed. Please try again.";
  }
}

function handleAuthStateChanged(user) {
  const userId = user ? user.uid : null;
  if (userId !== currentUserId || user === null) {
    resetApplications();
    resetNotes();
    if (user) {
      loadApplications(user.uid);
      loadNotes(user.uid);
    }
  }
  currentUserId = userId;
  passwordInput.value = "";
  authError.textContent = "";
  logoutError.textContent = "";
  userEmail.textContent = user ? user.email : "";
  dashboard.hidden = !user;
  authSection.hidden = Boolean(user);
  authLoading.hidden = true;
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  if (!auth || authRequestRunning) {
    return;
  }

  authError.textContent = "";
  emailInput.value = emailInput.value.trim();
  const email = emailInput.value;
  const password = passwordInput.value;
  const creatingAccount = event.submitter === createAccountButton;

  if (email === "" || !emailInput.validity.valid) {
    authError.textContent = "Enter a valid email address.";
    emailInput.focus();
    return;
  }
  if (password === "" || (creatingAccount && password.length < 6)) {
    authError.textContent = creatingAccount ? "Use a password with at least 6 characters." : "Enter your password.";
    passwordInput.focus();
    return;
  }

  setAuthBusy(true);
  try {
    if (creatingAccount) {
      await authSdk.createUserWithEmailAndPassword(auth, email, password);
    } else {
      await authSdk.signInWithEmailAndPassword(auth, email, password);
    }
    passwordInput.value = "";
  } catch (error) {
    authError.textContent = getAuthErrorMessage(error);
  } finally {
    setAuthBusy(false);
  }
}

async function handleLogout() {
  if (!auth || authRequestRunning) {
    return;
  }
  logoutError.textContent = "";
  setAuthBusy(true);
  try {
    await authSdk.signOut(auth);
  } catch (error) {
    logoutError.textContent = getAuthErrorMessage(error);
  } finally {
    setAuthBusy(false);
  }
}

async function initializeAuthentication() {
  try {
    if (firebaseConfig.apiKey.startsWith("PASTE_") || firebaseConfig.appId.startsWith("PASTE_")) {
      throw new Error("Paste your Firebase web app configuration into firebase-config.js, then refresh.");
    }
    const appSdk = await import("https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js");
    authSdk = await import("https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js");
    const firebaseApp = appSdk.initializeApp(firebaseConfig);
    const firestoreSdk = await import("https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js");
    configureFirestore(firebaseApp, firestoreSdk);
    auth = authSdk.getAuth(firebaseApp);
    authSdk.onAuthStateChanged(auth, handleAuthStateChanged);
    setAuthBusy(false);
  } catch (error) {
    authLoading.hidden = true;
    authSection.hidden = false;
    authError.textContent = error.message.startsWith("Paste your Firebase")
      ? error.message
      : "Could not start Firebase. Check firebase-config.js and your internet connection, then refresh.";
  }
}

authForm.addEventListener("submit", handleAuthSubmit);
logoutButton.addEventListener("click", handleLogout);
initializeAuthentication();
