const STORAGE_KEY = "lp-interactive-handout-progress-v1";
const nodes = Array.from(document.querySelectorAll(".node"));
const summary = document.querySelector("[data-summary]");
const progressCount = document.querySelector("#progress-count");
const progressBar = document.querySelector("#progress-bar");
const resetButton = document.querySelector("#reset-progress");
const topbar = document.querySelector(".topbar");

const responseText = {
  correct: "Correct. The next part is unlocked.",
  incorrect: "Not quite. Read the explanation, then continue to the next part."
};

function getProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? new Set(saved) : new Set();
  } catch {
    return new Set();
  }
}

function saveProgress(progress) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(progress)));
}

function updateLocks(progress) {
  nodes.forEach((node, index) => {
    const nodeId = node.dataset.node;
    const previousDone = index === 0 || progress.has(String(index));
    node.classList.toggle("locked", !previousDone);
    node.classList.toggle("answered", progress.has(nodeId));
  });

  if (summary) {
    summary.classList.toggle("locked", progress.size < nodes.length);
  }

  progressCount.textContent = progress.size;
  progressBar.style.width = `${(progress.size / nodes.length) * 100}%`;
}

function restoreAnsweredState(progress) {
  nodes.forEach((node) => {
    if (!progress.has(node.dataset.node)) return;
    const quiz = node.querySelector(".quiz");
    const answer = quiz?.dataset.answer;
    const correctButton = quiz?.querySelector(`[data-choice="${answer}"]`);
    const feedback = node.querySelector(".feedback");
    quiz?.querySelectorAll("button").forEach((button) => {
      button.disabled = true;
    });
    correctButton?.classList.add("selected", "correct");
    if (feedback) {
      feedback.textContent = responseText.correct;
      feedback.className = "feedback correct";
    }
  });
}

function unlockNext(node, progress) {
  const current = Number(node.dataset.node);
  const next = document.querySelector(`[data-node="${current + 1}"]`);
  updateLocks(progress);
  if (next) {
    next.classList.add("is-visible");
    setTimeout(() => next.scrollIntoView({ behavior: "smooth", block: "center" }), 320);
  } else if (summary) {
    summary.classList.add("is-visible");
    setTimeout(() => summary.scrollIntoView({ behavior: "smooth", block: "center" }), 320);
  }
}

function handleChoice(event) {
  const button = event.target.closest("button[data-choice]");
  if (!button) return;

  const node = button.closest(".node");
  const quiz = button.closest(".quiz");
  const feedback = node.querySelector(".feedback");
  const answer = quiz.dataset.answer;
  const choice = button.dataset.choice;
  const isCorrect = choice === answer;
  const progress = getProgress();

  quiz.querySelectorAll("button").forEach((item) => {
    item.classList.remove("selected", "correct", "incorrect");
    item.disabled = true;
  });

  button.classList.add("selected", isCorrect ? "correct" : "incorrect");
  const correctButton = quiz.querySelector(`[data-choice="${answer}"]`);
  correctButton?.classList.add("selected", "correct");

  feedback.textContent = isCorrect ? responseText.correct : responseText.incorrect;
  feedback.className = `feedback ${isCorrect ? "correct" : "incorrect"}`;

  progress.add(node.dataset.node);
  saveProgress(progress);
  unlockNext(node, progress);
}

nodes.forEach((node) => {
  node.addEventListener("click", handleChoice);
});

resetButton?.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  nodes.forEach((node) => {
    node.classList.remove("answered");
    const feedback = node.querySelector(".feedback");
    if (feedback) {
      feedback.textContent = "";
      feedback.className = "feedback";
    }
    node.querySelectorAll(".quiz button").forEach((button) => {
      button.disabled = false;
      button.classList.remove("selected", "correct", "incorrect");
    });
  });
  updateLocks(new Set());
  document.querySelector("#case")?.scrollIntoView({ behavior: "smooth", block: "start" });
});

function setupScrollMotion() {
  const animatedElements = [
    ...document.querySelectorAll(".section, .node, .case-snapshot, .timeline-item, .summary-section")
  ];

  animatedElements.forEach((element) => element.classList.add("reveal-on-scroll"));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14, rootMargin: "0px 0px -8% 0px" }
  );

  animatedElements.forEach((element) => observer.observe(element));

  window.addEventListener(
    "scroll",
    () => {
      topbar?.classList.toggle("scrolled", window.scrollY > 80);
    },
    { passive: true }
  );
}

const progress = getProgress();
setupScrollMotion();
restoreAnsweredState(progress);
updateLocks(progress);
