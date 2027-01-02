$ErrorActionPreference='Stop'
node scripts/platform/exact-vectors.mjs
if ($LASTEXITCODE) {throw 'ArkTS engine mismatch'}
$dir = (Resolve-Path 'test-results/apps/vectors').Path
$utf = New-Object System.Text.UTF8Encoding($false)
$java = Join-Path $env:CYB_TOOLCHAIN_ROOT 'jdk-21\bin'
$net = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
[IO.File]::WriteAllText("$dir\Check.java", @'
package cn.cybmath.app;
import java.nio.file.*;
class Check {
 public static void main(String[] a)throws Exception {
   int n=0;
   for(String line : Files.readAllLines(Path.of(a[0]))) {
     String[] f=line.split("\\|");String v;
     try {v=Exact.compute(f[0]);} catch(IllegalArgumentException e) {v="!"+e.getMessage();}
     if(!v.replace('\n','~').equals(f[1])) throw new Exception(f[0]+" => "+v);
     n++;
   }
   System.out.println("PASS Java "+n);
 }
}
'@,$utf)
[IO.File]::WriteAllText("$dir\Check.cs", @'
using System;
using System.IO;
class Check {
 public static void Main(string[] a) {
   int n=0;
   foreach(string line in File.ReadAllLines(a[0])) {
     string[] f=line.Split('|');string v;
     try {v=Exact.Compute(f[0]);}catch(ArgumentException e){v="!"+e.Message;}
     if(v.Replace('\n','~')!=f[1])throw new Exception(f[0]+" => "+v);
     n++;
   }
   Console.WriteLine("PASS C# "+n);
 }
}
'@,$utf)
& "$java\javac.exe" -encoding UTF-8 -d $dir work/cyb-math-apk-offline/android/app/src/main/java/cn/cybmath/app/Exact.java "$dir\Check.java"
if ($LASTEXITCODE) {throw 'Java compilation failed'}
& "$java\java.exe" -cp $dir cn.cybmath.app.Check "$dir\cases.txt"
if ($LASTEXITCODE) {throw 'Java mismatch'}
& "$net\csc.exe" /nologo /codepage:65001 /r:System.Numerics.dll "/out:$dir\Check.exe" (Resolve-Path work/cyb-math-exe-offline/native/Exact.cs).Path "$dir\Check.cs"
if ($LASTEXITCODE) {throw 'C# compilation failed'}
& "$dir\Check.exe" "$dir\cases.txt"
if ($LASTEXITCODE) {throw 'C# mismatch'}
