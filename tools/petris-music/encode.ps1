# powershell -File tools/petris-music/encode.ps1 <folder with WAVs>: writes public/audio/petris/<theme>.mp3 with the encoder that is part of Windows
param([Parameter(Mandatory)][string]$Folder)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
[void][Windows.Media.Transcoding.MediaTranscoder, Windows.Media.Transcoding, ContentType = WindowsRuntime]
[void][Windows.Media.MediaProperties.MediaEncodingProfile, Windows.Media.MediaProperties, ContentType = WindowsRuntime]
$tasks = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq "AsTask" -and $_.GetParameters().Count -eq 1 }
$result = $tasks | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
$progress = $tasks | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1' } | Select-Object -First 1
function Wait-For($operation, $type) { $task = $result.MakeGenericMethod($type).Invoke($null, @($operation)); $task.Wait(); $task.Result }
$out = (Resolve-Path (Join-Path $PSScriptRoot "..\..\public\audio\petris")).Path
$target = Wait-For ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync($out)) ([Windows.Storage.StorageFolder])
foreach ($wav in Get-ChildItem $Folder -Filter *.wav) {
  $from = Wait-For ([Windows.Storage.StorageFile]::GetFileFromPathAsync($wav.FullName)) ([Windows.Storage.StorageFile])
  $to = Wait-For ($target.CreateFileAsync("$($wav.BaseName).mp3", [Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
  $profile = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateMp3([Windows.Media.MediaProperties.AudioEncodingQuality]::High)
  $profile.Audio.Bitrate = 160000; $profile.Audio.SampleRate = 44100
  $ready = Wait-For ([Windows.Media.Transcoding.MediaTranscoder]::new().PrepareFileTranscodeAsync($from, $to, $profile)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
  if (-not $ready.CanTranscode) { throw "$($wav.Name): $($ready.FailureReason)" }
  $progress.MakeGenericMethod([double]).Invoke($null, @($ready.TranscodeAsync())).Wait()
  "$($wav.BaseName) $((Get-Item (Join-Path $out "$($wav.BaseName).mp3")).Length)"
}
