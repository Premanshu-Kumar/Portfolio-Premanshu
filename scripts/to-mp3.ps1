# Converts a WAV to a 128 kbps MP3 with the encoder built into Windows.
param([string]$From, [string]$To)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Media.Transcoding.MediaTranscoder, Windows.Media, ContentType = WindowsRuntime]
$null = [Windows.Media.MediaProperties.MediaEncodingProfile, Windows.Media, ContentType = WindowsRuntime]
$methods = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 }
function Wait-Result($op, $type) {
  $m = $methods | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
  $task = $m.MakeGenericMethod($type).Invoke($null, @($op)); $task.Wait(); $task.Result
}
function Wait-Progress($op) {
  $m = $methods | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1' } | Select-Object -First 1
  $m.MakeGenericMethod([double]).Invoke($null, @($op)).Wait()
}
$To = [IO.Path]::GetFullPath((Join-Path (Get-Location) $To))
[IO.File]::WriteAllBytes($To, @())
$source = Wait-Result ([Windows.Storage.StorageFile]::GetFileFromPathAsync((Resolve-Path $From).Path)) ([Windows.Storage.StorageFile])
$target = Wait-Result ([Windows.Storage.StorageFile]::GetFileFromPathAsync($To)) ([Windows.Storage.StorageFile])
$mp3 = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateMp3([Windows.Media.MediaProperties.AudioEncodingQuality]::Medium)
$job = Wait-Result ([Windows.Media.Transcoding.MediaTranscoder]::new().PrepareFileTranscodeAsync($source, $target, $mp3)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
if (-not $job.CanTranscode) { throw "Cannot convert: $($job.FailureReason)" }
Wait-Progress ($job.TranscodeAsync())
Write-Output "$To $((Get-Item $To).Length) bytes, $($mp3.Audio.Bitrate) bps"
