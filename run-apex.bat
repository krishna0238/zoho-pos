@echo off
TITLE Apex Retail Suite Launch Pad
COLOR 0B

echo =======================================================
echo          APEX MULTI-SHOP RETAIL SUITE
echo =======================================================
echo.
echo Starting Apex Server on http://localhost:3000 ...
echo.

cd /d "C:\Users\krish\Documents\APEX"

REM Start Next.js dev server in background and open default browser
start "" http://localhost:3000
npm run dev
