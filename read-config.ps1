param(
    [string]$ProjectRoot = $PSScriptRoot
)

$settings = @{}
foreach ($relativePath in @('config.json', 'local/config.json')) {
    $path = Join-Path $ProjectRoot $relativePath
    if ($relativePath -eq 'local/config.json' -and -not (Test-Path -LiteralPath $path)) { continue }
    $json = Get-Content -LiteralPath $path -Raw -Encoding UTF8
    if (-not $json -or -not $json.TrimStart().StartsWith('{')) {
        throw "$relativePath 必须是 JSON 对象。"
    }
    $config = ConvertFrom-Json -InputObject $json
    foreach ($property in $config.PSObject.Properties) {
        $settings[$property.Name] = $property.Value
    }
}
[pscustomobject]$settings
