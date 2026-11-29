import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://fzjbinygaoutnoflqhil.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_mDriyhrXvHib-dDlH9lKHQ_g3meTBun";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".main-nav");

menuButton?.addEventListener("click", () => {
  const isOpen = navigation.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
});

navigation?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navigation.classList.remove("open");
    menuButton?.setAttribute("aria-expanded", "false");
  });
});

document.querySelector("#year").textContent = new Date().getFullYear();

async function loadTeam() {
  const grid = document.querySelector("#team-grid");
  if (!grid) return;
  const { data, error } = await supabase
    .from("team_members")
    .select("id, full_name, position, bio, image_url, display_order")
    .eq("is_published", true)
    .order("display_order", { ascending: true });
  if (error) {
    grid.innerHTML = '<p class="team-loading">Our team profiles will be available soon.</p>';
    console.error("Team profiles could not be loaded:", error);
    return;
  }
  grid.replaceChildren();
  if (!data.length) {
    grid.innerHTML = '<p class="team-loading">Our team profiles will be available soon.</p>';
    return;
  }
  data.forEach((member) => {
    const card = document.createElement("article");
    card.className = "team-card";
    const image = document.createElement("img");
    image.src = member.image_url || "logo.svg";
    image.alt = member.full_name ? member.full_name + " profile" : "Elshan Events and Media logo";
    image.loading = "lazy";
    const content = document.createElement("div");
    content.className = "team-card-content";
    if (member.full_name) {
      const name = document.createElement("h3");
      name.textContent = member.full_name;
      content.append(name);
    }
    const position = document.createElement("p");
    position.className = "team-position";
    position.textContent = member.position;
    const bio = document.createElement("p");
    bio.className = "team-bio";
    bio.textContent = member.bio || "Part of the team making every Elshan experience memorable.";
    content.append(position, bio);
    card.append(image, content);
    grid.append(card);
  });
}
loadTeam();

// Event budget calculator uses the published indicative starting prices.
const budgetRates = {
  "Catering Services": { rate: 800, unit: "guest" },
  "Cafeteria Services": { rate: 250, unit: "meal" },
  "Photography": { rate: 8000, unit: "package" },
  "Videography": { rate: 12000, unit: "package" },
  "Live Band": { rate: 20000, unit: "performance" },
  "MC Services": { rate: 5000, unit: "event" },
  "Event Decorations": { rate: 15000, unit: "setup" },
  "Graphic Design": { rate: 500, unit: "design" }
};
const budgetChecks = [...document.querySelectorAll("[data-budget-service]")];
const budgetTotal = document.querySelector("#budget-total");
const budgetSummary = document.querySelector("#budget-summary");
const budgetBreakdown = document.querySelector("#budget-breakdown");
const budgetUseButton = document.querySelector("#budget-use-estimate");
const money = amount => new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 }).format(amount);
let latestBudgetItems = [];
let latestBudgetTotal = 0;

