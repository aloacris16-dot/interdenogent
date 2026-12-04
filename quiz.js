const easyQuestions = [
  {
    text: "Qui sont les supersub dans le club ?",
    answers: ["Corentin et Ethan H", "Basile et Achille", "Sacha et Naty"],
    correct: [0],
  },
  {
    text: "Le premier match a été ?",
    answers: ["Victoire", "Nul", "Défaite"],
    correct: [0],
  },
  {
    text: "Quelle est la couleur principale de l'Inter Nogent ?",
    answers: ["Bleu marine", "Doré", "Blanc"],
    correct: [0],
  },
  {
    text: "Combien de supporters compte l'Inter Nogent au minimum ?",
    answers: ["20", "192", "300"],
    correct: [2],
  },
  {
    text: "Quel est le club rival de l'Inter Nogent ?",
    answers: ["FC NOGENT", "ASf Perreux sur Marne", "FC Halcones"],
    correct: [0, 2],
  },
];

const ultraQuestions = [
  {
    text: "Quelle est le numéro de terrain sur lequel s'entraîne l'Inter de Nogent ?",
    input: true,
    correct: ["6"],
  },
  {
    text: "Selon le règlement de la CFL, est-il possible qu'un coup franc soit avancé de 10 mètres ?",
    answers: ["Oui", "Non"],
    correct: [0],
  },
  {
    text: "Le premier match réellement joué par l'Inter Nogent a eu lieu au stade ?",
    answers: [
      "Stade Bertand Dauvin",
      "Stade Betrand Dauvin",
      "Stade Bertand Dauvun",
      "Stade Bertrand Dauvun",
      "Stade Bertrend Dauvin",
      "Stade Bertran Dauvin",
      "Stade Bertrand Dauvin",
      "Stade Jules Noël",
    ],
    correct: [6],
  },
  {
    text: "Qui a été le premier capitaine ?",
    input: true,
    correct: ["Nathan"],
  },
  {
    text: "Avant le club, quel était le poste de l'entraîneur sur le terrain ?",
    answers: ["Kiné", "Entraîneur", "Gardien", "Attaquant", "Défenseur"],
    correct: [2],
  },
  {
    text: "Quelle était la bonne réponse à la question 1 ?",
    input: true,
    correct: ["6"],
  },
  {
    text: "Comment s'appelle le joueur des Halcones qui a critiqué la victoire par forfait de l'Inter sur Instagram ?",
    answers: ["Baptiste", "Alexandre", "Il n'avait pas de prénom", "Rémy", "Romain", "Miguel"],
    correct: [3],
  },
];

let questions = easyQuestions;
let selectedMode = null;

const correctReactions = [
  "Quelle finition, pleine lucarne !",
  "Petit filet, grand buteur !",
  "Contrôle parfait, frappe croisée : magnifique !",
  "Quel sang-froid devant le but !",
  "Passe décisive et tir gagnant, bien joué !",
];

const incorrectReactions = [
  "Aïe, cette frappe a fini dans le parking !",
  "Mais tu fais quoi ? Le ballon est encore en jeu !",
  "Ressaisis-toi, cette passe est partie en touche !",
  "Oh non, tu viens de servir l'équipe adverse !",
  "Cadrage complètement manqué, on se replace !",
];

const questionCount = document.querySelector("#question-count");
const questionKicker = document.querySelector("#question-kicker");
const questionText = document.querySelector("#question-text");
const answerList = document.querySelector("#answer-list");
const answerFeedback = document.querySelector("#answer-feedback");
const nextButton = document.querySelector("#next-question");
const scoreValue = document.querySelector("#score-value");
const progress = document.querySelector(".quiz-progress");
const progressLabel = document.querySelector("#progress-label");
const progressFill = document.querySelector("#progress-fill");
const questionPanel = document.querySelector("#question-panel");
const resultPanel = document.querySelector("#quiz-result");
const soundToggle = document.querySelector("#sound-toggle");
const modeSelection = document.querySelector("#mode-selection");
const quizLevel = document.querySelector("#quiz-level");
const finalScoreDenominator = document.querySelector("#final-score-denominator");

let currentQuestion = 0;
let answeredCount = 0;
let score = 0;
let soundEnabled = false;
let audioContext;

