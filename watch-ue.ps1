param(
    [Parameter(Mandatory)][int]$LauncherId,
    [Parameter(Mandatory)][string]$LauncherPath,
    [Parameter(Mandatory)][string]$LogFile,
    [switch]$AutoRestart
)
$ErrorActionPreference = 'Stop'
function Write-Record([string]$Message) {
    $line = '[{0}] {1}' -f [DateTime]::UtcNow.ToString('yyyy-MM-ddTHH:mm:ss.fffZ'), $Message
    Add-Content -LiteralPath $LogFile -Value $line -Encoding UTF8
}

function Get-GameProcess([int]$LauncherId) {
    $game = $null
    $root = Split-Path -Parent $LauncherPath
    if ($root -match '\\Binaries\\Win64$') {
        $game = [Diagnostics.Process]::GetProcessById($LauncherId)
    } else {
        # 外层启动程序和实际游戏可能同名，用父 PID 与包内路径共同识别。
        $deadline = [DateTime]::UtcNow.AddMinutes(2)
        do {
            $children = Get-CimInstance Win32_Process -Filter "ParentProcessId=$LauncherId"
            foreach ($child in $children) {
                $path = $child.ExecutablePath
                if ($path -and $path.StartsWith(($root + '\'), [StringComparison]::OrdinalIgnoreCase) -and
                    $path -match '\\Binaries\\Win64\\[^\\]+\.exe$') {
                    $game = [Diagnostics.Process]::GetProcessById($child.ProcessId)
                    break
                }
            }
            if (-not $game) { Start-Sleep -Milliseconds 300 }
        } until ($game -or [DateTime]::UtcNow -ge $deadline)
    }
    if (-not $game) { throw '两分钟内未捕获实际游戏进程，本次无法判定退出码。' }
    return $game
}

function Watch-GameProcess($game) {
    # 持有句柄，以便游戏退出后仍能读取系统记录的退出时间和退出码。
    $null = $game.Handle
    Write-Record ("已捕获游戏 PID={0}，启动时间={1:o}，路径={2}" -f $game.Id, $game.StartTime.ToUniversalTime(), $game.MainModule.FileName)
    while (-not $game.WaitForExit(60000)) {
        $game.Refresh()
        if (-not $game.HasExited) {
            Write-Record ("游戏进程存活 PID={0}，专用内存={1:N0} MiB，工作集={2:N0} MiB，累计 CPU={3:N1} 秒" -f $game.Id, ($game.PrivateMemorySize64 / 1MB), ($game.WorkingSet64 / 1MB), $game.TotalProcessorTime.TotalSeconds)
        }
    }
    Write-Record ("游戏进程退出 PID={0}，系统退出时间={1:o}，退出码=0x{2:X8} ({2})" -f $game.Id, $game.ExitTime.ToUniversalTime(), $game.ExitCode)
}

try {
    $delay = 3
    while ($true) {
        Write-Record "开始监视，启动进程 PID=$LauncherId，路径=$LauncherPath"
        $game = Get-GameProcess $LauncherId
        try {
            Watch-GameProcess $game
            if (($game.ExitTime - $game.StartTime).TotalMinutes -ge 5) { $delay = 3 }
        } finally {
            $game.Dispose()
        }
        if (-not $AutoRestart) {
            if ($env:UE_EXIT_NOTICE) {
                [IO.File]::WriteAllText($env:UE_EXIT_NOTICE, '')
                Write-Record '自动拉起已关闭，已发出停止网页重连通知。'
            }
            break
        }
        do {
            Write-Record "自动拉起已开启，将在 $delay 秒后启动 UE。"
            Start-Sleep -Seconds $delay
            $delay = [Math]::Min(60, $delay * 2)
            $launcher = $null
            try {
                $launcher = Start-Process -FilePath $LauncherPath -ArgumentList $env:UE_RESTART_ARGUMENTS -WorkingDirectory (Split-Path -Parent $LauncherPath) -WindowStyle Hidden -PassThru
            } catch {
                Write-Record "启动 UE 失败：$($_.Exception.Message)"
            }
        } until ($launcher)
        $LauncherId = $launcher.Id
        $launcher.Dispose()
    }
} catch {
    Write-Record "监视未完成：$($_.Exception.Message)"
}
