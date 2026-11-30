"use strict";

const byId = id => document.getElementById(id);
const slides = [...document.querySelectorAll(".slide")];
const chapters = ["Opening", "Species profile", "The first claim", "The second claim", "Classroom vote", "The reveal"];
const prompts = [
  "Which fact sounds more believable to you?",
  "Do you think snow leopards can communicate using their tails?",
  "What makes a scientific study trustworthy?",
  "Would you believe a fact just because it mentions a scientific study?"
];
const state = { slide: 0, votes: [0, 0], percentages: [0, 0], questions: 0, unlocked: false, fullscreen: false };
const last = slides.length - 1;

const dots = chapters.map((chapter, index) => {
  const dot = document.createElement("button");
  dot.type = "button";
  dot.setAttribute("aria-label", "Slide " + (index + 1) + ", " + chapter);
  dot.title = chapter;
  dot.addEventListener("click", () => showSlide(index));
  byId("dots").append(dot);
  return dot;
});

function showSlide(index, focusHeading = true) {
  if (index < 0 || index > last || (index === last && !state.unlocked)) return;
  state.slide = index;
  slides.forEach((slide, i) => { slide.hidden = i !== index; });
  slides[index].scrollTop = 0;
  dots.forEach((dot, i) => {
    if (i === index) dot.setAttribute("aria-current", "step");
    else dot.removeAttribute("aria-current");
    dot.disabled = i === last && !state.unlocked;
  });
  byId("number").textContent = String(index + 1).padStart(2, "0");
  byId("chapter").textContent = chapters[index];
  byId("progress").style.width = (index + 1) / slides.length * 100 + "%";
  byId("prev").disabled = index === 0;
  byId("next").disabled = index === last || (index === last - 1 && !state.unlocked);
  if (focusHeading) byId("title" + index).focus({ preventScroll: true });
}

function updateVotes() {
  const total = state.votes[0] + state.votes[1];
  state.percentages = state.votes.map(count => total ? count * 100 / total : 0);
  state.votes.forEach((count, i) => {
    const percent = state.percentages[i].toLocaleString("en", { maximumFractionDigits: 1 }) + "%";
    byId("count" + i).textContent = count;
    byId("bar" + i).style.width = state.percentages[i] + "%";
    byId("pct" + i).textContent = percent;
    document.querySelector('[data-choice="' + i + '"][data-delta="-1"]').disabled = !count;
  });
  byId("total").textContent = "Total votes: " + total;
  byId("tally").textContent = total
    ? "Classroom results · Fact A: " + state.votes[0] + " · Fact B: " + state.votes[1] + " · " + byId("pct0").textContent + " selected the correct answer."
    : "Classroom results · No votes recorded.";
}

function revealQuestion() {
  if (state.questions >= prompts.length) return;
  const question = document.createElement("li");
  question.textContent = prompts[state.questions++];
  byId("questions").append(question);
  byId("question").disabled = state.questions === prompts.length;
  byId("question").textContent = state.questions === prompts.length ? "All questions shown" : "Show next question";
}

function restart() {
  state.votes = [0, 0];
  state.questions = 0;
  state.unlocked = false;
  byId("questions").replaceChildren();
  byId("question").disabled = false;
  byId("question").textContent = "Show next question";
  document.querySelector("details").open = false;
  updateVotes();
  showSlide(0);
}

function syncFullscreen() {
  state.fullscreen = Boolean(document.fullscreenElement);
  byId("fullscreen").querySelector("span").textContent = state.fullscreen ? "Exit fullscreen" : "Fullscreen";
  byId("fullscreen").setAttribute("aria-pressed", String(state.fullscreen));
}

let noticeTimer;
async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    byId("status").hidden = false;
    byId("status").textContent = "Fullscreen is unavailable here. Use your browser’s fullscreen control.";
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { byId("status").hidden = true; }, 5500);
  }
  syncFullscreen();
}

document.querySelectorAll("[data-delta]").forEach(button => {
  button.addEventListener("click", () => {
    const choice = Number(button.dataset.choice);
    state.votes[choice] = Math.max(0, state.votes[choice] + Number(button.dataset.delta));
    updateVotes();
  });
});
byId("begin").addEventListener("click", () => showSlide(1));
byId("prev").addEventListener("click", () => showSlide(state.slide - 1));
byId("next").addEventListener("click", () => showSlide(state.slide + 1));
byId("reveal").addEventListener("click", () => { state.unlocked = true; showSlide(last); });
byId("restart").addEventListener("click", restart);
byId("question").addEventListener("click", revealQuestion);
byId("reset").addEventListener("click", () => {
  if (window.confirm("Reset both classroom vote counts to zero?")) {
    state.votes = [0, 0];
    updateVotes();
  }
});
byId("fullscreen").addEventListener("click", toggleFullscreen);
document.addEventListener("fullscreenchange", syncFullscreen);
document.addEventListener("keydown", event => {
  if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
  if (event.target.closest("input, textarea, select, [contenteditable=true]")) return;
  if (event.key === " " && event.target.closest("button, summary, a")) return;
  switch (event.key.toLowerCase()) {
    case "arrowright": case " ": event.preventDefault(); showSlide(state.slide + 1); break;
    case "arrowleft": event.preventDefault(); showSlide(state.slide - 1); break;
    case "home": event.preventDefault(); showSlide(0); break;
    case "f": event.preventDefault(); if (!event.repeat) toggleFullscreen(); break;
    case "escape": if (document.fullscreenElement) toggleFullscreen(); break;
  }
});
updateVotes();
syncFullscreen();
showSlide(0, false);
