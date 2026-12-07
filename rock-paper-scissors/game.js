(() => {
  const moves = {
    rock: { label: "Rock", icon: "✊" },
    paper: { label: "Paper", icon: "✋" },
    scissors: { label: "Scissors", icon: "✌️" }
  };
  const beats = { rock: "scissors", paper: "rock", scissors: "paper" };
  const choices = Object.keys(moves);
  const playerScore = document.getElementById("player-score");
  const computerScore = document.getElementById("computer-score");
  const roundNumber = document.getElementById("round-number");
  const playerHand = document.getElementById("player-hand");
  const computerHand = document.getElementById("computer-hand");
  const playerChoice = document.getElementById("player-choice");
  const computerChoice = document.getElementById("computer-choice");
  const roundResult = document.getElementById("round-result");
  let playerPoints = 0;
  let computerPoints = 0;
  let rounds = 0;

  function play(playerMove) {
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

  document.querySelectorAll("[data-choice]").forEach((button) => {
    button.addEventListener("click", () => play(button.dataset.choice));
  });

  document.getElementById("reset-game").addEventListener("click", () => {
    playerPoints = 0;
    computerPoints = 0;
    rounds = 0;
    playerScore.textContent = "0";
    computerScore.textContent = "0";
    roundNumber.textContent = "01";
    playerHand.textContent = "?";
    computerHand.textContent = "?";
    playerChoice.textContent = "Waiting";
    computerChoice.textContent = "Waiting";
    roundResult.textContent = "Score reset. Choose a move to play again.";
    roundResult.dataset.result = "neutral";
  });

  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    const moveByKey = { "1": "rock", "2": "paper", "3": "scissors" };
    if (moveByKey[event.key]) {
      event.preventDefault();
      play(moveByKey[event.key]);
    }
  });
})();
