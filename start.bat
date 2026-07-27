@echo off

rem Script para iniciar o projeto Bingo Lar

rem Executa o servidor Node.js na pasta websocket-server
cd websocket-server
start /B cmd /C "node server.js"

rem Aguarde um momento para o servidor Node.js iniciar
timeout /t 5 >nul

rem Executa o servidor Next.js na pasta bingolar
cd ..\bingolar
start /B cmd /C "npx next dev -H 0.0.0.0 -p 3000"

rem Executa o servidor Next.js na pasta app-sender
cd ..\app-sender
start /B cmd /C "npx next dev -H 0.0.0.0 -p 3001"

rem Aguarde um momento para o servidor Next.js iniciar
timeout /t 10 >nul

rem Abrir o navegador no URL http://localhost:3000/
start http://localhost:3000/
