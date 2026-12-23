using System;
using UnityEngine;

namespace Tolo
{
    [Serializable]
    public class ToloMatchRecord
    {
        public int[] score = new int[2];
        public int winner;
        public string mode = "";
        public string[] teams = new string[2];
    }

    [Serializable]
    public class ToloRecords
    {
        public int matches;
        public int wins;
        public int goals;
        public int cups;
        public int penaltyWins;
        public int winStreak;
        public int bestWinStreak;
        public int challengesDone;
        public int careerAssists;
        public int careerSaves;
        public int careerKills;
        public int careerCleanSheets;
        public int careerPenaltiesWon;
        public bool[] achievements = new bool[11];
        public bool[] venuesVisited = new bool[8];
        public int[] medals = new int[7]; // 1 bronce · 2 plata · 3 oro por reto
        public ToloMatchRecord[] history = new ToloMatchRecord[0];

        public int AchievementCount()
        {
            int n = 0;
            if (achievements != null)
                for (int i = 0; i < achievements.Length; i++) if (achievements[i]) n++;
            return n;
        }

        public int MedalCount()
        {
            int n = 0;
            if (medals != null)
                for (int i = 0; i < medals.Length; i++) if (medals[i] > 0) n++;
            return n;
        }

        public int VenueCount()
        {
            int n = 0;
            if (venuesVisited != null)
                for (int i = 0; i < venuesVisited.Length; i++) if (venuesVisited[i]) n++;
            return n;
        }

        public string HistoryLine(int max = 3)
        {
            if (history == null || history.Length == 0) return "";
            string outText = "ÚLTIMOS: ";
            int n = 0;
            for (int i = 0; i < history.Length && n < max; i++)
            {
                ToloMatchRecord h = history[i];
                if (h == null || h.score == null || h.score.Length < 2) continue;
                string a = (h.teams != null && h.teams.Length > 0 && h.teams[0] != null) ? h.teams[0] : "A";
                string b = (h.teams != null && h.teams.Length > 1 && h.teams[1] != null) ? h.teams[1] : "B";
                string res = h.winner < 0 ? "EMPATE" : "GANA " + (h.winner == 0 ? a : b);
                string mode = h.mode == "copa" ? " · COPA" : (h.mode == "penales" ? " · PENALES" : "");
                if (n > 0) outText += "  ·  ";
                outText += a + " " + h.score[0] + " - " + h.score[1] + " " + b + " (" + res + mode + ")";
                n++;
            }
            return n > 0 ? outText : "";
        }

        public string CareerRank()
        {
            float score = wins * 2f + goals * 0.25f + cups * 5f + AchievementCount() * 1.5f;
            if (score >= 40f) return "LEYENDA DEL BARRIO";
            if (score >= 24f) return "IDOLO DEL BARRIO";
            if (score >= 14f) return "CAPITAN DEL BARRIO";
            if (score >= 6f) return "FIGURA DEL BARRIO";
            return "PATEADOR DE BARRIO";
        }
    }

    [Serializable]
    public class ToloSettings
    {
        public float music = 0.55f;
        public float sfx = 0.85f;
        public float voice = 0.9f;
        public bool subtitles = true;
        public bool showBanners = true;
        public bool screenShake = true;
        public bool vibration = true;
        public bool autoSwitch = true;
        public int difficulty = 1;      // 0 facil, 1 normal, 2 duro
        public int duration = 180;      // 120, 180, 300
        public bool particles = true;
        public bool reducedMotion = false;
        public bool performanceMode = false;
        public int graphicsQuality = 0; // 0 auto, 1 alto, 2 medio, 3 bajo
        public bool batterySaver = false;
        public bool showFps = false;
        public int fpsLimit = 120;      // 30, 60, 120
        public float touchScale = 1f;   // 0.75 .. 1.35
        public float touchOpacity = 1f; // 0.35 .. 1
        public bool leftHanded = false;
        public bool aimAssist = false;
        public bool blood = true;
        public float cameraZoom = 1f;   // 0.8 .. 1.3
        public bool highContrast = false;
        public int[] keyRemap = new int[0];
        public int version = 12;
        public int mode = 0;            // 0 amistoso, 1 practica, 2 penales (fase inicial)
        public int challengeIndex = 0;  // 0..6 retos de practica
        public int venue = 0;
        public int weather = 0;         // 0 auto, 1 noche, 2 lluvia, 3 atardecer
        public int teamA = 0;
        public int teamB = 1;
        public int cameraMode = 0;
        public bool cupMode = false;
        public int cupStage = 0;          // 0 cuartos, 1 semifinal, 2 final
        public int cupHumanPreset = 1;
        public int cupOpponentPreset = 2;
        public int teamAColor = -1;
        public int teamAAccent = -1;
        public int teamBColor = -1;
        public int teamBAccent = -1;
        public int teamACrest = 0;
        public int teamBCrest = 0;
        public string teamAName = "";
        public string teamAShort = "";
        public string teamBName = "";
        public string teamBShort = "";
        public ToloRecords records = new ToloRecords();

