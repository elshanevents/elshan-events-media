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
