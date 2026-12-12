@echo off
rem Builds (first time only) and starts Taorai. Uses the Node.js kept in .tools when there is no other.
cd /d "%~dp0"
if exist ".tools\node\node.exe" set "PATH=%~dp0.tools\node;%PATH%"
rem Behind a proxy, let Node send AI requests through it (Node ignores HTTPS_PROXY otherwise).
if defined HTTPS_PROXY if not defined NODE_USE_ENV_PROXY set "NODE_USE_ENV_PROXY=1"
where node >nul 2>nul || (echo Node.js 22.18 or newer is needed: https://nodejs.org & pause & exit /b 1)
if not exist node_modules call npm ci
if not exist dist\index.html call npm run build
call npm start
pause
