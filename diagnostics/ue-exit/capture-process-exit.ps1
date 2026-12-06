[CmdletBinding(DefaultParameterSetName = 'ByPath')]
param(
    [Parameter(ParameterSetName = 'ByPath')]
    [Alias('ProcessPath')]
    [string]$GamePath,

    [Parameter(Mandatory, ParameterSetName = 'ByName')]
    [ValidateNotNullOrEmpty()]
    [string]$ProcessName,

    [switch]$FollowRestarts
)

$ErrorActionPreference = 'Stop'
$dumper = Join-Path $PSScriptRoot 'tools\procdump64.exe'
if (-not (Test-Path -LiteralPath $dumper -PathType Leaf)) { throw "找不到 ProcDump：$dumper" }

function Get-NamedProcess {
    Get-Process -Name ([System.Management.Automation.WildcardPattern]::Escape($name)) -ErrorAction SilentlyContinue
}

function Find-TargetProcess {
    Get-NamedProcess | Where-Object { $_.Path -eq $targetPath }
}

function Select-OnlyProcess([Diagnostics.Process[]]$Candidates, [string]$Description) {
    if (-not $Candidates.Count) { throw "未找到运行中的进程：$Description。请先启动目标程序。" }
    if ($Candidates.Count -gt 1) {
        $ids = $Candidates.Id -join ', '
        throw "找到多个匹配的进程：$Description。PID：$ids。可用 -ProcessPath 指定完整路径；如果这些 PID 使用同一文件，请先保留一个目标实例。"
    }
    return $Candidates[0]
}

if ($PSCmdlet.ParameterSetName -eq 'ByName') {
    $name = $ProcessName.Trim() -replace '\.exe$', ''
    if (-not $name -or $name -match '[\\/:]') { throw '-ProcessName 需要进程名，例如 notepad 或 notepad.exe。' }
    $initialProcess = Select-OnlyProcess @(Get-NamedProcess) $ProcessName
    $targetPath = $initialProcess.Path
    if (-not $targetPath) { throw "无法读取 PID $($initialProcess.Id) 的可执行文件路径。请以能访问目标进程的帐户运行取证。" }
    $follow = $FollowRestarts.IsPresent
} else {
    $repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
    $config = & (Join-Path $repo 'read-config.ps1')
    $configuredTarget = -not $GamePath
    if ($configuredTarget) { $GamePath = $config.uePackagePath }
    if (-not $GamePath) { throw '未配置 uePackagePath。也可通过 -ProcessName 或 -ProcessPath 指定目标。' }
    $targetPath = (Get-Item -LiteralPath $GamePath).FullName
    if ($configuredTarget -and $targetPath -notmatch '\\Binaries\\Win64\\[^\\]+\.exe$') {
        throw '请将 uePackagePath 设为 Binaries\Win64 中的实际游戏程序。'
    }
    $name = [IO.Path]::GetFileNameWithoutExtension($targetPath)
    $initialProcess = Select-OnlyProcess @(Find-TargetProcess) $targetPath
    $follow = if ($PSBoundParameters.ContainsKey('FollowRestarts')) {
        $FollowRestarts.IsPresent
    } else {
        $config.autoRestartUE -eq $true
    }
}

$pdbPath = [IO.Path]::ChangeExtension($targetPath, '.pdb')
$targets = @($initialProcess)

