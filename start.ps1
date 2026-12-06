$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
$serverDirectory = Join-Path $projectRoot 'server'
$serverProcess = $null
$ueProcess = $null

try {
    $config = & (Join-Path $projectRoot 'read-config.ps1')
    if ($config.uePackagePath -isnot [string] -or [string]::IsNullOrWhiteSpace($config.uePackagePath)) {
        throw '请在 local/config.json 中将 uePackagePath 设为 UE 可执行文件的完整绝对路径。'
    }
    foreach ($name in @('httpPort', 'streamerPort')) {
        $port = $config.$name
        if (($port -isnot [int] -and $port -isnot [long]) -or $port -lt 1 -or $port -gt 65535) {
            throw "config.json 中的 $name 必须是 1～65535 的整数。"
        }
    }
    $httpPort = $config.httpPort
    $streamerPort = $config.streamerPort
    if ($httpPort -eq $streamerPort) { throw 'httpPort 与 streamerPort 不能相同。' }
    if ($config.ueSignallingHost -isnot [string] -or [string]::IsNullOrWhiteSpace($config.ueSignallingHost)) {
        throw 'config.json 中的 ueSignallingHost 必须是非空地址。'
    }
    if ($config.ueArguments -isnot [array] -or @($config.ueArguments | Where-Object { $_ -isnot [string] -or [string]::IsNullOrWhiteSpace($_) }).Count) {
        throw 'config.json 中的 ueArguments 必须是非空字符串数组。'
    }
    if (@($config.ueArguments | Where-Object { $_ -like '-PixelStreamingURL=*' }).Count) {
        throw 'ueArguments 不应包含 -PixelStreamingURL；它由地址和端口自动生成。'
    }
    if (-not [System.IO.Path]::IsPathRooted($config.uePackagePath) -or -not [System.IO.Path]::GetPathRoot($config.uePackagePath).EndsWith('\')) {
        throw 'config.json 中的 uePackagePath 必须是可执行文件的完整绝对路径。'
    }
    $ueExecutable = [System.IO.Path]::GetFullPath($config.uePackagePath)
    Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
public static class ProcessLifetime {
    [StructLayout(LayoutKind.Sequential)]
    struct BasicLimits {
        public long ProcessTime, JobTime;
        public uint Flags;
        public UIntPtr MinWorkingSet, MaxWorkingSet;
        public uint ActiveProcessLimit;
        public UIntPtr Affinity;
        public uint PriorityClass, SchedulingClass;
    }
    [StructLayout(LayoutKind.Sequential)]
    struct IoCounters {
        public ulong ReadCount, WriteCount, OtherCount, ReadBytes, WriteBytes, OtherBytes;
    }
    [StructLayout(LayoutKind.Sequential)]
    struct ExtendedLimits {
        public BasicLimits Basic;
        public IoCounters Io;
        public UIntPtr ProcessMemory, JobMemory, PeakProcessMemory, PeakJobMemory;
    }
    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    static extern IntPtr CreateJobObject(IntPtr attributes, string name);
    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool SetInformationJobObject(IntPtr job, int infoClass, ref ExtendedLimits info, uint length);
    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);
    [DllImport("kernel32.dll")]
    static extern IntPtr GetCurrentProcess();
    static IntPtr job;
    public static void Attach() {
        job = CreateJobObject(IntPtr.Zero, null);
        if (job == IntPtr.Zero) throw new Win32Exception();
        var limits = new ExtendedLimits();
        limits.Basic.Flags = 0x2000;
        if (!SetInformationJobObject(job, 9, ref limits, (uint)Marshal.SizeOf(limits))) throw new Win32Exception();
        if (!AssignProcessToJobObject(job, GetCurrentProcess())) throw new Win32Exception();
    }
}
'@
    [ProcessLifetime]::Attach()
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        throw '找不到 Node.js，请先安装 Node.js。'
    }
    if (-not (Test-Path -LiteralPath (Join-Path $serverDirectory 'node_modules\ws'))) {
        throw '缺少服务依赖，请先在 server 目录执行 npm ci。'
    }
    if (-not (Test-Path -LiteralPath $ueExecutable -PathType Leaf)) {
        throw "找不到 UE 程序：$ueExecutable"
    }
    foreach ($port in @($httpPort, $streamerPort)) {
        if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
            throw "端口 $port 已被占用，请先释放该端口。"
        }
    }

    if ($config.PSObject.Properties['autoRestartUE'] -and $config.autoRestartUE -isnot [bool]) {
        throw 'autoRestartUE 必须为 true 或 false。'
    }
    # 每次启动使用独立退出标记，旧会话不会影响新会话。
    $env:UE_EXIT_NOTICE = Join-Path ([IO.Path]::GetTempPath()) ('pixel-streaming-' + [guid]::NewGuid().ToString('N') + '.exited')
    $env:HTTP_PORT = [string]$httpPort
    $env:STREAMER_PORT = [string]$streamerPort
    $serverProcess = Start-Process -FilePath (Get-Command node).Source -ArgumentList 'server.js' -WorkingDirectory $serverDirectory -NoNewWindow -PassThru
    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        if ($serverProcess.HasExited) { throw '服务进程启动失败。' }
        try {
            $null = Invoke-RestMethod -Uri "http://127.0.0.1:$httpPort/status" -TimeoutSec 1
            $ready = $true
            break
        } catch {
            Start-Sleep -Milliseconds 300
        }
    }
    if (-not $ready) { throw '服务启动超时，请检查端口和 Node.js 环境。' }

    $ueArguments = @("-PixelStreamingURL=ws://$($config.ueSignallingHost):$streamerPort") + @($config.ueArguments)
    Write-Host "UE 启动参数：$($ueArguments -join ' ')"
    $ueProcess = Start-Process -FilePath $ueExecutable -ArgumentList $ueArguments -WorkingDirectory (Split-Path $ueExecutable) -WindowStyle Hidden -PassThru
    $diagnosticLog = Join-Path $projectRoot ('logs\ue-process-{0}-{1}.log' -f [DateTime]::UtcNow.ToString('yyyy-MM-ddTHH-mm-ssZ'), $serverProcess.Id)
    $watchScript = Join-Path $projectRoot 'watch-ue.ps1'
    try {
        $watchArgs = '-NoProfile -ExecutionPolicy Bypass -File "{0}" -LauncherId {1} -LauncherPath "{2}" -LogFile "{3}"' -f $watchScript, $ueProcess.Id, $ueExecutable, $diagnosticLog
        $env:UE_RESTART_ARGUMENTS = $ueArguments -join ' '
        if ($config.autoRestartUE) { $watchArgs += ' -AutoRestart' }
        Start-Process -FilePath "$PSHOME\powershell.exe" -ArgumentList $watchArgs -WindowStyle Hidden
        Write-Host "UE 进程诊断日志：$diagnosticLog"
    } catch {
        Write-Warning "UE 进程监视未启动：$($_.Exception.Message)"
    }
    Write-Host "打开 http://127.0.0.1:$httpPort/status 查看 UE 连接状态。"
    Write-Host "信令日志目录：$(Join-Path $projectRoot 'logs')"
    Write-Host "公开播放器：http://127.0.0.1:$httpPort/"
    if (Test-Path -LiteralPath (Join-Path $projectRoot 'local/web/index.html') -PathType Leaf) {
        Write-Host "本地定制页：双击 local\web\index.html 或 local\web\clean.html。信令地址设在 local\web\project.js。"
    }
    Write-Host '按 Enter 结束本次启动的服务和 UE。'
    Read-Host | Out-Null
    Add-Content -LiteralPath $diagnosticLog -Encoding UTF8 -ErrorAction SilentlyContinue -Value ("[{0:o}] 启动器收到 Enter，开始结束本次会话。" -f [DateTime]::UtcNow)
} catch {
    Write-Host "启动失败：$($_.Exception.Message)" -ForegroundColor Red
    Read-Host '按 Enter 退出' | Out-Null
} finally {
    if ($ueProcess -and -not $ueProcess.HasExited) { Stop-Process -Id $ueProcess.Id }
    if ($serverProcess -and -not $serverProcess.HasExited) { Stop-Process -Id $serverProcess.Id }
    if ($env:UE_EXIT_NOTICE -and (Test-Path -LiteralPath $env:UE_EXIT_NOTICE)) {
        Remove-Item -LiteralPath $env:UE_EXIT_NOTICE -ErrorAction SilentlyContinue
    }
}
