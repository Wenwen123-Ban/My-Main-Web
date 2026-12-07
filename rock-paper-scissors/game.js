(() => {
  const moves = {
    rock: { label: "Rock", icon: "✊" },
    paper: { label: "Paper", icon: "✋" },
    scissors: { label: "Scissors", icon: "✌️" }
  };
  const beats = { rock: "scissors", paper: "rock", scissors: "paper" };
  const choices = Object.keys(moves);
  const MIN_DURATION_SECONDS = 5;
  const MAX_DURATION_SECONDS = 60;
  const playerScore = document.getElementById("player-score");
  const computerScore = document.getElementById("computer-score");
  const roundNumber = document.getElementById("round-number");
  const matchTimer = document.getElementById("match-timer");
  const matchState = document.getElementById("match-state");
  const durationInput = document.getElementById("match-duration");
  const durationOutput = document.getElementById("match-duration-value");
  const playerHand = document.getElementById("player-hand");
  const computerHand = document.getElementById("computer-hand");
  const playerChoice = document.getElementById("player-choice");
  const computerChoice = document.getElementById("computer-choice");
  const roundResult = document.getElementById("round-result");
  const countdown = document.getElementById("round-countdown");
  const arena = document.querySelector(".game-arena");
  const moveButtons = Array.from(document.querySelectorAll("[data-choice]"));
  let playerPoints = 0;
  let computerPoints = 0;
  let rounds = 0;
  let deadline = null;
  let timerInterval = null;
  let countdownInterval = null;
  let locked = false;
  let ended = false;

  function selectedDurationSeconds() {
    const requested = Number(durationInput.value);
    const seconds = Number.isFinite(requested) ? Math.round(requested) : MAX_DURATION_SECONDS;
    return Math.min(MAX_DURATION_SECONDS, Math.max(MIN_DURATION_SECONDS, seconds));
  }

  function formatTime(totalSeconds) {
    const safeSeconds = Math.max(0, Math.floor(totalSeconds));
    const minutes = Math.floor(safeSeconds / 60);
    const seconds = safeSeconds % 60;
    return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
  }

  function syncDurationDisplay() {
    const seconds = selectedDurationSeconds();
    durationInput.value = String(seconds);
    durationOutput.textContent = seconds + " seconds";
    matchTimer.textContent = formatTime(seconds);
  }

  function setMovesDisabled(disabled) {
    moveButtons.forEach((button) => {
      button.disabled = disabled;
    });
  }

  function clearCountdown() {
    if (countdownInterval !== null) {
      window.clearInterval(countdownInterval);
      countdownInterval = null;
    }
    countdown.hidden = true;
    arena.classList.remove("is-counting");
    locked = false;
  }

  function finishMatch() {
    if (ended) return;
    ended = true;
    clearCountdown();
    if (timerInterval !== null) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
    matchTimer.textContent = "00:00";
    matchState.textContent = "FINAL";
    setMovesDisabled(true);

    let result = "draw";
    let summary = "Time. The match is tied at " + playerPoints + " to " + computerPoints + ".";
    if (playerPoints > computerPoints) {
      result = "win";
      summary = "Time. You win the match " + playerPoints + " to " + computerPoints + ".";
    } else if (computerPoints > playerPoints) {
      result = "loss";
      summary = "Time. The computer wins the match " + computerPoints + " to " + playerPoints + ".";
    }
    roundResult.textContent = summary;
    roundResult.dataset.result = result;
  }

  function updateTimer() {
    if (deadline === null || ended) return;
    const millisecondsLeft = Math.max(0, deadline - Date.now());
    matchTimer.textContent = formatTime(Math.ceil(millisecondsLeft / 1000));
    if (millisecondsLeft === 0) finishMatch();
  }

  function startMatch() {
    if (deadline !== null || ended) return;
    deadline = Date.now() + selectedDurationSeconds() * 1000;
    durationInput.disabled = true;
    matchState.textContent = "IN PLAY";
    updateTimer();
    timerInterval = window.setInterval(updateTimer, 100);
  }

  function revealRound(playerMove) {
    if (ended || Date.now() >= deadline) {
      finishMatch();
      return;
    }
    const computerMove = choices[Math.floor(Math.random() * choices.length)];
    rounds += 1;
    let result = "draw";
    let message = "It's a draw. Both chose " + moves[playerMove].label + ".";
    if (playerMove !== computerMove && beats[playerMove] === computerMove) {
      playerPoints += 1;
      result = "win";
      message = "You win this round. " + moves[playerMove].label + " beats " + moves[computerMove].label + ".";
    } else if (playerMove !== computerMove) {
      computerPoints += 1;
      result = "loss";
      message = "Computer wins this round. " + moves[computerMove].label + " beats " + moves[playerMove].label + ".";
    }

    playerScore.textContent = String(playerPoints);
    computerScore.textContent = String(computerPoints);
    roundNumber.textContent = String(rounds).padStart(2, "0");
    playerHand.textContent = moves[playerMove].icon;
    computerHand.textContent = moves[computerMove].icon;
    playerChoice.textContent = moves[playerMove].label;
    computerChoice.textContent = moves[computerMove].label;
    roundResult.textContent = message;
    roundResult.dataset.result = result;
    [playerHand, computerHand].forEach((hand) => {
      hand.classList.remove("is-revealed");
      void hand.offsetWidth;
      hand.classList.add("is-revealed");
    });
  }

  function chooseMove(playerMove) {
    if (ended || locked) return;
    if (deadline === null) startMatch();
    if (Date.now() >= deadline) {
      finishMatch();
      return;
    }

    locked = true;
    setMovesDisabled(true);
    let seconds = 3;
    countdown.textContent = String(seconds);
    countdown.hidden = false;
    arena.classList.add("is-counting");
    roundResult.textContent = "Get ready for the reveal.";
    roundResult.dataset.result = "neutral";
    countdownInterval = window.setInterval(() => {
      if (Date.now() >= deadline) {
        finishMatch();
        return;
      }
      seconds -= 1;
      if (seconds > 0) {
        countdown.textContent = String(seconds);
        return;
      }
      clearCountdown();
      setMovesDisabled(false);
      revealRound(playerMove);
    }, 1000);
  }

  durationInput.addEventListener("input", syncDurationDisplay);
  syncDurationDisplay();

  moveButtons.forEach((button) => {
    button.addEventListener("click", () => chooseMove(button.dataset.choice));
  });

  document.getElementById("reset-game").addEventListener("click", () => {
    if (timerInterval !== null) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
    clearCountdown();
    playerPoints = 0;
    computerPoints = 0;
    rounds = 0;
    deadline = null;
    ended = false;
    playerScore.textContent = "0";
    computerScore.textContent = "0";
    roundNumber.textContent = "00";
    durationInput.disabled = false;
    syncDurationDisplay();
    matchState.textContent = "READY";
    playerHand.textContent = "?";
    computerHand.textContent = "?";
    playerChoice.textContent = "Waiting";
    computerChoice.textContent = "Waiting";
    roundResult.textContent = "Choose a move to start a new match.";
    roundResult.dataset.result = "neutral";
    setMovesDisabled(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    const moveByKey = { "1": "rock", "2": "paper", "3": "scissors" };
    if (moveByKey[event.key]) {
      event.preventDefault();
      chooseMove(moveByKey[event.key]);
    }
  });
})();