function playTone(isCorrect) {
  if (!soundEnabled || !audioContext) return;

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const now = audioContext.currentTime;
  oscillator.type = isCorrect ? "sine" : "triangle";
  oscillator.frequency.setValueAtTime(isCorrect ? 660 : 95, now);
  oscillator.frequency.exponentialRampToValueAtTime(isCorrect ? 880 : 42, now + 0.16);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(isCorrect ? 0.12 : 0.24, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.21);

  if (!isCorrect) {
    const duration = 0.12;
    const noiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate * duration, audioContext.sampleRate);
    const noiseSamples = noiseBuffer.getChannelData(0);
    for (let index = 0; index < noiseSamples.length; index += 1) {
      noiseSamples[index] = Math.random() * 2 - 1;
    }

    const noise = audioContext.createBufferSource();
    const lowPass = audioContext.createBiquadFilter();
    const thudGain = audioContext.createGain();
    noise.buffer = noiseBuffer;
    lowPass.type = "lowpass";
    lowPass.frequency.setValueAtTime(180, now);
    thudGain.gain.setValueAtTime(0.16, now);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    noise.connect(lowPass);
    lowPass.connect(thudGain);
    thudGain.connect(audioContext.destination);
    noise.start(now);
    noise.stop(now + duration);
  }
}

function updateProgress() {
  const percent = Math.round((answeredCount / questions.length) * 100);
  progress.setAttribute("aria-valuenow", String(answeredCount));
  progressLabel.textContent = `${percent} %`;
  progressFill.style.width = `${percent}%`;
}

function renderQuestion() {
  const question = questions[currentQuestion];
  questionCount.textContent = `QUESTION ${currentQuestion + 1} / ${questions.length}`;
  questionKicker.textContent = currentQuestion === 0 ? "Échauffement" : `Question ${currentQuestion + 1}`;
  questionText.textContent = question.text;
  answerFeedback.textContent = "";
  answerFeedback.className = "answer-feedback";
  nextButton.hidden = true;
  answerList.replaceChildren();

  if (question.input) {
    const form = document.createElement("form");
    form.className = "answer-form";

    const input = document.createElement("input");
    input.className = "answer-input";
    input.type = "text";
    input.name = "answer";
    input.placeholder = "Inscris ta réponse";
    input.autocomplete = "off";
    input.setAttribute("aria-label", "Ta réponse");

    const submit = document.createElement("button");
    submit.type = "submit";
    submit.className = "answer-submit";
    submit.textContent = "Valider";

    form.append(input, submit);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = input.value.trim();
      if (!value) {
        input.focus();
        return;
      }
      submitTextAnswer(value);
    });
    answerList.append(form);
    input.focus();
    updateProgress();
    return;
  }

  question.answers.forEach((answer, answerIndex) => {
    const option = document.createElement("button");
    const letter = document.createElement("span");
    letter.className = "answer-letter";
    letter.setAttribute("aria-hidden", "true");
    letter.textContent = String.fromCharCode(65 + answerIndex);
    option.type = "button";
    option.className = "answer-option";
    option.append(letter, document.createTextNode(answer));
    option.addEventListener("click", () => submitAnswer(answerIndex));
    answerList.append(option);
  });
  updateProgress();
}

function submitTextAnswer(value) {
  const question = questions[currentQuestion];
  const normalizedValue = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr");
  const isCorrect = question.correct.some((answer) => (
    answer.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr") === normalizedValue
  ));

  answeredCount += 1;
  score += isCorrect ? 1 : -1;
  updateProgress();
  scoreValue.textContent = String(score);
  scoreValue.classList.remove("score-pop");
  void scoreValue.offsetWidth;
  scoreValue.classList.add("score-pop");
  playTone(isCorrect);

  const form = answerList.querySelector(".answer-form");
  const input = answerList.querySelector(".answer-input");
  const submit = answerList.querySelector(".answer-submit");
  input.disabled = true;
  submit.disabled = true;
  form.classList.add(isCorrect ? "is-correct" : "is-wrong");

  answerFeedback.classList.add(isCorrect ? "feedback-correct" : "feedback-wrong");
  const reactions = isCorrect ? correctReactions : incorrectReactions;
  const reaction = reactions[Math.floor(Math.random() * reactions.length)];
  answerFeedback.textContent = isCorrect
    ? `${reaction} +1 point`
    : `${reaction} -1 point. La réponse attendue est ${question.correct.join(" ou ")}.`;
  nextButton.textContent = currentQuestion === questions.length - 1
    ? "Voir mon résultat"
    : "Question suivante →";
  nextButton.hidden = false;
}

function submitAnswer(selectedIndex) {
  const question = questions[currentQuestion];
  const isCorrect = question.correct.includes(selectedIndex);
  answeredCount += 1;
  score += isCorrect ? 1 : -1;
  updateProgress();
  scoreValue.textContent = String(score);
  scoreValue.classList.remove("score-pop");
  void scoreValue.offsetWidth;
  scoreValue.classList.add("score-pop");
  playTone(isCorrect);

  answerList.querySelectorAll("button").forEach((option, index) => {
    option.disabled = true;
    if (question.correct.includes(index)) option.classList.add("is-correct");
    if (index === selectedIndex && !isCorrect) option.classList.add("is-wrong");
  });

  answerFeedback.classList.add(isCorrect ? "feedback-correct" : "feedback-wrong");
  const reactions = isCorrect ? correctReactions : incorrectReactions;
  const reaction = reactions[Math.floor(Math.random() * reactions.length)];
  answerFeedback.textContent = isCorrect
    ? `${reaction} +1 point`
    : `${reaction} -1 point. La réponse attendue est ${question.correct.map((index) => String.fromCharCode(65 + index)).join(" ou ")}.`;
  nextButton.textContent = currentQuestion === questions.length - 1
    ? "Voir mon résultat"
    : "Question suivante →";
  nextButton.hidden = false;
}

