#!/usr/bin/env bash
# take_idle.sh <id> [file]: move the newest Gemini download to idle_raw/<id>.jpeg and cut it
cd "$(dirname "$0")/.."
f=${2:-$(ls -t "$HOME"/Downloads/Gemini_Generated_Image_*.jpeg 2>/dev/null | head -1)}
[ -f "$f" ] && [ -n "$(find "$f" -mmin -10)" ] || { echo "no fresh download for $1"; exit 1; }
mv "$f" "tools_anim/idle_raw/$1.jpeg" && python tools_anim/cut_fight_sheet.py idle "$1" "tools_anim/idle_raw/$1.jpeg"
