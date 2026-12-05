<#
  serve-frontend.ps1 — tiny static web server for the GD-03 frontend (no Node, Python or installs required).
  Usage:   .\serve-frontend.ps1            (default port 5500)
           .\serve-frontend.ps1 -Port 8080
#>
param([int]$Port = 5500)

$root = Join-Path $PSScriptRoot "Frontend"
$mime = @{
  ".html"="text/html; charset=utf-8"; ".css"="text/css; charset=utf-8"; ".js"="text/javascript; charset=utf-8";
  ".json"="application/json; charset=utf-8"; ".svg"="image/svg+xml"; ".png"="image/png"; ".ico"="image/x-icon"; ".txt"="text/plain; charset=utf-8"
}

$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add("http://localhost:$Port/")
try { $listener.Start() } catch {
  Write-Host "Could not start on port $Port. Try: .\serve-frontend.ps1 -Port 8080" -ForegroundColor Red
  exit 1
}

Write-Host "GD-03 running at http://localhost:$Port/  (Ctrl+C to stop)" -ForegroundColor Cyan
Start-Process "http://localhost:$Port/"

try {
  while ($listener.IsListening) {
    $ctx  = $listener.GetContext()
    $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart("/")
    if ([string]::IsNullOrWhiteSpace($path)) { $path = "index.html" }
    $file = [System.IO.Path]::GetFullPath((Join-Path $root $path))

    if ($file.StartsWith($root) -and (Test-Path $file -PathType Leaf)) {
      $ext = [System.IO.Path]::GetExtension($file).ToLower()
      $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { "application/octet-stream" }
      $ctx.Response.Headers.Add("Cache-Control", "no-cache")
      $bytes = [System.IO.File]::ReadAllBytes($file)
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      $ctx.Response.StatusCode = 404
    }
    $ctx.Response.Close()
  }
} finally { $listener.Stop() }