function showResult() {
  questionPanel.hidden = true;
  resultPanel.hidden = false;
  document.querySelector("#final-score").textContent = String(score);
  finalScoreDenominator.textContent = `/ ${questions.length}`;

  const half = Math.floor(questions.length / 2);
  const premiumThreshold = questions.length - 2;

  const result = score <= 0
    ? {
        key: "banned",
        emblem: "🟥",
        title: "Carton rouge !",
        description: "Aïe… tu es banni des supporters pour aujourd'hui. Révise tes classiques et reviens tenter ta chance !",
      }
    : score <= half
      ? {
          key: "wobbly",
          emblem: "🧍",
          title: "Supporter bancal",
          description: "Tu connais quelques chants, mais il va falloir réviser avant le prochain match.",
        }
      : score <= premiumThreshold
        ? {
            key: "sunday",
            emblem: "📣",
            title: "Supporter du dimanche",
            description: "Tu es là pour l'ambiance et tu connais déjà pas mal le club. Encore un petit effort !",
          }
        : {
            key: "premium",
            emblem: "🏆",
            title: "Supporter premium !",
            description: "Carton plein : tu es un vrai pilier des tribunes de l'Inter Nogent !",
          };

  resultPanel.dataset.result = result.key;
  document.querySelector("#result-emblem").textContent = result.emblem;
  document.querySelector("#result-title").textContent = result.title;
  document.querySelector("#result-description").textContent = result.description;
}

nextButton.addEventListener("click", () => {
  if (currentQuestion === questions.length - 1) {
    updateProgress();
    showResult();
    return;
  }
  currentQuestion += 1;
  renderQuestion();
  questionText.focus?.();
});

document.querySelector("#restart-quiz").addEventListener("click", () => {
  showModeSelection();
});

function showModeSelection() {
  currentQuestion = 0;
  answeredCount = 0;
  score = 0;
  selectedMode = null;
  scoreValue.textContent = "0";
  resultPanel.hidden = true;
  resultPanel.removeAttribute("data-result");
  questionPanel.hidden = true;
  modeSelection.hidden = false;
  modeSelection.querySelector("[data-mode='easy']").focus();
  quizLevel.innerHTML = '<span aria-hidden="true">★</span> CHOISIS <strong>TON MODE</strong>';
  progress.setAttribute("aria-valuenow", "0");
  progress.setAttribute("aria-valuemax", "5");
  progressLabel.textContent = "0 %";
  progressFill.style.width = "0";
  questionCount.textContent = "CHOIX DU MODE";
  document.querySelector("#quiz-description").textContent = "Choisis ton niveau avant de commencer.";
}

function startQuiz(mode) {
  selectedMode = mode;
  questions = mode === "ultra" ? ultraQuestions : easyQuestions;
  currentQuestion = 0;
  answeredCount = 0;
  score = 0;
  scoreValue.textContent = "0";
  modeSelection.hidden = true;
  resultPanel.hidden = true;
  questionPanel.hidden = false;
  progress.setAttribute("aria-valuemax", String(questions.length));
  quizLevel.innerHTML = mode === "ultra"
    ? '<span aria-hidden="true">★</span> NIVEAU 3 <strong>ULTRA</strong>'
    : '<span aria-hidden="true">★</span> NIVEAU 1 <strong>FACILE</strong>';
  document.querySelector("#quiz-description").textContent =
    "Une bonne réponse te rapporte 1 point. Une mauvaise réponse t'en retire 1.";
  renderQuestion();
  questionText.focus?.();
}

modeSelection.querySelectorAll("[data-mode]").forEach((button) => {
  button.addEventListener("click", () => startQuiz(button.dataset.mode));
});

soundToggle.addEventListener("click", async () => {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    soundToggle.textContent = "Son indisponible";
    soundToggle.disabled = true;
    return;
  }

  if (!audioContext) audioContext = new AudioContextConstructor();
  if (audioContext.state === "suspended") await audioContext.resume();
  soundEnabled = !soundEnabled;
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
  soundToggle.innerHTML = soundEnabled
    ? '<span aria-hidden="true">♫</span> Son : activé'
    : '<span aria-hidden="true">♫</span> Son : désactivé';
});

showModeSelection();
