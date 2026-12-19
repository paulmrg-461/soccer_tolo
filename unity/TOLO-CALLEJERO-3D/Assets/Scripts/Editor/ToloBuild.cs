using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace Tolo
{
    // Compilacion del juego desde el menu de Unity o por linea de comandos.
    //   Unity -batchmode -quit -projectPath . -executeMethod Tolo.ToloBuild.BuildWindowsFromCommandLine
    //   Unity -batchmode -quit -projectPath . -executeMethod Tolo.ToloBuild.BuildLinuxFromCommandLine
    public static class ToloBuild
    {
        private const string MainScene = "Assets/Scenes/Main.unity";

        [MenuItem("TOLO CALLEJERO/Compilar Windows x64")]
        public static void BuildWindows()
        {
            Build(BuildTarget.StandaloneWindows64, "Builds/Windows/ToloCallejero3D.exe");
        }

        [MenuItem("TOLO CALLEJERO/Compilar Linux x64")]
        public static void BuildLinux()
        {
            Build(BuildTarget.StandaloneLinux64, "Builds/Linux/ToloCallejero3D.x86_64");
        }

        public static void BuildWindowsFromCommandLine()
        {
            Build(BuildTarget.StandaloneWindows64, "Builds/Windows/ToloCallejero3D.exe");
        }

        public static void BuildLinuxFromCommandLine()
        {
            Build(BuildTarget.StandaloneLinux64, "Builds/Linux/ToloCallejero3D.x86_64");
        }

        private static void Build(BuildTarget target, string locationPathName)
        {
            PlayerSettings.productName = "TOLO CALLEJERO 3D";
            PlayerSettings.companyName = "DevPaul";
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
