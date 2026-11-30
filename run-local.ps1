[CmdletBinding()]
param(
    [switch]$NoBrowser,
    [ValidateRange(1, 65535)][int]$FrontendPort = 3000,
    [ValidateRange(1, 65535)][int]$BackendPort = 4000
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$npm = (Get-Command npm.cmd -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
if ($FrontendPort -eq $BackendPort) { throw 'Frontend and backend ports must be different.' }

$frontendUrl = "http://127.0.0.1:$FrontendPort"
$backendUrl = "http://127.0.0.1:$BackendPort"
$services = @(
    @{
        Name = 'Backend'; Directory = 'backend'; Port = $BackendPort; Package = 'tsx'
        Probe = "$backendUrl/api/readings/family?period=month&value=6"
        Command = 'npm.cmd run dev'
        Environment = @{ PORT = "$BackendPort"; FRONTEND_ORIGIN = "$frontendUrl,http://localhost:$FrontendPort" }
    }
    @{
        Name = 'Frontend'; Directory = 'frontend'; Port = $FrontendPort; Package = 'next'
        Probe = "$frontendUrl/"
        Command = "npm.cmd run dev -- --port $FrontendPort"
        Environment = @{ NEXT_PUBLIC_READING_API_URL = $backendUrl }
    }
)

Add-Type -AssemblyName System.Net.Http
$httpHandler = [System.Net.Http.HttpClientHandler]::new()
$httpHandler.UseProxy = $false
$httpHandler.AllowAutoRedirect = $false
$http = [System.Net.Http.HttpClient]::new($httpHandler)
$http.Timeout = [TimeSpan]::FromSeconds(2)
$started = [System.Collections.Generic.List[object]]::new()
$logDirectory = Join-Path ([IO.Path]::GetTempPath()) ('ban-do-so-' + [Guid]::NewGuid().ToString('N'))

function Test-ListeningPort($Port) {
    $client = [System.Net.Sockets.TcpClient]::new()
    try {
        return $client.ConnectAsync('127.0.0.1', $Port).Wait(350) -and $client.Connected
    } catch {
        return $false
    } finally {
        $client.Dispose()
    }
}

function Test-ServiceReady($Service) {
    try {
        $response = $http.GetAsync($Service.Probe).GetAwaiter().GetResult()
        try {
            if (-not $response.IsSuccessStatusCode) { return $false }
            $body = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
            if ($Service.Name -eq 'Frontend') {
                return $body.Contains('id="birth-name"') -and $body.Contains('id="landing-title"')
            }

            $reading = ConvertFrom-Json -InputObject $body
            return $reading.topic.id -eq 'family' -and $reading.cycle.period -eq 'month' -and $reading.cycle.value -eq 6
        } finally {
            $response.Dispose()
        }
    } catch {
        return $false
    }
}

function Wait-ServiceReady($Service, [int]$Seconds, $Child = $null) {
    $timer = [Diagnostics.Stopwatch]::StartNew()
    while ($timer.Elapsed.TotalSeconds -lt $Seconds) {
        if ($null -ne $Child -and $Child.Process.HasExited) { return $false }
        if (Test-ServiceReady $Service) { return $true }
        Start-Sleep -Milliseconds 350
    }
    return $false
}

function Install-Dependencies($Service, [string]$ProjectPath) {
    $lock = Get-Item -LiteralPath (Join-Path $ProjectPath 'package-lock.json')
    $installed = Get-Item -LiteralPath (Join-Path $ProjectPath 'node_modules/.package-lock.json') -ErrorAction SilentlyContinue
    $bin = Join-Path $ProjectPath ("node_modules/.bin/{0}.cmd" -f $Service.Package)
    if ($null -ne $installed -and $installed.LastWriteTimeUtc -ge $lock.LastWriteTimeUtc -and (Test-Path -LiteralPath $bin -PathType Leaf)) { return }

    Write-Host ("Installing {0} dependencies..." -f $Service.Name)
    Push-Location -LiteralPath $ProjectPath
    try {
        & $npm ci --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw "npm ci failed in $ProjectPath (exit $LASTEXITCODE)." }
    } finally {
        Pop-Location
    }
}

function Start-DevProcess($Service, [string]$ProjectPath, [string]$Stdout, [string]$Stderr) {
    $previousEnvironment = @{}
    try {
        foreach ($name in $Service.Environment.Keys) {
            $previousEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
            [Environment]::SetEnvironmentVariable($name, $Service.Environment[$name], 'Process')
        }
        return Start-Process -FilePath $env:ComSpec -ArgumentList '/d', '/c', $Service.Command `
            -WorkingDirectory $ProjectPath -WindowStyle Hidden -PassThru `
            -RedirectStandardOutput $Stdout -RedirectStandardError $Stderr
    } finally {
        foreach ($name in $previousEnvironment.Keys) {
            [Environment]::SetEnvironmentVariable($name, $previousEnvironment[$name], 'Process')
        }
    }
}

try {
    foreach ($service in $services) {
        if (Test-ListeningPort $service.Port) {
            if (-not (Wait-ServiceReady $service -Seconds 12)) {
                throw "Port $($service.Port) is in use by another service or the project did not respond."
            }
            Write-Host ("{0} is already running on port {1}." -f $service.Name, $service.Port)
            continue
        }

        $projectPath = Join-Path $PSScriptRoot $service.Directory
        Install-Dependencies $service $projectPath
        if (-not (Test-Path -LiteralPath $logDirectory)) {
            New-Item -ItemType Directory -Path $logDirectory | Out-Null
        }
        $stdout = Join-Path $logDirectory ($service.Directory + '.out.log')
        $stderr = Join-Path $logDirectory ($service.Directory + '.err.log')
        Write-Host ("Starting {0} on port {1}..." -f $service.Name, $service.Port)
        $process = Start-DevProcess $service $projectPath $stdout $stderr
        $child = @{ Name = $service.Name; Process = $process; ErrorLog = $stderr; OutputLog = $stdout }
        $started.Add($child)

        if (-not (Wait-ServiceReady $service -Seconds 45 -Child $child)) {
            Get-Content -LiteralPath $stdout, $stderr -Tail 12 -ErrorAction SilentlyContinue
            throw "$($service.Name) did not start. Logs: $logDirectory"
        }
    }

    Write-Host "Web: $frontendUrl"
    Write-Host "API: $backendUrl/api/health"
    if (-not $NoBrowser) { Start-Process -FilePath $frontendUrl }

    if ($started.Count -gt 0) {
        Write-Host 'Press Ctrl+C to stop services started by this script.'
        Write-Host "Logs: $logDirectory"
        while ($true) {
            foreach ($child in $started) {
                if ($child.Process.HasExited) {
                    Get-Content -LiteralPath $child.OutputLog, $child.ErrorLog -Tail 12 -ErrorAction SilentlyContinue
                    throw "$($child.Name) exited. Logs: $logDirectory"
                }
            }
            Start-Sleep -Seconds 1
        }
    }
} finally {
    for ($index = $started.Count - 1; $index -ge 0; $index--) {
        $process = $started[$index].Process
        try {
            if (-not $process.HasExited) { & taskkill.exe /PID $process.Id /T /F 2>$null | Out-Null }
        } catch {
            Write-Warning "Could not stop $($started[$index].Name). Check PID $($process.Id)."
        } finally {
            $process.Dispose()
        }
    }
    $http.Dispose()
}
