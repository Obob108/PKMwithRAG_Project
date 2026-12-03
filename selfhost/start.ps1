# Chay "Read. Feel. Write." tren laptop (self-host). Chay tu thu muc goc du an:
#   powershell -ExecutionPolicy Bypass -File selfhost\start.ps1           # khoi dong
#   powershell -ExecutionPolicy Bypass -File selfhost\start.ps1 -Build    # build lai giao dien truoc (sau khi sua frontend)
# Cong khai ra Internet (lam MOT lan, Tailscale nho cau hinh):  tailscale funnel --bg 8000
# Xem README muc "Self-host tren laptop".
param([switch]$Build)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

# 1. PostgreSQL + pgvector (Docker Desktop phai dang chay)
Write-Host "[1/3] Khoi dong PostgreSQL..."
docker compose up -d db
if ($LASTEXITCODE -ne 0) { throw "docker compose loi: mo Docker Desktop roi chay lai." }
for ($i = 0; $i -lt 30; $i++) {
    $state = docker inspect -f "{{.State.Health.Status}}" $(docker compose ps -q db)
    if ($state -eq "healthy") { break }
    Start-Sleep -Seconds 2
}
if ($state -ne "healthy") { throw "PostgreSQL chua san sang sau 60 giay (trang thai: $state)." }

# 2. Giao dien: build neu chua co hoac khi -Build
$Dist = Join-Path $Root "frontend\dist\index.html"
if ($Build -or -not (Test-Path $Dist)) {
    Write-Host "[2/3] Build giao dien (npm run build)..."
    Push-Location frontend
    if (-not (Test-Path node_modules)) { npm install; if ($LASTEXITCODE -ne 0) { throw "npm install loi" } }
    npm run build
    if ($LASTEXITCODE -ne 0) { throw "npm run build loi" }
    Pop-Location
} else {
    Write-Host "[2/3] Dung ban build co san (them -Build de build lai)."
}

# 3. Backend: KHONG --reload, mot tien trinh (BGE-m3 chi nap 1 lan), chi nghe 127.0.0.1 (Tailscale Funnel tu chuyen vao)
Set-Location backend
if (-not (Select-String -Path .env -Pattern "^FRONTEND_DIST=\S" -Quiet)) {
    Write-Warning "backend\.env chua co FRONTEND_DIST=../frontend/dist -> chi chay API, khong co giao dien."
}
$Py = Join-Path (Get-Location) ".venv\Scripts\python.exe"
if (-not (Test-Path $Py)) { $Py = "python" }
Write-Host "[3/3] Backend tai http://127.0.0.1:8000  (Ctrl+C de dung)"
& $Py -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --proxy-headers --forwarded-allow-ips 127.0.0.1
