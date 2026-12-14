param([string[]]$Recipients = @("elishabwire563@gmail.com","patrickkazungu.me7@gmail.com","urslajuma@gmail.com","esther.anyango@se.bosch.com","dcoyugi@gmail.com"))

$apiRoot = "C:\Users\CMC BANGLADESH\dakesliv\dakesliv-api"
$apiBase = "http://localhost:3001"
$outLog  = "$apiRoot\api.stdout.log"
$errLog  = "$apiRoot\api.stderr.log"

Write-Host "=== DAKESLIV EMAIL PROOF ===" -ForegroundColor Cyan
Write-Host "Recipients: $($Recipients.Count)" -ForegroundColor DarkGray
try {
    $zones = Invoke-RestMethod -Uri "$apiBase/zones" -TimeoutSec 3
    Write-Host "API up: $($zones.Count) zones" -ForegroundColor Green
} catch { Write-Host "API down"; exit 1 }

$staffToken = (Invoke-RestMethod -Method POST -Uri "$apiBase/staff/auth/login" -ContentType "application/json" -Body '{"email":"owner@dakesliv.com","password":"changeme123"}').token
$services = Invoke-RestMethod -Uri "$apiBase/services"
$zones = Invoke-RestMethod -Uri "$apiBase/zones"
$sigService = $services | Where-Object { $_.tier -eq 2 } | Select-Object -First 1
$zone0 = $zones | Where-Object { $_.name -eq "Zone 0" } | Select-Object -First 1
Write-Host "Service: $($sigService.name) | Zone: $($zone0.name)" -ForegroundColor Green

$otpSuccess = 0
$verifySuccess = 0
$completePaymentSuccess = 0
$bookingSuccess = 0

foreach ($email in $Recipients) {
    Write-Host ""
    Write-Host "===== $email =====" -ForegroundColor Cyan

    try {
        Invoke-RestMethod -Method POST -Uri "$apiBase/auth/email/request" -ContentType "application/json" -Body (@{ email = $email } | ConvertTo-Json) | Out-Null
        Write-Host "  [1/4] OTP sent" -ForegroundColor Green
    } catch {
        Write-Host "  [1/4] OTP failed: $($_.Exception.Message)" -ForegroundColor Red
        continue
    }

    # 2. Auto-fetch LATEST OTP from log
    $otp = $null
    for ($i = 0; $i -lt 15; $i++) {
        $logText = ""
        if (Test-Path $outLog) { $logText += (Get-Content $outLog -Raw -ErrorAction SilentlyContinue) }
        if (Test-Path $errLog) { $logText += (Get-Content $errLog -Raw -ErrorAction SilentlyContinue) }
        $pattern = "\[OTP-DEV\]\s+" + [regex]::Escape($email) + "\s*=>\s*(\d{6})"
        $matches = [regex]::Matches($logText, $pattern)
        if ($matches.Count -gt 0) {
            $otp = $matches[$matches.Count - 1].Groups[1].Value
            break
        }
        Start-Sleep -Seconds 1
    }
    if (-not $otp) {
        Write-Host "  [2/4] OTP not found in log" -ForegroundColor Yellow
        continue
    }
    Write-Host "  [2/4] OTP from log: $otp" -ForegroundColor Green
    $otpSuccess++

    $token = $null
    try {
        $auth = Invoke-RestMethod -Method POST -Uri "$apiBase/auth/email/verify" -ContentType "application/json" -Body (@{ email = $email; code = $otp } | ConvertTo-Json)
        if ($auth.accessToken) { $token = $auth.accessToken }
        elseif ($auth.token) { $token = $auth.token }
        elseif ($auth.access_token) { $token = $auth.access_token }
        if (-not $token) {
            Write-Host "  [3/4] No token in verify response" -ForegroundColor Red
            $auth | ConvertTo-Json -Depth 3 | Write-Host
        } else {
            Write-Host "  [3/4] OTP verified (token length: $($token.Length))" -ForegroundColor Green
            $verifySuccess++
            $bookBody = @{ serviceId = $sigService.id; zoneId = $zone0.id; address = "Nyali, Links Road"; scheduledAt = (Get-Date).AddDays(2).ToString("o"); waiverAccepted = $true } | ConvertTo-Json
            Invoke-RestMethod -Method POST -Uri "$apiBase/bookings" -Headers @{ Authorization = "Bearer $token" } -ContentType "application/json" -Body $bookBody | Out-Null
            Write-Host "  [3/4] Complete payment email sent" -ForegroundColor Green
            $completePaymentSuccess++
        }
    } catch {
        Write-Host "  [3/4] Online booking failed: $($_.Exception.Message)" -ForegroundColor Red
    }

    try {
        $phone = "+2547" + (Get-Random -Minimum 10000000 -Maximum 99999999).ToString()
        $booking = Invoke-RestMethod -Method POST -Uri "$apiBase/bookings/walk-in" -Headers @{ Authorization = "Bearer $staffToken" } -ContentType "application/json" -Body (@{ customerPhone = $phone; customerName = "DAKESLIV Test"; customerEmail = $email; serviceId = $sigService.id; zoneId = $zone0.id; address = "Nyali, Links Road"; scheduledAt = (Get-Date).AddHours(3).ToString("o"); waiverAccepted = $true } | ConvertTo-Json)
        Invoke-RestMethod -Method POST -Uri "$apiBase/payments/walk-in" -Headers @{ Authorization = "Bearer $staffToken" } -ContentType "application/json" -Body (@{ bookingId = $booking.id; method = "cash" } | ConvertTo-Json) | Out-Null
        Write-Host "  [4/4] Confirmation + receipt sent" -ForegroundColor Green
        $bookingSuccess++
    } catch {
        Write-Host "  [4/4] Walk-in failed: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "=== SUMMARY ===" -ForegroundColor Green
Write-Host "  OTP sent:              $otpSuccess / $($Recipients.Count)"
Write-Host "  OTP verified:          $verifySuccess / $($Recipients.Count)"
Write-Host "  Complete payment sent: $completePaymentSuccess / $($Recipients.Count)"
Write-Host "  Confirmation + receipt: $bookingSuccess / $($Recipients.Count)"
