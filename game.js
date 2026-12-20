const bgMusic = new Audio("./ambience.mp3");
bgMusic.loop = true;
bgMusic.volume = 0.5;

window.addEventListener("click", () => {
  bgMusic.play().catch(() => {});
}, { once: true });