function updateBudgetEstimate() {
  latestBudgetItems = budgetChecks.filter(check => check.checked).map(check => {
    const name = check.dataset.budgetService;
    const rate = budgetRates[name];
    const quantityInput = document.querySelector('[data-budget-quantity="' + name + '"]');
    const quantity = Math.max(1, Number(quantityInput?.value) || 1);
    if (quantityInput && Number(quantityInput.value) !== quantity) quantityInput.value = quantity;
    return { name, quantity, unit: rate.unit, rate: rate.rate, amount: rate.rate * quantity };
  });
  latestBudgetTotal = latestBudgetItems.reduce((sum, item) => sum + item.amount, 0);
  budgetTotal.textContent = "KSh " + money(latestBudgetTotal);
  budgetSummary.textContent = latestBudgetItems.length
    ? latestBudgetItems.length + " service" + (latestBudgetItems.length === 1 ? "" : "s") + " selected"
    : "Select one or more services to calculate your estimate.";
  budgetBreakdown.replaceChildren();
  latestBudgetItems.forEach(item => {
    const row = document.createElement("div");
    row.className = "budget-breakdown-row";
    const label = document.createElement("span");
    label.textContent = item.name + " · " + money(item.quantity) + " " + item.unit + (item.quantity === 1 ? "" : "s");
    const amount = document.createElement("strong");
    amount.textContent = "KSh " + money(item.amount);
    row.append(label, amount);
    budgetBreakdown.append(row);
  });
  budgetUseButton.disabled = !latestBudgetItems.length;
}
budgetChecks.forEach(check => {
  check.addEventListener("change", updateBudgetEstimate);
  const name = check.dataset.budgetService;
  document.querySelector('[data-budget-quantity="' + name + '"]')?.addEventListener("input", updateBudgetEstimate);
});
budgetUseButton?.addEventListener("click", () => {
  if (!latestBudgetItems.length) return;
  const enquiryForm = document.querySelector("#enquiry-form");
  const serviceSelect = enquiryForm?.elements.service;
  if (serviceSelect) {
    const selectedName = latestBudgetItems[0].name;
    serviceSelect.value = latestBudgetItems.length > 1
      ? "Multiple services"
      : (selectedName === "Catering Services" || selectedName === "Cafeteria Services"
        ? "Catering & Cafeteria"
        : selectedName === "Live Band" || selectedName === "MC Services"
          ? "Live Band & MC"
          : selectedName);
  }
  const catering = latestBudgetItems.find(item => item.name === "Catering Services");
  const cafeteria = latestBudgetItems.find(item => item.name === "Cafeteria Services");
  if (catering && enquiryForm?.elements.guest_count) enquiryForm.elements.guest_count.value = catering.quantity;
  const details = latestBudgetItems.map(item => item.name + ": " + item.quantity + " " + item.unit + " × KSh " + money(item.rate) + " = KSh " + money(item.amount)).join("\n");
  const messageField = enquiryForm?.elements.message;
  if (messageField) messageField.value = "Please prepare a formal quotation based on this estimated budget:\n" + details + "\nEstimated starting total: KSh " + money(latestBudgetTotal) + (cafeteria ? "\nCafeteria meals: " + cafeteria.quantity : "");
  enquiryForm?.scrollIntoView({ behavior: "smooth", block: "start" });
  if (messageField) messageField.focus({ preventScroll: true });
});
updateBudgetEstimate();

// Public event date availability checker. The database function exposes only a yes/no result.
const availabilityInput = document.querySelector("#availability-date");
const availabilityButton = document.querySelector("#check-availability");
const availabilityStatus = document.querySelector("#availability-status");
const useAvailableDate = document.querySelector("#use-available-date");
const eventDateField = document.querySelector('#enquiry-form [name="event_date"]');
const todayLocal = new Date();
const localDateString = [todayLocal.getFullYear(), String(todayLocal.getMonth()+1).padStart(2,"0"), String(todayLocal.getDate()).padStart(2,"0")].join("-");
if (availabilityInput) availabilityInput.min = localDateString;
let verifiedAvailableDate = null;
availabilityInput?.addEventListener("change", () => {
  verifiedAvailableDate = null;
  useAvailableDate.hidden = true;
  availabilityStatus.textContent = "Select Check date to verify this date.";
});
availabilityButton?.addEventListener("click", async () => {
  const selectedDate = availabilityInput.value;
  verifiedAvailableDate = null;
  useAvailableDate.hidden = true;
  if (!selectedDate) {
    availabilityStatus.textContent = "Please choose an event date first.";
    availabilityInput.focus();
    return;
  }
  if (selectedDate < localDateString) {
    availabilityStatus.textContent = "Please choose today or a future date.";
    return;
  }
  availabilityButton.disabled = true;
  availabilityButton.textContent = "Checking…";
  availabilityStatus.textContent = "Checking confirmed bookings and reserved dates…";
  try {
    const { data, error } = await supabase.rpc("check_event_date_available", { p_event_date: selectedDate });
    if (error) throw error;
    if (data === true) {
      verifiedAvailableDate = selectedDate;
      availabilityStatus.textContent = "This date currently appears available! Send an enquiry so our team can review and confirm it.";
      useAvailableDate.hidden = false;
    } else {
      availabilityStatus.textContent = "This date is currently unavailable or cannot be checked. Please choose another date or contact our team.";
    }
  } catch (error) {
    console.error("Date availability check failed:", error);
    availabilityStatus.textContent = "We couldn't check this date right now. Please contact our team to confirm availability.";
  } finally {
    availabilityButton.disabled = false;
    availabilityButton.textContent = "Check date ↗";
  }
});
useAvailableDate?.addEventListener("click", () => {
  if (!verifiedAvailableDate || !eventDateField) return;
  eventDateField.value = verifiedAvailableDate;
  eventDateField.scrollIntoView({ behavior: "smooth", block: "center" });
  eventDateField.focus({ preventScroll: true });
});

