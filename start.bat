@echo off
rem Khoi dong ung dung MTDD: cai thu vien, build giao dien, chay server tren cong 608.
pushd "%~dp0Web\backend"

where node >nul 2>nul
if errorlevel 1 (
  echo Khong tim thay Node.js. Hay cai Node.js LTS ^(>= 20.12^) roi chay lai.
  pause
  exit /b 1
)

rem Dung tien trinh node cu dang nghe cong 608
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 608 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { $p = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue; if ($p -and $p.ProcessName -eq 'node') { Stop-Process -Id $p.Id -Force } }"

if not exist node_modules (
  echo Dang cai thu vien backend...
  call npm install
)

pushd "..\frontend"
if not exist node_modules (
  echo Dang cai thu vien frontend...
  call npm install
)
echo Dang build giao dien...
call npm run build
if errorlevel 1 (
  echo Build giao dien that bai.
  pause
  exit /b 1
)
popd

echo.
echo ============================================================
echo  Mo trinh duyet:  http://127.0.0.1:608
echo  May khac trong mang:  http://^<IP may nay^>:608
echo  Tai khoan mac dinh: admin / admin@123 ^(bat buoc doi mat khau^)
echo ============================================================
echo.
start "" http://127.0.0.1:608
node server.js
popd
