@echo off
setlocal
cd /d "%~dp0"

rem URL absoluta del juego (soporta espacios en la ruta)
set "URL=%~dp0index.html"
for /f "usebackq delims=" %%I in (`powershell -NoProfile -ExecutionPolicy Bypass -Command "[uri]::new((Resolve-Path 'index.html').Path).AbsoluteUri"`) do set "URL=%%I"

set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"

if exist "%EDGE%" (
  start "" "%EDGE%" --app="%URL%" --start-fullscreen --disable-features=Translate
  exit /b
)

set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe"

if exist "%CHROME%" (
  start "" "%CHROME%" --app="%URL%" --start-fullscreen --disable-features=Translate
  exit /b
)

rem Ultimo recurso: navegador predeterminado
start "" "%URL%"
