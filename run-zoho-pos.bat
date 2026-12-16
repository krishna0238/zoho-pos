@echo off
TITLE Zoho POS Clone Launch Pad
COLOR 09

echo =======================================================
echo               ZOHO POS EXACT CLONE
echo =======================================================
echo.
echo Starting Zoho POS Clone on http://localhost:3001 ...
echo.

cd /d "C:\Users\krish\Documents\zoho-pos"

start "" http://localhost:3001
npx next dev -p 3001
