using System.IO;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace Tolo
{
    // Compilacion del juego desde el menu de Unity o por linea de comandos.
    //   Unity -batchmode -quit -projectPath . -buildTarget StandaloneWindows64 -executeMethod Tolo.ToloBuild.BuildWindowsFromCommandLine
    //   Unity -batchmode -quit -projectPath . -buildTarget Android -executeMethod Tolo.ToloBuild.BuildAndroidFromCommandLine
    //   Unity -batchmode -quit -projectPath . -executeMethod Tolo.ToloBuild.BuildLinuxFromCommandLine
    public static class ToloBuild
    {
        private const string MainScene = "Assets/Scenes/Main.unity";
        private const string AndroidAppId = "com.devpaul.tolocallejero3d";

        [MenuItem("TOLO CALLEJERO/Compilar Windows x64")]
        public static void BuildWindows()
        {
            ConfigureDesktop();
            Build(BuildTarget.StandaloneWindows64, "Builds/Windows/ToloCallejero3D.exe");
        }

        [MenuItem("TOLO CALLEJERO/Compilar Android APK")]
        public static void BuildAndroid()
        {
            ConfigureAndroid();
            Build(BuildTarget.Android, "Builds/Android/ToloCallejero3D.apk");
        }

        [MenuItem("TOLO CALLEJERO/Compilar Linux x64")]
        public static void BuildLinux()
        {
            ConfigureDesktop();
            Build(BuildTarget.StandaloneLinux64, "Builds/Linux/ToloCallejero3D.x86_64");
        }

        public static void BuildWindowsFromCommandLine()
        {
            BuildWindows();
        }

        public static void BuildAndroidFromCommandLine()
        {
            BuildAndroid();
        }

        public static void BuildLinuxFromCommandLine()
        {
            BuildLinux();
        }

        private static void ConfigureDesktop()
        {
            // El modulo Windows instalado es Windows Build Support (Mono).
            PlayerSettings.SetScriptingBackend(NamedBuildTarget.Standalone, ScriptingImplementation.Mono2x);
            PlayerSettings.defaultScreenWidth = 1280;
            PlayerSettings.defaultScreenHeight = 720;
            PlayerSettings.fullScreenMode = FullScreenMode.Windowed;
            PlayerSettings.resizableWindow = true;
        }

        private static void ConfigureAndroid()
        {
            PlayerSettings.SetApplicationIdentifier(NamedBuildTarget.Android, AndroidAppId);
            PlayerSettings.bundleVersion = "1.0.0";
            PlayerSettings.Android.bundleVersionCode = 1;
            PlayerSettings.Android.minSdkVersion = AndroidSdkVersions.AndroidApiLevel25;
            PlayerSettings.Android.targetSdkVersion = AndroidSdkVersions.AndroidApiLevelAuto;
            // IL2CPP es el unico backend con soporte ARM64 en Unity 6.3 (Mono solo arma v7).
            PlayerSettings.SetScriptingBackend(NamedBuildTarget.Android, ScriptingImplementation.IL2CPP);
            PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARMv7 | AndroidArchitecture.ARM64;
            PlayerSettings.Android.buildApkPerCpuArchitecture = false;
            PlayerSettings.Android.forceInternetPermission = true;
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.LandscapeLeft;
            EditorUserBuildSettings.buildAppBundle = false;
        }

        private static void Build(BuildTarget target, string locationPathName)
        {
            PlayerSettings.productName = "TOLO CALLEJERO 3D";
            PlayerSettings.companyName = "DevPaul";
            string projectRoot = Path.GetDirectoryName(Application.dataPath);
            locationPathName = Path.Combine(projectRoot, locationPathName);
            Directory.CreateDirectory(Path.GetDirectoryName(locationPathName));

            BuildPlayerOptions options = new BuildPlayerOptions();
            options.scenes = new[] { MainScene };
            options.locationPathName = locationPathName;
            options.target = target;
            options.options = BuildOptions.None;

            BuildReport report = BuildPipeline.BuildPlayer(options);
            if (report == null)
            {
                Debug.LogError("[TOLO] BuildPipeline no devolvio reporte.");
                throw new System.Exception("BuildPipeline.BuildPlayer devolvio null");
            }
            Debug.Log("[TOLO] Resultado: " + report.summary.result + " · tamano: " + report.summary.totalSize + " bytes · salida: " + locationPathName);
            if (report.summary.result != BuildResult.Succeeded)
            {
                throw new System.Exception("[TOLO] La compilacion fallo: " + report.summary.result);
            }
        }
    }
}
