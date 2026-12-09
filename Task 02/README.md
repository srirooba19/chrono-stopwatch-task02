# CHRONO – Precision Timekeeper

A premium, responsive stopwatch built for Prodigy InfoTech Task 02 with HTML5, CSS3 and vanilla JavaScript (no frameworks, no dependencies).

## Features
- Digital display: hours, minutes, seconds and milliseconds, with a 60-second progress ring
- Start, Pause/Resume, Reset and Lap, with buttons enabled only when they make sense
- Lap history: lap number, duration and total time, newest first, scrollable, with fastest/slowest highlighted
- Statistics: total elapsed, lap count, fastest, slowest and average lap
- Clear laps without stopping the timer
- Dark/light theme and optional click sound (both remembered between visits)
- Keyboard shortcuts: `Space` start/pause, `L` lap, `R` reset
- Responsive from phones to desktops; respects reduced-motion settings

## How the timing works
Elapsed time = banked time + (`performance.now()` − start timestamp). `requestAnimationFrame` only repaints the screen, so timing never drifts, and a running-state guard prevents duplicate loops. Pausing banks the elapsed time so Resume continues exactly where it stopped.

## Project structure
```
chrono-stopwatch/
├── index.html   markup
├── style.css    design tokens, themes, layout
├── script.js    state, timing, laps, preferences
└── README.md
```

## Run in VS Code
1. Open the `chrono-stopwatch` folder (File → Open Folder).
2. Right-click `index.html` → **Open with Live Server** (install the "Live Server" extension), or simply double-click `index.html` to open it in your browser.