function Invoke-ProcessCapture([Diagnostics.Process]$Target, [string]$Bundle, [string]$BuildPath) {
    $targetPid = $Target.Id
    $null = New-Item -Path $Bundle -ItemType Directory
    $trace = Join-Path $Bundle 'procdump.log'
    @(
        "UTC start=$([DateTime]::UtcNow.ToString('o'))"
        "Process PID=$targetPid"
        "Process start UTC=$($Target.StartTime.ToUniversalTime().ToString('o'))"
        "Process path=$targetPath"
        "EXE and PDB snapshot=$BuildPath"
    ) | Set-Content -LiteralPath $trace -Encoding UTF8

    Write-Host "监视进程 PID=$targetPid。取证目录：$Bundle"
    $originalEncoding = [Console]::OutputEncoding
    try {
        # ProcDump 在重定向输出时使用 UTF-16LE。
        [Console]::OutputEncoding = [Text.Encoding]::Unicode
        & $dumper -accepteula -mm -e -t -n 1 $targetPid $Bundle | ForEach-Object {
            $_ | Out-File -LiteralPath $trace -Append -Encoding UTF8
            if ($_ -notmatch '^\s*(?:\[[^\]]+\]\s*)?Exception:') { Write-Host $_ }
        }
        $dumpStatus = $LASTEXITCODE
    } finally {
        [Console]::OutputEncoding = $originalEncoding
    }

    $hasDump = @(Get-ChildItem -LiteralPath $Bundle -Filter '*.dmp' -File).Count -gt 0
    if (-not $hasDump) {
        Write-Warning "PID=$targetPid 未生成转储。ProcDump 返回码：$dumpStatus。请查看 $trace"
        if (-not $Target.HasExited) { return $false }
    }
    if ($follow -and -not $Target.HasExited) {
        Write-Host "已抓取 PID=$targetPid 的转储，等待该进程退出。"
        while (-not $Target.HasExited) { Start-Sleep -Milliseconds 500 }
    }
    if ($Target.HasExited) {
        ("Process exit UTC={0:o}; code=0x{1:X8} ({1})" -f $Target.ExitTime.ToUniversalTime(), $Target.ExitCode) |
            Out-File -LiteralPath $trace -Append -Encoding UTF8
    }
    return $true
}

$sessionStamp = [DateTime]::UtcNow.ToString('yyyyMMdd-HHmmss-fff')
$sessionPath = Join-Path $PSScriptRoot "captures\$sessionStamp-monitor-$PID"
$buildKey = $null
if ($follow) { Write-Host '已开启持续取证。同一路径的进程重新启动后将跟踪新 PID，按 Ctrl+C 停止。' }

do {
    $target = $targets[0]
    try {
        # 持有句柄，确保读取的是本次实例的退出状态。
        $null = $target.Handle
        $buildFiles = @(Get-Item -LiteralPath $targetPath)
        if (Test-Path -LiteralPath $pdbPath -PathType Leaf) {
            $buildFiles += Get-Item -LiteralPath $pdbPath
        }
        $currentBuildKey = ($buildFiles | ForEach-Object {
            '{0}:{1}:{2}' -f $_.Name, $_.Length, $_.LastWriteTimeUtc.Ticks
        }) -join '|'
        $stamp = [DateTime]::UtcNow.ToString('yyyyMMdd-HHmmss-fff')
        if ($currentBuildKey -ne $buildKey) {
            # 同一轮取证中，同版本的多个进程共用一份 EXE 和 PDB。
            $buildPath = Join-Path $sessionPath "build-$stamp"
            $null = New-Item -Path $buildPath -ItemType Directory -Force
            foreach ($file in $buildFiles) { Copy-Item -LiteralPath $file.FullName -Destination $buildPath }
            if ($buildFiles.Count -eq 1) { Write-Warning "当前包没有找到 PDB：$pdbPath" }
            $buildKey = $currentBuildKey
        }
        $bundle = Join-Path $sessionPath "$stamp-pid-$($target.Id)"
        $canContinue = Invoke-ProcessCapture $target $bundle $buildPath
        if (-not $follow -or -not $canContinue) { break }
    } finally {
        $target.Dispose()
    }

    Write-Host '等待同一路径的进程重新启动，可按 Ctrl+C 结束取证。'
    do {
        Start-Sleep -Milliseconds 500
        $targets = @(Find-TargetProcess)
    } until ($targets.Count -gt 0)
    $targets = @(Select-OnlyProcess $targets $targetPath)
} while ($true)