const form = document.querySelector("#enquiry-form");
const status = document.querySelector("#form-status");

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const submitButton = form.querySelector('button[type="submit"]');
  const values = new FormData(form);
  submitButton.disabled = true;
  submitButton.textContent = "Sending...";
  status.textContent = "Sending your enquiry securely...";

  const guestCountValue = String(values.get("guest_count") || "").trim();
  const enquiry = {
    name: String(values.get("name") || "").trim(),
    email: String(values.get("email") || "").trim(),
    phone: String(values.get("phone") || "").trim(),
    service: String(values.get("service") || "").trim(),
    event_date: String(values.get("event_date") || "").trim() || null,
    event_location: String(values.get("event_location") || "").trim() || null,
    guest_count: guestCountValue ? Number(guestCountValue) : null,
    message: String(values.get("message") || "").trim() || null
  };

  try {
    const { error } = await supabase.from("enquiries").insert(enquiry);
    if (error) throw error;

    form.reset();
    status.textContent = "Thank you! Your enquiry has been received. Our team will contact you soon.";
  } catch (error) {
    console.error("Enquiry submission failed:", error);
    status.textContent = "We couldn't send your enquiry just now. Please try again or contact us directly.";
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Send Enquiry ↗";
  }
});

 
// Personal event countdown. The selected date stays on this device and is not saved.
const countdownInput = document.querySelector("#countdown-date");
const countdownStart = document.querySelector("#start-countdown");
const countdownStatus = document.querySelector("#countdown-status");
const countdownClock = document.querySelector("#countdown-clock");
let countdownTarget = null;
let countdownInterval = null;
const countdownParts = {
  days: document.querySelector("#countdown-days"),
  hours: document.querySelector("#countdown-hours"),
  minutes: document.querySelector("#countdown-minutes"),
  seconds: document.querySelector("#countdown-seconds")
};
function updateEventCountdown() {
  if (!countdownTarget) return;
  const remaining = countdownTarget.getTime() - Date.now();
  if (remaining <= 0) {
    countdownParts.days.textContent = "00";
    countdownParts.hours.textContent = "00";
    countdownParts.minutes.textContent = "00";
    countdownParts.seconds.textContent = "00";
    countdownStatus.textContent = "It's time! Your special event day has arrived.";
    clearInterval(countdownInterval);
    countdownInterval = null;
    return;
  }
  const totalSeconds = Math.floor(remaining / 1000);
  countdownParts.days.textContent = String(Math.floor(totalSeconds / 86400)).padStart(2, "0");
  countdownParts.hours.textContent = String(Math.floor((totalSeconds % 86400) / 3600)).padStart(2, "0");
  countdownParts.minutes.textContent = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  countdownParts.seconds.textContent = String(totalSeconds % 60).padStart(2, "0");
  countdownStatus.textContent = "Your countdown is live. Every second brings the celebration closer!";
}
countdownStart?.addEventListener("click", () => {
  const selectedValue = countdownInput?.value;
  const target = selectedValue ? new Date(selectedValue) : null;
  if (!target || Number.isNaN(target.getTime())) {
    countdownStatus.textContent = "Please choose your event date and time first.";
    countdownInput?.focus();
    return;
  }
  if (target.getTime() <= Date.now()) {
    countdownStatus.textContent = "Please choose a future date and time.";
    countdownInput?.focus();
    return;
  }
  countdownTarget = target;
  countdownClock.hidden = false;
  if (countdownInterval) clearInterval(countdownInterval);
  updateEventCountdown();
  countdownInterval = setInterval(updateEventCountdown, 1000);
});
countdownInput?.addEventListener("change", () => {
  if (countdownInterval) clearInterval(countdownInterval);
  countdownInterval = null;
  countdownTarget = null;
  countdownClock.hidden = true;
  countdownStatus.textContent = "Select Start countdown to begin with your new event date.";
});