        private const string Key = "ToloCallejeroUnitySettings_v1";

        public static ToloSettings Load()
        {
            try
            {
                string json = PlayerPrefs.GetString(Key, "");
                if (!string.IsNullOrEmpty(json))
                {
                    ToloSettings data = JsonUtility.FromJson<ToloSettings>(json);
                    if (data != null)
                    {
                        if (data.records == null) data.records = new ToloRecords();
                        if (data.records.achievements == null || data.records.achievements.Length != 11)
                            data.records.achievements = new bool[11];
                        if (data.records.venuesVisited == null || data.records.venuesVisited.Length != 8)
                            data.records.venuesVisited = new bool[8];
                        if (data.records.medals == null || data.records.medals.Length != 7)
                            data.records.medals = new int[7];
                        if (data.records.history == null)
                            data.records.history = new ToloMatchRecord[0];
                        if (data.records.winStreak < 0) data.records.winStreak = 0;
                        if (data.records.bestWinStreak < data.records.winStreak) data.records.bestWinStreak = data.records.winStreak;
                        data.teamA = Mathf.Clamp(data.teamA, 0, ToloData.Teams.Length - 1);
                        data.teamB = Mathf.Clamp(data.teamB, 0, ToloData.Teams.Length - 1);
                        if (data.teamA == data.teamB) data.teamB = (data.teamA + 1) % ToloData.Teams.Length;
                        data.venue = Mathf.Clamp(data.venue, 0, ToloData.Venues.Length - 1);
                        data.difficulty = Mathf.Clamp(data.difficulty, 0, 2);
                        data.mode = Mathf.Clamp(data.mode, 0, 2);
                        data.cameraMode = Mathf.Clamp(data.cameraMode, 0, 3);
                        data.cupStage = Mathf.Clamp(data.cupStage, 0, 2);
                        data.cupHumanPreset = Mathf.Clamp(data.cupHumanPreset, 0, ToloData.Teams.Length - 1);
                        data.cupOpponentPreset = Mathf.Clamp(data.cupOpponentPreset, 0, ToloData.Teams.Length - 1);
                        if (data.cupHumanPreset == data.cupOpponentPreset)
                            data.cupOpponentPreset = (data.cupHumanPreset + 1) % ToloData.Teams.Length;
                        data.teamAColor = Mathf.Clamp(data.teamAColor, -1, 11);
                        data.teamAAccent = Mathf.Clamp(data.teamAAccent, -1, 11);
                        data.teamBColor = Mathf.Clamp(data.teamBColor, -1, 11);
                        data.teamBAccent = Mathf.Clamp(data.teamBAccent, -1, 11);
                        data.teamACrest = Mathf.Clamp(data.teamACrest, 0, 5);
                        data.teamBCrest = Mathf.Clamp(data.teamBCrest, 0, 5);
                        if (data.version < 2)
                        {
                            data.particles = true;
                            data.reducedMotion = false;
                            data.showFps = false;
                            data.fpsLimit = 120;
                            data.touchScale = 1f;
                            data.leftHanded = false;
                        }
                        if (data.version < 3)
                        {
                            data.aimAssist = false;
                            data.blood = true;
                            data.cameraZoom = 1f;
                        }
                        if (data.version < 4)
                        {
                            data.teamAName = "";
                            data.teamAShort = "";
                            data.teamBName = "";
                            data.teamBShort = "";
                        }
                        if (data.version < 5) data.challengeIndex = 0;
                        data.challengeIndex = Mathf.Clamp(data.challengeIndex, 0, 6);
                        if (data.version < 6) data.highContrast = false;
                        if (data.version < 7) data.touchOpacity = 1f;
                        if (data.version < 8) data.keyRemap = ToloData.DefaultKeyRemap();
                        if (data.version < 9) data.performanceMode = false;
                        if (data.version < 11) data.showBanners = true;
                        if (data.version < 12) { data.graphicsQuality = 0; data.batterySaver = false; }
                        data.graphicsQuality = Mathf.Clamp(data.graphicsQuality, 0, 3);
                        if (data.version < 10)
                        {
                            if (data.weather == 1) data.weather = 0;
                            else if (data.weather == 2) data.weather = 3;
                            else if (data.weather == 3) data.weather = 1;
                        }
                        data.weather = Mathf.Clamp(data.weather, 0, 3);
                        if (data.keyRemap == null || data.keyRemap.Length != ToloData.KeyMaps.Length * 10)
                            data.keyRemap = ToloData.DefaultKeyRemap();
                        else
                        {
                            int[] defKeys = ToloData.DefaultKeyRemap();
                            for (int k = 0; k < data.keyRemap.Length; k++)
                            {
                                int val = data.keyRemap[k];
                                if (val == 0 || !System.Enum.IsDefined(typeof(KeyCode), val)) data.keyRemap[k] = defKeys[k];
                            }
                        }
                        if (data.teamAName == null) data.teamAName = "";
                        if (data.teamAShort == null) data.teamAShort = "";
                        if (data.teamBName == null) data.teamBName = "";
                        if (data.teamBShort == null) data.teamBShort = "";
                        data.teamAName = data.teamAName.Trim();
                        data.teamAShort = data.teamAShort.Trim();
                        data.teamBName = data.teamBName.Trim();
                        data.teamBShort = data.teamBShort.Trim();
                        if (data.teamAName.Length > 22) data.teamAName = data.teamAName.Substring(0, 22);
                        if (data.teamAShort.Length > 6) data.teamAShort = data.teamAShort.Substring(0, 6);
                        if (data.teamBName.Length > 22) data.teamBName = data.teamBName.Substring(0, 22);
                        if (data.teamBShort.Length > 6) data.teamBShort = data.teamBShort.Substring(0, 6);
                        data.version = 12;
                        if (data.touchScale <= 0.01f) data.touchScale = 1f;
                        data.touchScale = Mathf.Clamp(data.touchScale, 0.75f, 1.35f);
                        if (data.cameraZoom <= 0.01f) data.cameraZoom = 1f;
                        data.cameraZoom = Mathf.Clamp(data.cameraZoom, 0.8f, 1.3f);
                        if (data.touchOpacity <= 0.01f) data.touchOpacity = 1f;
                        data.touchOpacity = Mathf.Clamp(data.touchOpacity, 0.35f, 1f);
                        if (data.fpsLimit != 30 && data.fpsLimit != 60 && data.fpsLimit != 120) data.fpsLimit = 120;
                        return data;
                    }
                }
            }
            catch (Exception)
            {
                // Si el guardado esta corrupto se regenera con valores seguros.
            }
            return new ToloSettings();
        }

        public void Save()
        {
            try
            {
                PlayerPrefs.SetString(Key, JsonUtility.ToJson(this));
                PlayerPrefs.Save();
            }
            catch (Exception)
            {
            }
        }

        public void Unlock(int index)
        {
            if (records == null) records = new ToloRecords();
            if (records.achievements == null || records.achievements.Length != 11)
                records.achievements = new bool[11];
            if (index >= 0 && index < records.achievements.Length && !records.achievements[index])
            {
                records.achievements[index] = true;
                Save();
            }
        }

        public bool IsUnlocked(int index)
        {
            return records != null && records.achievements != null &&
                   index >= 0 && index < records.achievements.Length && records.achievements[index];
        }

        public string DifficultyName()
        {
            return difficulty == 0 ? "FACIL" : difficulty == 2 ? "DURO" : "NORMAL";
        }

        public string ModeName()
        {
            if (cupMode) return "COPA";
            return mode == 0 ? "AMISTOSO" : mode == 1 ? "PRACTICA" : "PENALES";
        }
    }
}
