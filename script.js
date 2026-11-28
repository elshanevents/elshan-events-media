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

const form = document.querySelector("#enquiry-form");
const status = document.querySelector("#form-status");

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = form.querySelector('button[type="submit"]');
  const values = new FormData(form);
  submitButton.disabled = true;
  submitButton.textContent = "Sending...";
  status.textContent = "Sending your enquiry securely...";

  const enquiry = {
    name: String(values.get("name") || "").trim(),
    email: String(values.get("email") || "").trim(),
    phone: String(values.get("phone") || "").trim(),
    service: String(values.get("service") || "").trim(),
    message: String(values.get("message") || "").trim() || null
  };

  const { error } = await supabase.from("enquiries").insert(enquiry);
  if (error) {
    console.error("Enquiry submission failed:", error);
    status.textContent = "We couldn't send your enquiry just now. Please try again or contact us directly.";
    submitButton.disabled = false;
    submitButton.textContent = "Send Enquiry ↗";
    return;
  }

  form.reset();
  status.textContent = "Thank you! Your enquiry has been received. Our team will contact you soon.";
  submitButton.disabled = false;
  submitButton.textContent = "Send Enquiry ↗";
});
