# FMgames — Firms & Markets Course Games

## What this is
A collection of interactive games for an MBA course on Firms & Markets,
hosted on GitHub Pages at https://nielsjohannesen.github.io/FMgames/

## Repository structure
- `index.html` — homepage listing all games with links
- `pricing-game/index.html` — the pricing game (migrated from the `first` repo)
- Future games each get their own subfolder

## The pricing game
Migrated from repo `nielsjohannesen/first`. See that repo's CLAUDE.md for
full details on the demand model, parameters, and improvement ideas.

Short version:
- Groups of students manage 10 shops over 5 rounds
- They set one price per round; sales simulated from Q = 200 − 5P + noise (σ=8)
- Unit cost = $20, profit-maximising price = $30
- Results copyable as tab-separated data for Excel

## Ideas for future games (discussed with professor)
- A market entry / Cournot competition game
- A bargaining / negotiation game
- A production cost / economies of scale game

## To do
- Polish the pricing game (chart, instructions, mobile layout — see first/CLAUDE.md)
- Build homepage linking all games
- Calibrate demand parameters for the pricing game
