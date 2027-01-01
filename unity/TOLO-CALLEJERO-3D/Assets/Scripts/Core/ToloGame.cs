using System.Collections.Generic;
using UnityEngine;

namespace Tolo
{
    public class ToloPenalty
    {
        public int[] scored = new int[2];
        public int[] kicksTaken = new int[2];
        public int turn;
        public bool sudden;
        public string phase = "ready";
        public float timer;
        public float charge;
        public float aim;
        public int aimDir;
        public float resultTimer;
        public float flightTimer;
        public List<string>[] history = { new List<string>(), new List<string>() };
        public ToloPlayer kicker;
        public ToloPlayer keeper;
        public string result;
        public float keeperTargetZ;
        public bool keeperDive;
        public float keeperKickZ;
        public bool resolved;
    }

    public class ToloPenaltyResult
    {
        public int[] score = new int[2];
        public int winner;
        public List<string>[] history;
    }

    public class ToloTutorial
    {
        public int step;
        public float move;
        public bool done;
    }

    // ============================================================
    //  TOLO CALLEJERO 3D - nucleo del juego en Unity/C#
    //  Estado del partido, jugadores, pelota, objetos, perro Trosky,
    //  enfermera, penales, camara, audio, frases y HUD.
    // ============================================================
    public class ToloGame : MonoBehaviour
    {
        public const string StateMenu = "menu";
        public const string StateCountdown = "countdown";
        public const string StatePlay = "play";
        public const string StateGoal = "goal";
        public const string StateReplay = "replay";
        public const string StatePaused = "paused";
        public const string StateEnded = "ended";
        public const string StatePenalties = "penalties";

        public static ToloGame Instance;

        public static readonly string[] DogSpawn =
        {
            "¡Guau! ¿Quien dijo Trosky?", "Se solto el perro del barrio",
            "Trosky vino por su hueso... o por la pelota", "Ahi viene el perro mas vivo de la cuadra",
        };
        public static readonly string[] DogSteal =
        {
            "Trosky robo la pelota", "Se la llevo Trosky", "El perro se agarró la pelota y arrancó",
            "¡Quitenle la pelota al perro!",
        };
        public static readonly string[] DogBite =
        {
            "Trosky le dio un mordisco a {p}", "A {p} lo mordio Trosky",
            "Trosky no deja pasar a {p}", "Muerde duro el condenado perro",
        };
        public static readonly string[] DogHit =
        {
            "¡Guau, guau!", "Trosky aullo y solto la pelota", "Le pegaron al perro",
            "Trosky salio corriendo", "Eso le dolió al perro",
        };
        public static readonly string[] DogKill =
        {
            "Trosky quedo fuera de combate", "Se calmo el perro", "A Trosky lo mandaron a la casita",
            "Trosky se fue con la cola entre las patas",
        };
        public static readonly string[] SavePhrases =
        {
            "¡QUE ATAJADA DE {p}!", "{p} se vistio de heroe", "Manos de mantequilla... pero para el rival",
            "¡La saco como pudo {p}!", "{p} atajo un misil con el pecho",
        };
        public static readonly string[] GoalMessages =
        {
            "¡GOOOL!", "¡GOLAZO CALLEJERO!", "¡SE GRITO HASTA EL PERRO!", "¡A LA CANCHA!",
        };
        public static readonly string[] OwnGoalMessages =
        {
            "¡GOL EN PROPIA!", "¡QUÉ DESASTRE!", "Se le fue la pelota al arco equivocado",
        };
        public static readonly string[] HitBanners =
        {
            "¡PLANCHA!", "¡SE SINTIO ESA PORRA!", "¡AY BRUTA!", "¡SANDWICH DE SALCHICHA!",
        };
        public static readonly string[] VenueSubtitles = { "Se vale todo en este sandwich de salchicha" };
        public static readonly string[] TutorialIds = { "move", "shot", "pass", "item", "switch" };
        public static readonly string[] TutorialTitles = { "MOVETE", "DISPARA", "PASA", "AGARRA UN OBJETO", "CAMBIA DE JUGADOR" };
        public static readonly string[] TutorialDescs =
        {
            "Usa WASD / stick / cruceta para correr por la cancha",
            "Acercate a la pelota y manten ESPACIO / TIRO para cargar y soltar",
            "Con la pelota, toca E / PASE para darsela a un companero",
            "Caminá sobre un objeto brillante para juntarlo",
            "Pulsa F / CAMBIO para cambiar de jugador en defensa",
        };

        public ToloSettings settings;
        public ToloInput input;
        public ToloNet net;
        public readonly bool[] netRemoteSlot = new bool[ToloData.MaxHumans];
        public readonly ToloControl[] netRemoteCtrl =
        {
            new ToloControl(), new ToloControl(), new ToloControl(), new ToloControl(),
        };
        public ToloAudio audioMgr;
        public ToloVoice voiceMgr;
        public ToloCameraRig rig;
        public ToloBall ball;
        public ToloDog dog;
        public ToloUI ui;
        public Camera cam;

        public Transform worldRoot;
        public Transform playersRoot;
        public Transform pickupsRoot;
        public Transform actorsRoot;
        public GameObject arenaRoot;

        public List<ToloPlayer> players = new List<ToloPlayer>();
        public List<ToloPickup> pickups = new List<ToloPickup>();
        public List<ToloNurse> nurses = new List<ToloNurse>();
        public List<ToloTripZone> tripZones = new List<ToloTripZone>();
        public List<ToloFartZone> fartZones = new List<ToloFartZone>();
        public List<ToloProjectile> projectiles = new List<ToloProjectile>();

        public TeamInfo[] matchTeams = new TeamInfo[2];
        public ToloPlayer[] controlled = new ToloPlayer[ToloData.MaxHumans];
        private ToloControl[] slotCtrl = new ToloControl[ToloData.MaxHumans];

        public string state = StateMenu;
        public float stateTime;
        public float time;
        public int[] score = new int[2];
        public float matchTime;
        public float countdown;
        public int lastCount = 99;
        public int lastMatchTick = -1;
        public bool sudden;
        public bool pendingEnd;
        public float goalTimer;
        public int goalTeam = -1;
        public ToloPlayer goalScorer;
        public bool goalOwn;
        public string gameMode = "amistoso";
        public int venueIndex;
        public int endWinner = -1;
        public float excitement;
        public float hitStop;
        public float gkSkill = 0.85f;
        public float itemTimer = 3f;
        public float crowdGiftTimer = 20f;
        public int momentumTeam = -1;
        public int momentumChain = 0;
        public float momentumTimer = 0f;
        public float[] possessionSeconds = new float[2];
        public int possessionTeam = -1;
        public ToloPlayer possessionOwner;
        public float possessionHold;
        public ToloPlayer lastPasser;
        public float lastPassTime = -99f;
        public ToloPenalty penalty;
        public ToloPenaltyResult penaltyResult;
        public string sponsorAd;
        public string cupResult = "";
        public ToloChallenge challenge;
        public int challengeIndex = 0;
        public ToloTutorial tutorial;
        private readonly float[] autoSwitchLock = new float[ToloData.MaxHumans];
        public ToloFx fx;
        public ToloCrowd crowd;
        public ToloBirds birds;
        public ToloStreaker streaker;
        public float streakerTimer;
        public float lastStreakerAt = -99f;
        private float birdTimer = 14f;
        private const int ReplayCap = 120;
        private readonly ToloReplayFrame[] replayPool = new ToloReplayFrame[ReplayCap];
        private int replayWrite, replayTotal, replayPlayStart, replayPlayCount;
        private float replayAccum, replayTime, replayDuration;
        public bool ReplayActive { get { return state == StateReplay; } }
        private Light lightningLight;
        private float lightningTimer = 6f;
        private float lightningFlash;
        private LineRenderer rainFx;
        private Vector3[] rainVerts;
        private float[] rainDropY;
        private float rainAcc;

        private float accumulator;
        private const float Step = 1f / 120f;

        private static readonly float[] PenaltyAimOptions = { -0.86f, -0.48f, 0f, 0.48f, 0.86f };
        private readonly List<int> freeSpawns = new List<int>(12);

        private static readonly Vector3[] SpawnPoints =
        {
            new Vector3(-10f, 0f, 6f), new Vector3(-10f, 0f, -6f), new Vector3(-4f, 0f, 8f),
            new Vector3(4f, 0f, -8f), new Vector3(10f, 0f, 6f), new Vector3(10f, 0f, -6f),
            new Vector3(0f, 0f, 9f), new Vector3(0f, 0f, -9f), new Vector3(-7f, 0f, 0f), new Vector3(7f, 0f, 0f),
        };

        // ------------------------------------------------------------
        //  Ciclo de vida
        // ------------------------------------------------------------
        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
            DontDestroyOnLoad(gameObject);
            Application.targetFrameRate = 120;
            // Presupuesto grafico pensado para PC modestos: 1 luz por pixel,
            // sin shadow maps (las sombras son blobs procedurales) y VSync normal.
            QualitySettings.pixelLightCount = 1;
            QualitySettings.shadows = ShadowQuality.Disable;
            QualitySettings.realtimeReflectionProbes = false;

            settings = ToloSettings.Load();
            if (settings.teamA == settings.teamB) settings.teamB = (settings.teamA + 1) % ToloData.Teams.Length;
            venueIndex = Mathf.Clamp(settings.venue, 0, ToloData.Venues.Length - 1);
            challengeIndex = Mathf.Clamp(settings.challengeIndex, 0, 6);
            gameMode = ModeFromSettings();

            worldRoot = new GameObject("Mundo").transform;
            worldRoot.SetParent(transform, false);
            playersRoot = new GameObject("Jugadores").transform;
            playersRoot.SetParent(worldRoot, false);
            pickupsRoot = new GameObject("Objetos").transform;
            pickupsRoot.SetParent(worldRoot, false);
            actorsRoot = new GameObject("Actores").transform;
            actorsRoot.SetParent(worldRoot, false);

            EnsureCamera();
            rig = new ToloCameraRig();
            rig.Init(cam);

            audioMgr = new ToloAudio();
            audioMgr.Init(gameObject);
            audioMgr.SetVolumes(settings.music, settings.sfx);
            audioMgr.StartAmbient();
            voiceMgr = new ToloVoice();
            fx = new ToloFx();
            fx.Init(transform);
            GameObject flashGo = new GameObject("Relampago");
            flashGo.transform.SetParent(transform, false);
            lightningLight = flashGo.AddComponent<Light>();
            lightningLight.type = LightType.Point;
            lightningLight.range = 90f;
            lightningLight.intensity = 0f;
            lightningLight.color = new Color(0.82f, 0.9f, 1f, 1f);
            lightningLight.shadows = LightShadows.None;

            input = new ToloInput();
            net = new ToloNet(this);
            for (int i = 0; i < slotCtrl.Length; i++) slotCtrl[i] = null;

            BuildArena();
            ball = new ToloBall();
            ball.Init(worldRoot);
            dog = new ToloDog();
            dog.Build(actorsRoot);
            birds = new ToloBirds();
            birds.Init(actorsRoot);
            MatchTeamsRefresh();
            RebuildPlayers();
            ApplySettings();
            ToMenu(false);
        }

        private void OnDestroy()
        {
            if (net != null) net.Dispose();
            if (voiceMgr != null) voiceMgr.Shutdown();
            if (Instance == this) Instance = null;
        }

        private void EnsureCamera()
        {
            cam = Camera.main;
            if (cam == null) cam = Object.FindFirstObjectByType<Camera>();
            if (cam == null)
            {
                GameObject camGo = new GameObject("Main Camera");
                camGo.tag = "MainCamera";
                cam = camGo.AddComponent<Camera>();
                camGo.AddComponent<AudioListener>();
                camGo.transform.SetParent(transform, false);
            }
            if (cam != null && Object.FindFirstObjectByType<AudioListener>() == null)
            {
                cam.gameObject.AddComponent<AudioListener>();
            }
        }

        private static readonly int[] TeamColorPalette =
        {
            0x2f6df6, 0xe8352f, 0x2fa84f, 0xffd23f, 0xff5b8d, 0xff8a2a,
            0x8b5cf6, 0xffb703, 0x38e8ff, 0xf5f5f5, 0x1b2440, 0x37d67a,
        };

        private static Color HexColor(int hex)
        {
            return ToloData.C(hex & 0xffffff);
        }

        private static TeamInfo ResolveTeam(int preset, int colorIdx, int accentIdx)
        {
            TeamInfo tm = ToloData.Teams[Mathf.Clamp(preset, 0, ToloData.Teams.Length - 1)];
            if (colorIdx < 0 && accentIdx < 0) return tm;
            TeamInfo copy = new TeamInfo();
            copy.id = tm.id;
            copy.name = tm.name;
            copy.shortName = tm.shortName;
            copy.roster = tm.roster;
            Color baseCol = tm.color;
            if (colorIdx >= 0 && colorIdx < TeamColorPalette.Length) baseCol = HexColor(TeamColorPalette[colorIdx]);
            copy.color = baseCol;
            copy.dark = Color.Lerp(baseCol, Color.black, 0.55f);
            copy.light = Color.Lerp(baseCol, Color.white, 0.42f);
            copy.accent = tm.accent;
            if (accentIdx >= 0 && accentIdx < TeamColorPalette.Length) copy.accent = HexColor(TeamColorPalette[accentIdx]);
            return copy;
        }

        public void CycleTeamColor(int side, bool accent)
        {
            if (settings.cupMode) { audioMgr.Play("ui", 0.3f); return; }
            int len = TeamColorPalette.Length;
            if (side == 0)
            {
                if (accent) settings.teamAAccent = settings.teamAAccent >= len - 1 ? -1 : settings.teamAAccent + 1;
                else settings.teamAColor = settings.teamAColor >= len - 1 ? -1 : settings.teamAColor + 1;
            }
            else
            {
                if (accent) settings.teamBAccent = settings.teamBAccent >= len - 1 ? -1 : settings.teamBAccent + 1;
                else settings.teamBColor = settings.teamBColor >= len - 1 ? -1 : settings.teamBColor + 1;
            }
            settings.Save();
            MatchTeamsRefresh();
            RebuildPlayers();
            AssignHumansInitial();
            if (crowd != null) Destroy(crowd.gameObject);
            BuildCrowd();
            audioMgr.Play("ui", 0.45f);
        }

        private static string CleanTeamName(string text, int maxLen)
        {
            if (string.IsNullOrEmpty(text)) return "";
            string t = text.Replace("\r", " ").Replace("\n", " ").Trim();
            if (t.Length > maxLen) t = t.Substring(0, maxLen);
            return t;
        }

        private void ApplyTeamOverride(TeamInfo team, int side)
        {
            if (team == null) return;
            string nm = CleanTeamName(side == 0 ? settings.teamAName : settings.teamBName, 22);
            string sh = CleanTeamName(side == 0 ? settings.teamAShort : settings.teamBShort, 6);
            if (!string.IsNullOrEmpty(nm)) team.name = nm;
            if (!string.IsNullOrEmpty(sh)) team.shortName = sh;
        }

        public void SetTeamNames(int side, string name, string shortName)
        {
            string nm = CleanTeamName(name, 22);
            string sh = CleanTeamName(shortName, 6);
            if (side == 0) { settings.teamAName = nm; settings.teamAShort = sh; }
            else { settings.teamBName = nm; settings.teamBShort = sh; }
            settings.Save();
            MatchTeamsRefresh();
            RebuildPlayers();
            AssignHumansInitial();
            audioMgr.Play("ui", 0.45f);
        }

        public void ResetTeamNames()
        {
            settings.teamAName = ""; settings.teamAShort = "";
            settings.teamBName = ""; settings.teamBShort = "";
            settings.Save();
            MatchTeamsRefresh();
            RebuildPlayers();
            AssignHumansInitial();
            audioMgr.Play("ui", 0.45f);
        }

        private void MatchTeamsRefresh()
        {
            matchTeams[0] = ResolveTeam(settings.teamA, settings.teamAColor, settings.teamAAccent);
            matchTeams[1] = ResolveTeam(settings.teamB, settings.teamBColor, settings.teamBAccent);
            ApplyTeamOverride(matchTeams[0], 0);
            ApplyTeamOverride(matchTeams[1], 1);
        }

        private void BuildCrowd()
        {
            TeamInfo ta = ResolveTeam(settings.teamA, settings.teamAColor, settings.teamAAccent);
            TeamInfo tb = ResolveTeam(settings.teamB, settings.teamBColor, settings.teamBAccent);
            crowd = ToloCrowd.Build(worldRoot, ta.color, tb.color);
        }

        public void BuildArena()
        {
            if (arenaRoot != null) Destroy(arenaRoot);
            VenueInfo venue = ToloData.Venues[Mathf.Clamp(venueIndex, 0, ToloData.Venues.Length - 1)];
            arenaRoot = ArenaBuilder.Build(venue);
            arenaRoot.transform.SetParent(worldRoot, false);
            // El estadio no se mueve: combinamos mallas por material para bajar draw calls.
            StaticBatchingUtility.Combine(arenaRoot);
            if (crowd != null) Destroy(crowd.gameObject);
            BuildCrowd();
            ApplyWeather();
        }

        public string WeatherLabel()
        {
            switch (settings != null ? settings.weather : 0)
            {
                case 1: return "NOCHE";
                case 2: return "LLUVIA";
                case 3: return "ATARDECER";
                default: return "AUTO";
            }
        }

        // Clima visual (paridad web): AUTO (paleta del estadio), NOCHE fria,
        // LLUVIA gris azulada con gotas y relampagos, o ATARDECER calido.
        public void ApplyWeather()
        {
            if (settings == null) return;
            VenueInfo venue = ToloData.Venues[Mathf.Clamp(venueIndex, 0, ToloData.Venues.Length - 1)];
            Color ambient = Color.Lerp(venue.skyBottom, Color.white, 0.25f) * 0.82f;
            Color fog = Color.Lerp(venue.skyBottom, venue.skyTop, 0.45f);
            float density = 0.0038f;
            Color bg = Color.Lerp(venue.skyTop, venue.skyBottom, 0.4f) * 0.55f;
            int mode = settings.weather;
            if (mode == 1)
            {
                Color cool = new Color(0.04f, 0.07f, 0.16f, 1f);
                ambient = Color.Lerp(venue.skyBottom, cool, 0.62f) * 0.72f;
                fog = Color.Lerp(venue.skyBottom, cool, 0.55f);
                density = 0.0048f;
                bg = Color.Lerp(cool, Color.black, 0.25f);
            }
            else if (mode == 2)
            {
                Color rainCol = new Color(0.42f, 0.5f, 0.62f, 1f);
                ambient = Color.Lerp(venue.skyBottom, rainCol, 0.6f) * 0.78f;
                fog = Color.Lerp(venue.skyTop, rainCol, 0.55f);
                density = 0.0056f;
                bg = Color.Lerp(rainCol, new Color(0.16f, 0.2f, 0.28f, 1f), 0.55f);
            }
            else if (mode == 3)
            {
                Color warm = new Color(1f, 0.58f, 0.32f, 1f);
                ambient = Color.Lerp(venue.skyBottom, warm, 0.45f) * 0.9f;
                fog = Color.Lerp(venue.skyBottom, warm, 0.5f);
                density = 0.0042f;
                bg = Color.Lerp(venue.skyTop, warm, 0.45f) * 0.7f;
            }
            RenderSettings.ambientLight = ambient;
            RenderSettings.fog = true;
            RenderSettings.fogColor = fog;
            RenderSettings.fogDensity = density;
            if (cam != null)
            {
                cam.backgroundColor = bg;
                cam.clearFlags = CameraClearFlags.SolidColor;
            }
            if (mode == 2)
            {
                EnsureRain();
                if (rainFx != null) rainFx.enabled = true;
            }
            else if (rainFx != null) rainFx.enabled = false;
        }

        private void EnsureRain()
        {
            if (rainFx != null) return;
            GameObject go = new GameObject("Lluvia");
            go.transform.SetParent(transform, false);
            LineRenderer lr = go.AddComponent<LineRenderer>();
            const int drops = 140;
            lr.positionCount = drops * 2;
            lr.useWorldSpace = true;
            lr.startWidth = 0.022f;
            lr.endWidth = 0.014f;
            lr.startColor = new Color(0.78f, 0.88f, 1f, 0.42f);
            lr.endColor = new Color(0.78f, 0.88f, 1f, 0.1f);
            Shader sh = Shader.Find("Sprites/Default");
            if (sh == null) sh = Shader.Find("Unlit/Color");
            if (sh == null) sh = Shader.Find("Standard");
            if (sh != null) lr.material = new Material(sh);
            lr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            lr.receiveShadows = false;
            lr.enabled = false;
            rainFx = lr;
            rainVerts = new Vector3[drops * 2];
            rainDropY = new float[drops];
            for (int i = 0; i < drops; i++)
            {
                float x = Random.Range(-22f, 22f);
                float z = Random.Range(-15f, 15f);
                float y = Random.Range(0f, 14f);
                rainDropY[i] = y;
                rainVerts[i * 2] = new Vector3(x, y, z);
                rainVerts[i * 2 + 1] = new Vector3(x + 0.12f, y - 0.85f, z - 0.1f);
            }
        }

        private void UpdateRain(float dt)
        {
            if (rainFx == null || !rainFx.enabled) return;
            rainAcc += dt;
            if (rainAcc < 1f / 30f) return;
            rainAcc = 0f;
            const int drops = 140;
            for (int i = 0; i < drops; i++)
            {
                float y = rainDropY[i] - 17f * dt;
                Vector3 a = rainVerts[i * 2];
                if (y < 0.04f) { y = 11f + (i % 5) * 0.7f; }
                rainDropY[i] = y;
                rainVerts[i * 2] = new Vector3(a.x, y, a.z);
                rainVerts[i * 2 + 1] = new Vector3(a.x + 0.12f, y - 0.85f, a.z - 0.1f);
            }
            rainFx.SetPositions(rainVerts);
        }

        public void RebuildPlayers()
        {
            for (int i = 0; i < players.Count; i++) if (players[i] != null) players[i].Dispose();
            players.Clear();
            if (playersRoot != null) Destroy(playersRoot.gameObject);
            playersRoot = new GameObject("Jugadores").transform;
            playersRoot.SetParent(worldRoot, false);
            MatchTeamsRefresh();
            for (int side = 0; side < 2; side++)
            {
                TeamInfo tm = matchTeams[side];
                int preset = side == 0 ? settings.teamA : settings.teamB;
                for (int i = 0; i < tm.roster.Length; i++)
                {
                    ToloPlayer p = new ToloPlayer();
                    p.Init(playersRoot, tm, tm.roster[i], side, i, preset);
                    players.Add(p);
                }
            }
            for (int i = 0; i < controlled.Length; i++) controlled[i] = null;
            PlaceMenuFormation();
        }

        // ------------------------------------------------------------
        //  Tutorial interactivo (paridad con la version web)
        // ------------------------------------------------------------
        public bool StartTutorial()
        {
            if (net != null && (net.mode == "host" || net.mode == "client")) return false;
            if (input == null) return false;
            if (!input.joined[0]) input.joined[0] = true;
            settings.cupMode = false;
            settings.Save();
            tutorial = new ToloTutorial();
            tutorial.step = 0;
            tutorial.move = 0f;
            tutorial.done = false;
            StartMatch();
            if (voiceMgr != null) voiceMgr.Banner("TUTORIAL INTERACTIVO", "Segui los 5 pasos para aprender a jugar", 2.4f);
            if (audioMgr != null) audioMgr.Play("ui", 0.45f);
            return true;
        }

        public void StopTutorial()
        {
            if (tutorial == null) return;
            tutorial = null;
            if (voiceMgr != null) voiceMgr.Banner("TUTORIAL SALTADO", "Segui jugando libre", 1.8f);
            if (audioMgr != null) audioMgr.Play("ui", 0.45f);
        }

        public void AdvanceTutorial()
        {
            ToloTutorial tut = tutorial;
            if (tut == null || tut.done) return;
            tut.step++;
            tut.move = 0f;
            if (tut.step >= TutorialIds.Length)
            {
                tut.done = true;
                tutorial = null;
                Say("¡TUTORIAL COMPLETADO!", "Ya sabes moverte, disparar, pasar, usar objetos y cambiar de jugador", "goal");
                if (audioMgr != null)
                {
                    audioMgr.Play("jingle", 0.8f);
                    audioMgr.Play("whistle", 0.6f);
                }
                return;
            }
            if (audioMgr != null) audioMgr.Play("ui", 0.4f);
        }

        public void OnTutorialEvent(string type)
        {
            ToloTutorial tut = tutorial;
            if (tut == null || tut.done) return;
            if (tut.step < 0 || tut.step >= TutorialIds.Length) return;
            if (TutorialIds[tut.step] != type) return;
            AdvanceTutorial();
        }

        private void UpdateTutorialProgress(float dt)
        {
            ToloTutorial tut = tutorial;
            if (tut == null || tut.done || tut.step != 0) return;
            ToloPlayer hp = controlled[0];
            if (hp == null || hp.dead) return;
            if (hp.vel.sqrMagnitude > 0.64f)
            {
                tut.move += dt;
                if (tut.move >= 2.5f) AdvanceTutorial();
            }
        }

        public void ApplySettings()
        {
            ToloInput.ApplyRemap(settings != null ? settings.keyRemap : null);
            if (audioMgr != null) audioMgr.SetVolumes(settings.music, settings.sfx);
            if (rig != null)
            {
                rig.shakeEnabled = settings.screenShake && !settings.reducedMotion;
                rig.zoom = Mathf.Clamp(settings.cameraZoom, 0.8f, 1.3f);
            }
            if (voiceMgr != null) { voiceMgr.SetVolume(settings.voice); voiceMgr.SetMuted(settings.voice <= 0.01f); }
            if (fx != null)
            {
                fx.SetEnabled(settings.particles);
                fx.bloodEnabled = settings.blood;
            }
            int gq = Mathf.Clamp(settings.graphicsQuality, 0, 3);
            bool low = settings.performanceMode || settings.batterySaver || gq == 3 ||
                (gq == 0 && Application.isMobilePlatform);
            bool medium = !low && (gq == 2 || (gq == 0 && Application.isMobilePlatform));
            int cap = settings.batterySaver ? Mathf.Min(30, settings.fpsLimit) : settings.fpsLimit;
            Application.targetFrameRate = Mathf.Clamp(cap, 30, 120);
            QualitySettings.shadows = low ? ShadowQuality.Disable : (medium ? ShadowQuality.HardOnly : ShadowQuality.All);
            QualitySettings.antiAliasing = low ? 0 : (medium ? 0 : 2);
            QualitySettings.shadowDistance = low ? 0f : (medium ? 24f : 45f);
            QualitySettings.pixelLightCount = low ? 1 : (medium ? 2 : 4);
            Screen.sleepTimeout = settings.batterySaver ? SleepTimeout.SystemSetting : SleepTimeout.NeverSleep;
        }

        public void Haptic()
        {
            if (settings == null || !settings.vibration) return;
#if UNITY_ANDROID && !UNITY_EDITOR
            if (Application.isMobilePlatform) Handheld.Vibrate();
#endif
        }

        public void TestSound()
        {
            if (audioMgr != null) { audioMgr.Play("kick", 0.9f); audioMgr.Play("whistle", 0.35f); }
        }

        public void TestVoice()
        {
            if (voiceMgr != null)
            {
                voiceMgr.Say("Probando la voz del comentarista en español.", 2.4f, false, "");
                voiceMgr.Banner("VOZ DE PRUEBA", "Comentarista en español", 1.8f);
            }
        }

        public void ResetRecords()
        {
            settings.records = new ToloRecords();
            settings.Save();
            if (audioMgr != null) audioMgr.Play("ui", 0.45f);
            if (voiceMgr != null) voiceMgr.Banner("RÉCORDS BORRADOS", "Empezás de cero", 1.8f);
        }

        public string ModeFromSettings()
        {
            if (settings.cupMode) return "copa";
            return settings.mode == 1 ? "practica" : (settings.mode == 2 ? "penales" : "amistoso");
        }

        public string ModeName()
        {
            if (gameMode == "copa") return "COPA";
            return gameMode == "practica" ? "PRACTICA" : (gameMode == "penales" ? "PENALES" : "AMISTOSO");
        }

        public string SettingsModeName()
        {
            if (settings.cupMode) return "COPA";
            return settings.mode == 1 ? "PRACTICA" : (settings.mode == 2 ? "PENALES" : "AMISTOSO");
        }

        public int TeamCrest(int side)
        {
            return side == 0 ? settings.teamACrest : settings.teamBCrest;
        }

        public void CycleTeamCrest(int side)
        {
            if (settings.cupMode) { audioMgr.Play("ui", 0.3f); return; }
            if (side == 0) settings.teamACrest = (settings.teamACrest + 1) % 6;
            else settings.teamBCrest = (settings.teamBCrest + 1) % 6;
            settings.Save();
            audioMgr.Play("ui", 0.45f);
        }

        public string CupStageName()
        {
            return settings.cupStage == 0 ? "CUARTOS DE FINAL" : (settings.cupStage == 1 ? "SEMIFINAL" : "FINAL");
        }

        private int CupOpponentForStage(int stage)
        {
            int human = Mathf.Clamp(settings.cupHumanPreset, 0, ToloData.Teams.Length - 1);
            int opp = (human + 1 + stage * 2) % ToloData.Teams.Length;
            if (opp == human) opp = (opp + 1) % ToloData.Teams.Length;
            return opp;
        }

        public void ConfigureCupMatch()
        {
            settings.mode = 0;
            int human = Mathf.Clamp(settings.cupHumanPreset, 0, ToloData.Teams.Length - 1);
            int opp = CupOpponentForStage(settings.cupStage);
            bool changed = settings.teamA != human || settings.teamB != opp;
            settings.teamA = human;
            settings.teamB = opp;
            settings.cupOpponentPreset = opp;
            if (changed)
            {
                settings.teamAName = ""; settings.teamAShort = "";
                settings.teamBName = ""; settings.teamBShort = "";
                settings.Save();
                MatchTeamsRefresh();
                RebuildPlayers();
                AssignHumansInitial();
            }
        }

        public void SetCupMode(bool on)
        {
            if (state != StateMenu) return;
            if (on)
            {
                settings.cupMode = true;
                settings.mode = 0;
                settings.cupStage = 0;
                settings.cupHumanPreset = Mathf.Clamp(settings.teamA, 0, ToloData.Teams.Length - 1);
                settings.cupOpponentPreset = CupOpponentForStage(0);
                settings.teamB = settings.cupOpponentPreset;
                cupResult = "";
                MatchTeamsRefresh();
                RebuildPlayers();
                AssignHumansInitial();
                settings.Save();
                audioMgr.Play("ui", 0.45f);
                voiceMgr.Banner("COPA DEL BARRIO", "Cuartos, semifinal y final · ganá para avanzar", 2.4f);
            }
            else
            {
                settings.cupMode = false;
                cupResult = "";
                settings.Save();
                audioMgr.Play("ui", 0.45f);
            }
        }

        public void AbandonCup()
        {
            if (!settings.cupMode) return;
            settings.cupMode = false;
            cupResult = "";
            settings.Save();
            audioMgr.Play("ui", 0.45f);
            voiceMgr.Banner("COPA ABANDONADA", "Volvés al modo amistoso", 2f);
        }

        // ----------------- Retos de practica -----------------
        private void StartPracticeChallenge(int index)
        {
            challengeIndex = ((index % 7) + 7) % 7;
            ToloChallenge c = new ToloChallenge();
            c.timeLimit = 55f;
            c.timeLeft = c.timeLimit;
            switch (challengeIndex)
            {
                case 0: c.id = "goles"; c.title = "GOLES AL ARCO"; c.desc = "Meté 3 goles con tu equipo"; c.target = 3f; break;
                case 1: c.id = "objetos"; c.title = "GUERRA DE OBJETOS"; c.desc = "Acertá 2 golpes con objetos"; c.target = 2f; break;
                case 2: c.id = "perro"; c.title = "AHUYENTÁ A TROSKY"; c.desc = "Golpeá a Trosky 2 veces"; c.target = 2f; c.timeLimit = 45f; break;
                case 3: c.id = "planchas"; c.title = "PLANCHAS CALLEJERAS"; c.desc = "Acertá 3 planchas a rivales"; c.target = 3f; break;
                case 4: c.id = "bajas"; c.title = "MATÓN DEL BARRIO"; c.desc = "Dejá chumados a 3 rivales"; c.target = 3f; c.timeLimit = 60f; break;
                case 5: c.id = "asistencias"; c.title = "PASE DE GOL"; c.desc = "Dá 2 asistencias a tu equipo"; c.target = 2f; break;
                default: c.id = "amagues"; c.title = "AMAGUE CALLEJERO"; c.desc = "Hacé 3 amagues con la pelota"; c.target = 3f; c.timeLimit = 50f; break;
            }
            c.timeLeft = c.timeLimit;
            challenge = c;
            if (settings.challengeIndex != challengeIndex)
            {
                settings.challengeIndex = challengeIndex;
                settings.Save();
            }
        }

        public void ChangePracticeChallenge(int dir)
        {
            if (gameMode != "practica" || challenge == null) return;
            StartPracticeChallenge(challengeIndex + dir);
            audioMgr.Play("ui", 0.45f);
            voiceMgr.Banner("RETO " + (challengeIndex + 1) + "/7", challenge.title + " · " + challenge.desc, 2f);
        }

        public void AdvancePractice(string id, float amount = 1f)
        {
            if (gameMode != "practica" || challenge == null || challenge.done) return;
            if (challenge.id != id) return;
            challenge.progress = Mathf.Min(challenge.target, challenge.progress + amount);
            if (challenge.progress >= challenge.target)
            {
                challenge.done = true;
                challenge.won = true;
                challenge.medal = challenge.timeLeft > challenge.timeLimit * 0.5f ? "ORO" : (challenge.timeLeft > challenge.timeLimit * 0.25f ? "PLATA" : "BRONCE");
                if (settings.records == null) settings.records = new ToloRecords();
                if (settings.records.medals == null || settings.records.medals.Length != 7)
                    settings.records.medals = new int[7];
                int medalRank = challenge.medal == "ORO" ? 3 : (challenge.medal == "PLATA" ? 2 : 1);
                if (challengeIndex >= 0 && challengeIndex < settings.records.medals.Length &&
                    medalRank > settings.records.medals[challengeIndex])
                    settings.records.medals[challengeIndex] = medalRank;
                settings.records.challengesDone++;
                settings.Save();
                voiceMgr.Banner("¡RETO COMPLETADO!", challenge.title + " · MEDALLA " + challenge.medal, 2.6f);
                audioMgr.Play("jingle", 0.8f);
                if (fx != null) fx.Confetti(Vector3.zero + new Vector3(0f, 1.5f, 0f), 26);
                challengeIndex = (challengeIndex + 1) % 7;
                settings.challengeIndex = challengeIndex;
                settings.Save();
            }
        }

        public string DifficultyName()
        {
            return settings.difficulty == 0 ? "FACIL" : (settings.difficulty == 2 ? "DURO" : "NORMAL");
        }

        public int TeamAttack(int teamId)
        {
            return teamId == 0 ? 1 : -1;
        }

        public int HumanCount()
        {
            return input != null ? input.JoinedCount : 0;
        }

        public int HumanTeam()
        {
            if (input == null) return 0;
            for (int slot = 0; slot < ToloData.MaxHumans; slot++)
                if (input.joined[slot]) return slot % 2;
            return 0;
        }

        public string FormatTime(float seconds)
        {
            if (seconds < 0f) seconds = 0f;
            int s = Mathf.CeilToInt(seconds);
            int m = s / 60;
            int r = s % 60;
            return m.ToString("00") + ":" + r.ToString("00");
        }

        // ------------------------------------------------------------
        //  Flujo de estados
        // ------------------------------------------------------------
        public void ToMenu()
        {
            if (net != null)
            {
                if (net.mode == "host") net.SendMenu();
                else if (net.mode == "client") net.Leave();
            }
            ToMenu(true);
        }

        public void ReturnToMenuFromNet()
        {
            ToMenu(false);
        }

        public void StartNetHostMatch()
        {
            if (net == null || net.mode != "host") return;
            settings.cupMode = false;
            settings.mode = 0;
            settings.Save();
            input.joined[0] = true;
            if (ui != null) ui.CloseOverlays();
            StartMatch();
        }

        public void StartNetClientMatch()
        {
            if (net == null || net.mode != "client") return;
            ToloNet n = net;
            settings.cupMode = false;
            settings.mode = 0;
            settings.teamA = Mathf.Clamp(n.pendingTeamA, 0, ToloData.Teams.Length - 1);
            settings.teamAColor = n.pendingColorA;
            settings.teamAAccent = n.pendingAccentA;
            settings.teamB = Mathf.Clamp(n.pendingTeamB, 0, ToloData.Teams.Length - 1);
            settings.teamBColor = n.pendingColorB;
            settings.teamBAccent = n.pendingAccentB;
            settings.teamACrest = n.pendingCrestA;
            settings.teamBCrest = n.pendingCrestB;
            settings.duration = Mathf.Clamp(n.pendingDuration, 60, 600);
            settings.venue = Mathf.Clamp(n.pendingVenue, 0, ToloData.Venues.Length - 1);
            settings.weather = Mathf.Clamp(n.pendingWeather, 0, 3);
            settings.difficulty = Mathf.Clamp(n.pendingDifficulty, 0, 2);
            venueIndex = settings.venue;
            input.Reset();
            for (int s = 0; s < ToloData.MaxHumans; s++)
                input.joined[s] = (n.pendingJoinedMask & (1 << s)) != 0;
            input.joined[n.pendingSlot] = true;
            input.aliasP1[n.pendingSlot] = true;
            MatchTeamsRefresh();
            RebuildPlayers();
            BuildArena();
            AssignHumansInitial();
            StartMatch();
        }

        public void FinishNetClient()
        {
            if (state == StateEnded) return;
            EndMatch();
        }

        public void NetClientVisuals(float dt)
        {
            string st = state;
            UpdateWorldVisuals(dt, st);
            UpdateCameraRig(dt, st);
            if (voiceMgr != null) voiceMgr.Update(dt);
        }

        public void ToMenu(bool save)
        {
            tutorial = null;
            for (int i = 0; i < autoSwitchLock.Length; i++) autoSwitchLock[i] = 0f;
            state = StateMenu;
            stateTime = 0f;
            time = 0f;
            hitStop = 0f;
            score[0] = 0;
            score[1] = 0;
            matchTime = settings.duration;
            momentumTeam = -1;
            momentumChain = 0;
            momentumTimer = 0f;
            lastMatchTick = -1;
            sudden = false;
            pendingEnd = false;
            penalty = null;
            penaltyResult = null;
            endWinner = -1;
            goalTeam = -1;
            goalScorer = null;
            ClearPossession();
            ClearPickups();
            ClearZones();
            ClearProjectiles();
            ClearNurses();
            ClearStreaker();
            if (dog != null) dog.Reset();
            if (voiceMgr != null) voiceMgr.Clear();
            if (ball != null) ball.Reset(Vector3.zero);
            SpawnInitialItems();
            if (arenaRoot != null && venueIndex != settings.venue)
            {
                venueIndex = settings.venue;
                BuildArena();
            }
            PlaceMenuFormation();
            AssignHumansInitial();
            if (audioMgr != null)
                audioMgr.SetVenueAmbience(ToloData.Venues[Mathf.Clamp(venueIndex, 0, ToloData.Venues.Length - 1)].id);
            if (rig != null) rig.SetMode(0);
            if (audioMgr != null)
            {
                audioMgr.StartAmbient();
                audioMgr.Play("ui", 0.35f);
            }
            if (save) settings.Save();
        }

        public void StartMatch()
        {
            if (input.JoinedCount == 0) input.joined[0] = true;
            if (ui != null) ui.CloseOverlays();
            cupResult = "";
            if (settings.cupMode && tutorial == null) ConfigureCupMatch();
            gameMode = tutorial != null ? "practica" : ModeFromSettings();
            ResetReplayBuffer();
            ClearStreaker();
            streakerTimer = gameMode == "practica" ? 999f : ToloMath.Rand(28f, 48f);
            lastStreakerAt = -99f;
            if (gameMode == "practica" && tutorial == null) StartPracticeChallenge(challengeIndex);
            else challenge = null;
            score[0] = 0;
            score[1] = 0;
            matchTime = settings.duration;
            momentumTeam = -1;
            momentumChain = 0;
            momentumTimer = 0f;
            lastMatchTick = -1;
            sudden = false;
            pendingEnd = false;
            stateTime = 0f;
            time = 0f;
            hitStop = 0f;
            accumulator = 0f;
            goalTimer = 0f;
            goalTeam = -1;
            goalScorer = null;
            birdTimer = 8f;
            penalty = null;
            penaltyResult = null;
            endWinner = -1;
            lastPasser = null;
            lastPassTime = -99f;
            possessionSeconds[0] = 0f;
            possessionSeconds[1] = 0f;
            ClearPossession();
            ClearPickups();
            ClearZones();
            ClearProjectiles();
            ClearNurses();
            if (dog != null) dog.Reset();
            if (voiceMgr != null) voiceMgr.Clear();
            itemTimer = 2.2f;
            crowdGiftTimer = ToloMath.Rand(18f, 28f);
            sponsorAd = ToloData.Pick(ToloData.SponsorNames);
            gkSkill = settings.difficulty == 0 ? 0.65f : (settings.difficulty == 2 ? 1.05f : 0.85f);
            venueIndex = Mathf.Clamp(settings.venue, 0, ToloData.Venues.Length - 1);
            audioMgr.SetVenueAmbience(ToloData.Venues[venueIndex].id);
            // registrar visita al estadio
            if (settings.records == null) settings.records = new ToloRecords();
            if (settings.records.venuesVisited == null || settings.records.venuesVisited.Length != 8)
                settings.records.venuesVisited = new bool[8];
            settings.records.venuesVisited[venueIndex] = true;
            bool allVenues = true;
            for (int i = 0; i < settings.records.venuesVisited.Length; i++) if (!settings.records.venuesVisited[i]) allVenues = false;
            if (allVenues) UnlockAchievement(7);
            settings.Save();
            AssignHumansInitial();
            if (rig != null) rig.SetMode(settings.cameraMode);
            if (gameMode == "penales")
            {
                SpawnInitialItems();
                StartPenalties(true);
                return;
            }
            Kickoff(true);
            if (net != null && net.mode == "host") net.SendStartRoster();
            VenueInfo venue = ToloData.Venues[venueIndex];
            voiceMgr.Banner("¡A JUGAR!", venue.full + " · " + venue.sub, 2.2f);
            audioMgr.StartAmbient();
        }

        public void Rematch()
        {
            if (state == StateEnded) StartMatch();
        }

        public void TogglePause()
        {
            if (state == StatePlay)
            {
                state = StatePaused;
                stateTime = 0f;
                audioMgr.Play("ui", 0.5f);
            }
            else if (state == StatePaused)
            {
                state = StatePlay;
                stateTime = 0f;
                audioMgr.Play("ui", 0.5f);
            }
        }

        public void CycleCamera()
        {
            if (rig == null) return;
            rig.CycleMode();
            settings.cameraMode = rig.mode;
            settings.Save();
            audioMgr.Play("ui", 0.4f);
        }

        // ---------- opciones de menu ----------
        public void ToggleJoin(int slot)
        {
            if (slot < 0 || slot >= ToloData.MaxHumans) return;
            input.joined[slot] = !input.joined[slot];
            audioMgr.Play("ui", 0.45f);
            AssignHumansInitial();
        }

        public void SetModeIndex(int idx)
        {
            if (settings.cupMode)
            {
                settings.cupMode = false;
                cupResult = "";
                settings.Save();
            }
            settings.mode = Mathf.Clamp(idx, 0, 2);
            settings.Save();
            audioMgr.Play("ui", 0.45f);
        }

        public void CycleDuration()
        {
            int d = settings.duration;
            settings.duration = d == 120 ? 180 : (d == 180 ? 300 : 120);
            settings.Save();
            audioMgr.Play("ui", 0.45f);
        }

        public void SetDuration(int sec)
        {
            settings.duration = sec;
            settings.Save();
            audioMgr.Play("ui", 0.45f);
        }

        public void SetDifficulty(int level)
        {
            settings.difficulty = Mathf.Clamp(level, 0, 2);
            settings.Save();
            audioMgr.Play("ui", 0.45f);
        }

        public void CycleDifficulty()
        {
            settings.difficulty = (settings.difficulty + 1) % 3;
            settings.Save();
            audioMgr.Play("ui", 0.45f);
        }

        public void CycleCameraSetting()
        {
            settings.cameraMode = (settings.cameraMode + 1) % 4;
            settings.Save();
            audioMgr.Play("ui", 0.45f);
        }

        public void CycleWeather()
        {
            settings.weather = (settings.weather + 1) % 4;
            settings.Save();
            ApplyWeather();
            audioMgr.Play("ui", 0.45f);
        }

        public void CycleVenue(int dir)
        {
            venueIndex = (venueIndex + dir + ToloData.Venues.Length) % ToloData.Venues.Length;
            settings.venue = venueIndex;
            settings.Save();
            BuildArena();
            audioMgr.Play("ui", 0.45f);
        }

        public void CycleTeamPreset(int side, int dir)
        {
            if (settings.cupMode) { audioMgr.Play("ui", 0.3f); return; }
            int other = side == 0 ? settings.teamB : settings.teamA;
            int val = side == 0 ? settings.teamA : settings.teamB;
            int guard = 0;
            do
            {
                val = (val + dir + ToloData.Teams.Length) % ToloData.Teams.Length;
                guard++;
            } while (val == other && guard < 16);
            if (side == 0)
            {
                settings.teamA = val;
                settings.teamAName = "";
                settings.teamAShort = "";
            }
            else
            {
                settings.teamB = val;
                settings.teamBName = "";
                settings.teamBShort = "";
            }
            settings.Save();
            MatchTeamsRefresh();
            RebuildPlayers();
            AssignHumansInitial();
            if (crowd != null) Destroy(crowd.gameObject);
            BuildCrowd();
            audioMgr.Play("ui", 0.45f);
        }

        // ------------------------------------------------------------
        //  Asignacion de humanos
        // ------------------------------------------------------------
        private bool SlotControlsPlayer(int slot, ToloPlayer p)
        {
            for (int s = 0; s < controlled.Length; s++)
                if (s != slot && input.joined[s] && controlled[s] == p) return true;
            return false;
        }

        private void SetControlled(int slot, ToloPlayer p)
        {
            ToloPlayer old = controlled[slot];
            if (old != null && old.humanSlot == slot && !SlotControlsPlayer(slot, old)) old.humanSlot = -1;
            controlled[slot] = p;
            if (p != null)
            {
                for (int s = 0; s < controlled.Length; s++)
                {
                    if (s == slot) continue;
                    if (controlled[s] == p)
                    {
                        controlled[s] = null;
                        break;
                    }
                }
                p.humanSlot = slot;
            }
        }

        private ToloPlayer PickHumanPlayer(int slot, int side, ToloPlayer exclude)
        {
            ToloPlayer best = null;
            float bd = 9999f;
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer p = players[i];
                if (p.teamId != side || p.dead || p.IsGK || p == exclude) continue;
                if (SlotControlsPlayer(slot, p)) continue;
                float d = ball != null ? ToloMath.Dist(p.pos, ball.pos) : 0f;
                if (d < bd) { bd = d; best = p; }
            }
            if (best == null)
            {
                for (int i = 0; i < players.Count; i++)
                {
                    ToloPlayer p = players[i];
                    if (p.teamId != side || p.dead || p.IsGK || p == exclude) continue;
                    if (SlotControlsPlayer(slot, p)) continue;
                    float d = ball != null ? ToloMath.Dist(p.pos, ball.pos) : 0f;
                    if (d < bd) { bd = d; best = p; }
                }
            }
            return best;
        }

        public void AssignHumansInitial()
        {
            for (int i = 0; i < players.Count; i++) players[i].humanSlot = -1;
            for (int s = 0; s < controlled.Length; s++) controlled[s] = null;
            if (input == null) return;
            for (int slot = 0; slot < ToloData.MaxHumans; slot++)
            {
                if (!input.joined[slot]) continue;
                int side = slot % 2;
                int prefer = slot == 0 ? 0 : (slot == 2 ? 1 : (slot == 1 ? 1 : 2));
                ToloPlayer chosen = null;
                for (int i = 0; i < players.Count; i++)
                {
                    ToloPlayer p = players[i];
                    if (p.teamId != side || p.IsGK || SlotControlsPlayer(slot, p)) continue;
                    if (p.index == prefer) { chosen = p; break; }
                }
                if (chosen == null) chosen = PickHumanPlayer(slot, side, null);
                if (chosen != null) SetControlled(slot, chosen);
            }
        }

        private void MaybeAutoSwitch(int slot, float dt)
        {
            if (settings == null || !settings.autoSwitch) return;
            if (slot < 0 || slot >= autoSwitchLock.Length) return;
            if (autoSwitchLock[slot] > 0f) { autoSwitchLock[slot] = Mathf.Max(0f, autoSwitchLock[slot] - dt); }
            int side = slot % 2;
            int humansOnTeam = 0;
            for (int s = 0; s < ToloData.MaxHumans; s++)
                if (input.joined[s] && s % 2 == side) humansOnTeam++;
            if (humansOnTeam != 1) return;
            if (autoSwitchLock[slot] > 0f) return;
            ToloPlayer cur = controlled[slot];
            if (cur == null || cur.dead) return;
            ToloPlayer target = null;
            if (possessionOwner != null && !possessionOwner.dead && possessionOwner.teamId == side &&
                possessionOwner != cur && !SlotControlsPlayer(slot, possessionOwner))
            {
                target = possessionOwner;
            }
            else if (ball != null && (possessionOwner == null || possessionOwner.teamId != side))
            {
                ToloPlayer best = null;
                float bd = 9999f;
                for (int i = 0; i < players.Count; i++)
                {
                    ToloPlayer p = players[i];
                    if (p.teamId != side || p.IsGK || p.dead || p == cur) continue;
                    if (SlotControlsPlayer(slot, p)) continue;
                    float d = ToloMath.Dist(p.pos, ball.pos);
                    if (d < bd) { bd = d; best = p; }
                }
                if (best != null)
                {
                    float dc = ToloMath.Dist(cur.pos, ball.pos);
                    if (bd + 0.75f < dc) target = best;
                }
            }
            if (target != null && target != cur)
            {
                SetControlled(slot, target);
                if (cur.humanSlot == slot) cur.humanSlot = -1;
                autoSwitchLock[slot] = 1.1f;
            }
        }

        private void SwitchHuman(int slot)
        {
            int side = slot % 2;
            ToloPlayer cur = controlled[slot];
            ToloPlayer best = null;
            float bd = 9999f;
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer p = players[i];
                if (p.teamId != side || p.IsGK || p.dead || p == cur) continue;
                if (SlotControlsPlayer(slot, p)) continue;
                float d = Mathf.Abs(ToloMath.Dist(p.pos, ball.pos) - 1.2f);
                if (d < bd) { bd = d; best = p; }
            }
            if (best != null)
            {
                SetControlled(slot, best);
                if (cur != null && !SlotControlsPlayer(slot, cur)) cur.humanSlot = -1;
                if (slot >= 0 && slot < autoSwitchLock.Length) autoSwitchLock[slot] = 1.6f;
                audioMgr.Play("tick", 0.35f);
                if (slot == 0) OnTutorialEvent("switch");
            }
        }

        private void UpdateHumanControl(float dt)
        {
            bool netHost = net != null && net.mode == "host";
            for (int slot = 0; slot < ToloData.MaxHumans; slot++)
            {
                bool remote = netHost && netRemoteSlot[slot];
                if (!input.joined[slot] && !remote)
                {
                    slotCtrl[slot] = null;
                    continue;
                }
                int side = slot % 2;
                ToloPlayer cur = controlled[slot];
                if (cur == null || cur.teamId != side || cur.dead)
                {
                    ToloPlayer repl = PickHumanPlayer(slot, side, cur);
                    if (repl != null) SetControlled(slot, repl);
                    else if (cur == null) SetControlled(slot, null);
                }
                else if (!remote)
                {
                    MaybeAutoSwitch(slot, dt);
                }
                ToloControl c;
                if (remote)
                {
                    c = slotCtrl[slot];
                    if (c == null) c = new ToloControl();
                    ToloControl rc = netRemoteCtrl[slot];
                    c.mx = rc.mx;
                    c.mz = rc.mz;
                    c.shootHeld = rc.shootHeld;
                    c.shootPressed = rc.shootPressed;
                    c.shortPressed = rc.shortPressed;
                    c.longPressed = rc.longPressed;
                    c.longHeld = rc.longHeld;
                    c.crossPressed = rc.crossPressed;
                    c.crossHeld = rc.crossHeld;
                    c.itemPressed = rc.itemPressed;
                    c.sprint = rc.sprint;
                    c.switchPressed = rc.switchPressed;
                    c.switchHeld = rc.switchHeld;
                    c.fartHeld = rc.fartHeld;
                    c.fartPressed = rc.fartPressed;
                    rc.ClearEdges();
                }
                else
                {
                    c = input.Get(slot);
                    if (slot == 0)
                    {
                        if (Input.GetKeyDown(KeyCode.G)) c.fartPressed = true;
                        if (Input.GetKey(KeyCode.G)) c.fartHeld = true;
                    }
                }
                if (c.switchPressed)
                {
                    SwitchHuman(slot);
                    c.switchPressed = false;
                }
                slotCtrl[slot] = c;
            }
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer p = players[i];
                if (p.humanSlot >= 0 && p.humanSlot < slotCtrl.Length && controlled[p.humanSlot] == p && slotCtrl[p.humanSlot] != null)
                {
                    p.ctrl = slotCtrl[p.humanSlot];
                }
                else
                {
                    if (p.humanSlot >= 0) p.humanSlot = -1;
                    // La IA piensa a 20 Hz y su intencion se mantiene entre frames.
                    p.aiThinkTimer -= dt;
                    if (p.aiThinkTimer <= 0f || p.ctrl != p.aiCtrl)
                    {
                        p.aiThinkTimer = 0.05f;
                        ToloAI.Compute(p, this);
                    }
                    else
                    {
                        p.ctrl = p.aiCtrl;
                    }
                }
            }
        }

        public bool IsControlledByHuman(ToloPlayer p)
        {
            return p != null && p.humanSlot >= 0 && p.humanSlot < controlled.Length && controlled[p.humanSlot] == p;
        }

        public void PlaceMenuFormation()
        {
            if (ball != null) ball.Reset(Vector3.zero);
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer p = players[i];
                int atk = TeamAttack(p.teamId);
                float x = atk * (-4.2f - p.index * 1.25f);
                float z = (p.index - 2) * 2.7f + (p.teamId == 0 ? 0.6f : -0.6f);
                p.Reset(new Vector3(x, 0f, z), new Vector2(atk, 0f), true);
                p.UpdateVisual(0f, false, time);
            }
        }

        // ------------------------------------------------------------
        //  Inicio de partido / saques
        // ------------------------------------------------------------
        public void Kickoff(bool first)
        {
            ResetReplayBuffer();
            ClearStreaker();
            ClearZones();
            ClearProjectiles();
            ClearNurses();
            ClearPickups();
            SpawnInitialItems();
            if (dog != null)
            {
                dog.Reset();
                dog.spawnTimer = gameMode == "practica" ? 8f : ToloMath.Rand(18f, 32f);
            }
            state = StateCountdown;
            stateTime = 0f;
            countdown = first ? 3f : 2f;
            lastCount = 99;
            pendingEnd = false;
            hitStop = 0f;
            accumulator = 0f;
            ClearPossession();
            if (ball != null)
            {
                ball.Reset(Vector3.zero);
                ball.looseTimer = 0.4f;
            }
            float[] spotX = { -2.9f, -2.9f, -6.6f, -10.2f, -15.9f };
            float[] spotZ = { -3.0f, 3.0f, 0f, -1.2f, 0f };
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer p = players[i];
                if (!first && p.dead) continue;
                if (!first && p.dead) continue;
                int atk = TeamAttack(p.teamId);
                int idx = Mathf.Clamp(p.index, 0, spotX.Length - 1);
                float sx = atk * spotX[idx];
                float sz = spotZ[idx] * (p.teamId == 0 ? 1f : -1f);
                p.Reset(new Vector3(sx, 0f, sz), new Vector2(atk, 0f), first);
            }
            audioMgr.Play("whistle", 0.7f);
        }

        public void StartPenalties(bool standalone)
        {
            state = StatePenalties;
            stateTime = 0f;
            hitStop = 0f;
            momentumTeam = -1;
            momentumChain = 0;
            momentumTimer = 0f;
            ClearZones();
            ClearProjectiles();
            ClearNurses();
            ClearPickups();
            if (dog != null) dog.Reset();
            ClearPossession();
            penalty = new ToloPenalty();
            penaltyResult = null;
            audioMgr.Play("whistle", 0.8f);
            string title = standalone ? "¡TANDA DE PENALES!" : "¡A PENALES!";
            string sub = standalone ? "Se define desde el punto penal" : "Empate: se define desde el punto penal";
            Say(title, sub, "goal");
            SetupPenaltyKick();
        }

        private ToloPlayer[] TeamOutfield(int teamId)
        {
            List<ToloPlayer> list = new List<ToloPlayer>();
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer p = players[i];
                if (p.teamId == teamId && !p.IsGK) list.Add(p);
            }
            if (list.Count == 0)
            {
                for (int i = 0; i < players.Count; i++)
                    if (players[i].teamId == teamId) list.Add(players[i]);
            }
            return list.ToArray();
        }

        public ToloPlayer GetTeamGK(int teamId)
        {
            for (int i = 0; i < players.Count; i++)
                if (players[i].teamId == teamId && players[i].IsGK) return players[i];
            return null;
        }

        public ToloPlayer CarrierOf(int teamId)
        {
            ToloPlayer best = null;
            float bd = 1.6f;
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer p = players[i];
                if (p.teamId != teamId || p.stunTimer > 0f || p.dead) continue;
                float d = ToloMath.Dist(p.pos, ball.pos);
                if (d < bd) { bd = d; best = p; }
            }
            return best;
        }

        public ToloPlayer NearestToBall(int teamId)
        {
            ToloPlayer best = null;
            float bd = 999f;
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer p = players[i];
                if (p.teamId != teamId || p.dead) continue;
                float d = ToloMath.Dist(p.pos, ball.pos);
                if (d < bd) { bd = d; best = p; }
            }
            return best;
        }

        private void SetupPenaltyKick()
        {
            ToloPenalty pn = penalty;
            if (pn == null) return;
            int turn = pn.turn;
            int atk = TeamAttack(turn);
            ToloPlayer[] outfield = TeamOutfield(turn);
            ToloPlayer kicker = outfield.Length > 0 ? outfield[(pn.kicksTaken[turn] + 1) % outfield.Length] : null;
            ToloPlayer keeper = GetTeamGK(1 - turn);
            if (keeper == null)
            {
                for (int i = 0; i < players.Count; i++)
                    if (players[i].teamId == 1 - turn) { keeper = players[i]; break; }
            }
            pn.kicker = kicker;
            pn.keeper = keeper;
            pn.phase = "ready";
            pn.timer = 1.7f;
            pn.charge = 0f;
            pn.aim = 0f;
            pn.result = null;
            pn.resultTimer = 0f;
            pn.flightTimer = 0f;
            pn.keeperTargetZ = 0f;
            pn.keeperDive = false;
            pn.resolved = false;

            float goalX = atk * ToloData.HalfL;
            float spotX = goalX - atk * 9.5f;
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer p = players[i];
                p.dead = false;
                p.stunTimer = 0f;
                p.slowTimer = 0f;
                p.hp = p.maxHp;
                if (p == kicker)
                {
                    p.Reset(new Vector3(spotX - atk * 0.8f, 0f, 0f), new Vector2(atk, 0f), false);
                }
                else if (p == keeper)
                {
                    p.Reset(new Vector3(goalX - atk * 0.72f, 0f, 0f), new Vector2(-atk, 0f), false);
                    pn.keeperKickZ = p.pos.z;
                }
                else
                {
                    float z = Mathf.Clamp(-8f + p.index * 3.4f + (p.teamId == 0 ? -0.8f : 0.8f), -9.2f, 9.2f);
                    int pAtk = TeamAttack(p.teamId);
                    p.Reset(new Vector3(-pAtk * 4.5f + (p.index - 2) * 0.9f, 0f, z), new Vector2(pAtk, 0f), false);
                }
                p.charging = false;
                p.charge = 0f;
                p.tackleTimer = 0f;
                p.ClearItem();
            }
            if (ball != null)
            {
                ball.Reset(new Vector3(spotX, ToloData.BallRadius, 0f));
                ball.looseTimer = 0f;
                ball.inNet = false;
            }
            if (rig != null) rig.Snap(new Vector3(spotX - atk * 3.6f, 3.3f, 2.9f), new Vector3(goalX - atk * 0.6f, 1.2f, 0f));
            audioMgr.Play("tick", 0.5f);
        }

        private int HumanSlotForTeam(int teamId)
        {
            if (input == null) return -1;
            for (int slot = 0; slot < ToloData.MaxHumans; slot++)
                if (input.joined[slot] && slot % 2 == teamId) return slot;
            return -1;
        }

        private void TakePenaltyShot()
        {
            ToloPenalty pn = penalty;
            if (pn == null || pn.phase != "ready") return;
            ToloPlayer kicker = pn.kicker;
            int atk = TeamAttack(pn.turn);
            float goalX = atk * ToloData.HalfL;
            int humanSlot = HumanSlotForTeam(pn.turn);
            float aim = pn.aim;
            float power = pn.charge;
            if (humanSlot < 0)
            {
                aim = PenaltyAimOptions[ToloMath.RandInt(0, PenaltyAimOptions.Length)] + ToloMath.Rand(-0.08f, 0.08f);
                power = ToloMath.Rand(0.65f, 1f);
            }
            aim = Mathf.Clamp(aim, -1f, 1f);
            power = Mathf.Clamp(power, 0.18f, 1f);
            float targetZ = Mathf.Clamp(aim * (ToloData.GoalW - 0.35f), -ToloData.GoalW + 0.3f, ToloData.GoalW - 0.3f);
            float dx = goalX - ball.pos.x;
            float dz = targetZ - ball.pos.z;
            float dl = Mathf.Sqrt(dx * dx + dz * dz);
            if (dl < 0.01f) dl = 1f;
            float speed = 19f + power * 9f;
            ball.vel = new Vector3((dx / dl) * speed, 1.0f + power * 1.7f, (dz / dl) * speed);
            ball.curve = Mathf.Clamp(aim * 0.05f, -0.12f, 0.12f);
            ball.lastTouch = kicker;
            ball.lastKicker = kicker;
            ball.lastKickTime = time;
            if (kicker != null)
            {
                kicker.kickAnim = 0.28f;
                kicker.lastKickAt = time;
            }
            audioMgr.Play("kick", 1.1f);
            rig.AddTrauma(0.06f);
            float skill = Mathf.Clamp(gkSkill, 0.45f, 1.15f);
            float readChance = 0.04f + skill * 0.18f;
            float guess;
            if (ToloMath.Chance(readChance))
            {
                guess = targetZ + ToloMath.Rand(-0.55f, 0.55f);
            }
            else
            {
                float r = Random.value;
                if (r < 0.34f) guess = -ToloData.GoalW + ToloMath.Rand(0.15f, 0.75f);
                else if (r < 0.68f) guess = ToloMath.Rand(-0.5f, 0.5f);
                else guess = ToloData.GoalW - ToloMath.Rand(0.15f, 0.75f);
            }
            pn.keeperTargetZ = Mathf.Clamp(guess, -ToloData.GoalW - 0.15f, ToloData.GoalW + 0.15f);
            pn.keeperDive = true;
            pn.phase = "flight";
            pn.flightTimer = 0f;
            pn.result = null;
            pn.resolved = false;
        }

        private void FinishPenaltyKick(string result)
        {
            ToloPenalty pn = penalty;
            if (pn == null || pn.phase == "result") return;
            pn.phase = "result";
            pn.result = result;
            pn.resultTimer = 1.55f;
            pn.kicksTaken[pn.turn]++;
            ToloPlayer kicker = pn.kicker;
            string kickerName = kicker != null ? kicker.name : "ALGUIEN";
            if (result == "goal")
            {
                pn.scored[pn.turn]++;
                pn.history[pn.turn].Add("gol");
                Say("¡GOL EN PENALES!", kickerName + " · " + matchTeams[pn.turn].name, "goal");
                audioMgr.Play("goal", 0.9f);
                rig.PunchFov(4f);
                audioMgr.Play("crowd", 0.6f);
            }
            else if (result == "save")
            {
                pn.history[pn.turn].Add("atajada");
                string keeperName = pn.keeper != null ? pn.keeper.name : "EL ARQUERO";
                Say("¡ATAJÓ " + keeperName + "!", "PENAL PARA " + matchTeams[pn.turn].name, "save");
                audioMgr.Play("save", 0.9f);
                rig.PunchFov(3f);
            }
            else
            {
                pn.history[pn.turn].Add("afuera");
                Say("¡AFUERA!", kickerName + " la mandó a pasear", "info");
                audioMgr.Play("ui", 0.5f);
            }
        }

        private int CheckPenaltyWinner()
        {
            ToloPenalty pn = penalty;
            if (pn == null) return -1;
            int s0 = pn.scored[0], s1 = pn.scored[1], k0 = pn.kicksTaken[0], k1 = pn.kicksTaken[1];
            if (k0 < 5 || k1 < 5)
            {
                int rem0 = Mathf.Max(0, 5 - k0);
                int rem1 = Mathf.Max(0, 5 - k1);
                if (s0 > s1 + rem1) return 0;
                if (s1 > s0 + rem0) return 1;
                return -1;
            }
            if (k0 == k1)
            {
                if (s0 > s1) return 0;
                if (s1 > s0) return 1;
            }
            return -1;
        }

        private void AdvancePenalty()
        {
            ToloPenalty pn = penalty;
            if (pn == null) return;
            int winner = CheckPenaltyWinner();
            if (winner >= 0)
            {
                penaltyResult = new ToloPenaltyResult();
                penaltyResult.score[0] = pn.scored[0];
                penaltyResult.score[1] = pn.scored[1];
                penaltyResult.winner = winner;
                penaltyResult.history = new List<string>[] { new List<string>(pn.history[0]), new List<string>(pn.history[1]) };
                penalty = null;
                audioMgr.Play("whistle", 0.9f);
                Say("¡" + matchTeams[winner].name + " GANA EN PENALES!", "PENALES " + pn.scored[0] + " - " + pn.scored[1], "goal");
                EndMatch();
                return;
            }
            pn.turn = 1 - pn.turn;
            if (pn.turn == 0) pn.sudden = pn.kicksTaken[0] >= 5 && pn.kicksTaken[1] >= 5;
            SetupPenaltyKick();
        }

        public void EndMatch()
        {
            if (state == StateEnded) return;
            state = StateEnded;
            stateTime = 0f;
            hitStop = 0f;
            ClearNurses();
            ClearStreaker();
            ClearZones();
            ClearProjectiles();
            int winner = -1;
            if (penaltyResult != null) winner = penaltyResult.winner;
            else if (score[0] != score[1]) winner = score[0] > score[1] ? 0 : 1;
            endWinner = winner;
            Haptic();
            audioMgr.Play("end", 0.9f);
            audioMgr.Play("crowd", 0.5f);
            audioMgr.Play("whistle", 0.6f);
            int humanTeam = HumanTeam();
            string title;
            bool cupMatch = settings.cupMode && gameMode == "copa";
            bool cupAdvanced = false;
            bool cupChampion = false;
            if (cupMatch)
            {
                bool humanWon = winner >= 0 && winner == humanTeam;
                if (settings.cupStage >= 2)
                {
                    if (humanWon)
                    {
                        cupResult = "champion";
                        cupChampion = true;
                        title = "¡CAMPEÓN DE LA COPA!";
                    }
                    else
                    {
                        cupResult = "runnerup";
                        title = "SUBCAMPEÓN DE LA COPA";
                    }
                    settings.cupMode = false;
                }
                else if (humanWon)
                {
                    cupResult = "advanced";
                    cupAdvanced = true;
                    title = settings.cupStage == 0 ? "¡A SEMIFINALES!" : "¡A LA FINAL!";
                    settings.cupStage++;
                }
                else
                {
                    cupResult = "eliminated";
                    title = "AFUERA DE LA COPA";
                    settings.cupMode = false;
                }
            }
            else if (winner < 0) title = "¡EMPATE EN LA CANCHA!";
            else if (winner == humanTeam) title = "¡GANÓ " + matchTeams[winner].shortName + "!";
            else title = "¡PERDIÓ " + matchTeams[humanTeam].shortName + "!";
            voiceMgr.Banner(title, matchTeams[0].shortName + " " + score[0] + " - " + score[1] + " " + matchTeams[1].shortName, 999f);
            // registros
            if (settings.records == null) settings.records = new ToloRecords();
            ToloRecords r = settings.records;
            if (r.achievements == null || r.achievements.Length != 11) r.achievements = new bool[11];
            r.matches++;
            if (winner == humanTeam && winner >= 0)
            {
                r.wins++;
                r.winStreak++;
                if (r.winStreak > r.bestWinStreak) r.bestWinStreak = r.winStreak;
                r.goals += Mathf.Max(0, score[humanTeam]);
                if (cupChampion) { r.cups++; UnlockAchievement(3); }
                if (score[1 - humanTeam] == 0) UnlockAchievement(5);
                if (penaltyResult != null && penaltyResult.winner == humanTeam)
                {
                    r.penaltyWins++;
                    UnlockAchievement(4);
                }
            }
            else
            {
                r.winStreak = 0;
            }
            // Estadísticas de carrera (paridad web): asistencias, atajadas, bajas,
            // vallas invictas y penales ganados de los jugadores del lado humano.
            int matchAssists = 0, matchSaves = 0, matchKills = 0;
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer pl = players[i];
                if (pl == null || pl.teamId != humanTeam) continue;
                matchAssists += pl.assists;
                matchSaves += pl.saves;
                matchKills += pl.kills;
            }
            r.careerAssists += matchAssists;
            r.careerSaves += matchSaves;
            r.careerKills += matchKills;
            if (winner == humanTeam && winner >= 0 && score[1 - humanTeam] == 0) r.careerCleanSheets++;
            if (penaltyResult != null && penaltyResult.winner == humanTeam) r.careerPenaltiesWon++;
            // Historial de últimos partidos (paridad web: hasta 8, se muestran 3-4).
            int[] histScore = penaltyResult != null ? penaltyResult.score : score;
            ToloMatchRecord rec = new ToloMatchRecord();
            rec.score = new int[] { histScore[0], histScore[1] };
            rec.winner = winner;
            rec.mode = gameMode == "penales" ? "penales" : (cupMatch ? "copa" : "amistoso");
            rec.teams = new string[] { matchTeams[0].shortName, matchTeams[1].shortName };
            int oldCount = r.history != null ? r.history.Length : 0;
            int keep = Mathf.Min(8, oldCount + 1);
            ToloMatchRecord[] nextHist = new ToloMatchRecord[keep];
            nextHist[0] = rec;
            for (int i = 0; i < keep - 1 && i < oldCount; i++) nextHist[i + 1] = r.history[i];
            r.history = nextHist;
            if (cupAdvanced && fx != null) fx.Confetti(new Vector3(0f, 1.6f, 0f), 24);
            settings.Save();
        }

        // ------------------------------------------------------------
        //  Bucle principal
        // ------------------------------------------------------------
        private void ResetReplayBuffer()
        {
            replayWrite = 0;
            replayTotal = 0;
            replayAccum = 0f;
        }

        private void RecordReplayFrame()
        {
            ToloReplayFrame f = replayPool[replayWrite];
            if (f == null)
            {
                f = new ToloReplayFrame();
                replayPool[replayWrite] = f;
            }
            f.ballPos = ball != null ? ball.pos : Vector3.zero;
            f.ballVel = ball != null ? ball.vel : Vector3.zero;
            int n = Mathf.Min(players.Count, f.playerPos.Length);
            for (int i = 0; i < n; i++)
            {
                ToloPlayer p = players[i];
                f.playerPos[i] = p.pos;
                f.playerFace[i] = p.faceAngle;
            }
            replayWrite = (replayWrite + 1) % ReplayCap;
            if (replayTotal < ReplayCap) replayTotal++;
        }

        private void StartReplay()
        {
            int span = Mathf.Min(replayTotal, 96);
            if (span < 12) return;
            replayPlayCount = span;
            replayPlayStart = ((replayWrite - span) % ReplayCap + ReplayCap) % ReplayCap;
            replayTime = 0f;
            replayDuration = 2.4f;
            state = StateReplay;
            stateTime = 0f;
            if (voiceMgr != null) voiceMgr.Banner("REPLAY", "Ultimos segundos", 2.4f);
            if (audioMgr != null) audioMgr.Play("whoosh", 0.6f);
        }

        private void ApplyReplayFrame(float dt)
        {
            if (replayPlayCount <= 0) return;
            float t = replayDuration > 0.01f ? Mathf.Clamp01(replayTime / replayDuration) : 1f;
            int k = Mathf.Min(replayPlayCount - 1, Mathf.FloorToInt(t * (replayPlayCount - 1)));
            ToloReplayFrame f = replayPool[(replayPlayStart + k) % ReplayCap];
            if (f == null) return;
            if (ball != null)
            {
                ball.pos = f.ballPos;
                ball.vel = f.ballVel;
                ball.prev = f.ballPos;
                ball.Sync();
            }
            int n = Mathf.Min(players.Count, f.playerPos.Length);
            for (int i = 0; i < n; i++)
            {
                ToloPlayer p = players[i];
                p.pos = f.playerPos[i];
                p.faceAngle = f.playerFace[i];
                p.vel = Vector2.zero;
                p.speed = 0f;
                p.UpdateVisual(dt, false, time);
            }
        }

        public void ClearStreaker()
        {
            if (streaker != null) { streaker.Dispose(); streaker = null; }
        }

        private void SpawnStreaker()
        {
            if (streaker != null || state != StatePlay) return;
            bool abuela = ToloMath.Chance(0.38f);
            streaker = new ToloStreaker();
            streaker.Spawn(actorsRoot, abuela, ToloMath.Chance(0.5f) ? 1f : -1f);
            lastStreakerAt = time;
            audioMgr.Play(abuela ? "fart" : "crowd", 0.45f);
            voiceMgr.Banner(abuela ? "¡SE METIÓ LA ABUELA!" : "¡SE METIÓ UN PELADO!",
                abuela ? "La abuela vino con la chancla" : "La hinchada enloqueció", 2f);
        }

        private void UpdateStreakerSim(float dt)
        {
            streakerTimer -= dt;
            if (streaker == null && streakerTimer <= 0f && state == StatePlay && excitement > 0.25f)
            {
                SpawnStreaker();
                streakerTimer = ToloMath.Rand(35f, 55f);
            }
            if (streaker != null)
            {
                streaker.Update(dt, this);
                if (!streaker.active) streaker = null;
            }
        }

        private void UpdateLightning(float dt)
        {
            if (lightningFlash > 0f)
            {
                lightningFlash = Mathf.Max(0f, lightningFlash - dt * 3.2f);
                if (lightningLight != null) lightningLight.intensity = lightningFlash * 3.6f;
            }
            bool storm = settings.weather == 2 || (settings.weather == 0 && (venueIndex == 2 || venueIndex == 6));
            if (state == StatePlay && gameMode != "practica" && storm)
            {
                lightningTimer -= dt;
                if (lightningTimer <= 0f && lightningFlash <= 0f)
                {
                    lightningTimer = ToloMath.Rand(4.5f, 9f);
                    lightningFlash = 1f;
                    if (lightningLight != null)
                    {
                        Vector3 c = rig != null && rig.cam != null ? rig.cam.transform.position : Vector3.zero;
                        lightningLight.transform.position = new Vector3(c.x + ToloMath.Rand(-15f, 15f), 18f, c.z + 12f);
                    }
                    if (audioMgr != null) audioMgr.Play("thunder", 0.85f);
                    if (rig != null) rig.AddTrauma(0.22f);
                    StrikeLightning();
                }
            }
        }

        // Impacto de rayo (paridad web): elige un jugador vivo, lo electrocuta
        // (aturdimiento + daño 18-28) con chispas cian, zap, trauma y aviso.
        private void StrikeLightning()
        {
            if (players == null || players.Count == 0) return;
            ToloPlayer target = null;
            int pool = 0;
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer p = players[i];
                if (p == null || p.dead || p.stunTimer > 0f) continue;
                pool++;
                if (Random.Range(0, pool) == 0) target = p;
            }
            if (target == null)
            {
                for (int i = 0; i < players.Count; i++)
                {
                    ToloPlayer p = players[i];
                    if (p != null && !p.dead) { target = p; break; }
                }
            }
            if (target == null) return;
            target.stunTimer = Mathf.Max(target.stunTimer, 1.15f);
            target.vel = Vector2.zero;
            target.cover = false;
            target.charging = false;
            target.charge = 0f;
            target.actionCharge = 0f;
            target.crossMode = null;
            target.tackleTimer = 0f;
            target.dashTimer = 0f;
            int dmg = Random.Range(18, 29);
            Vector3 fp = new Vector3(target.pos.x, 1.15f, target.pos.z);
            if (fx != null)
            {
                fx.Sparks(fp, 0x9be8ff, 16, 8f);
                fx.Sparks(fp + new Vector3(0f, 0.5f, 0f), 0xffffff, 8, 5f);
                fx.SmokePuff(fp, 0xcfd9e2, 3);
            }
            if (audioMgr != null) audioMgr.Play("zap", 0.85f);
            if (rig != null) rig.AddTrauma(0.5f);
            bool killed = target.TakeDamage(dmg, null, this);
            if (voiceMgr != null)
            {
                voiceMgr.Say("¡Le cayó un rempalago a " + target.name + "!", 2.6f, false, "");
                voiceMgr.Banner("¡RAYO EN " + (target.name ?? "").ToUpperInvariant() + "!", killed ? "Quedó achichorronado en la cancha." : "Pierde " + dmg + " de vida.", 2.4f);
            }
        }

        private void Update()
        {
            float dt = Mathf.Min(Time.deltaTime, 0.05f);
            time += dt;
            stateTime += dt;
            if (net != null) net.Tick(dt);
            if (fx != null) fx.Update(dt);
            if (birds != null) birds.Update(dt);
            if (birdTimer > 0f)
            {
                birdTimer -= dt;
                if (birdTimer <= 0f)
                {
                    birdTimer = ToloMath.Rand(20f, 36f);
                    if (state == StatePlay && birds != null) birds.Spawn(Random.Range(2, 4));
                }
            }
            if (crowd != null) crowd.SetExcitement(excitement);
            UpdateLightning(dt);
            UpdateRain(dt);

            // teclas globales
            if (Input.GetKeyDown(KeyCode.Escape) || ToloInput.GamepadStartPressed())
            {
                if (state == StateMenu && ui != null && ui.CloseMenuOverlay()) { }
                else if (state == StatePaused && ui != null && ui.CloseSettings()) { }
                else if (state == StatePlay || state == StatePaused) TogglePause();
            }
            if (Input.GetKeyDown(KeyCode.Return) || Input.GetKeyDown(KeyCode.KeypadEnter))
            {
                if (state == StateMenu) { if (net == null || net.mode != "client") StartMatch(); }
                else if (state == StateEnded) { if (net == null || net.mode != "client") Rematch(); }
                else if (state == StatePaused) TogglePause();
            }
            if (Input.GetKeyDown(KeyCode.C))
            {
                if (state == StatePlay || state == StatePaused || state == StateCountdown) CycleCamera();
            }
            if (Input.GetKeyDown(KeyCode.H) && state == StateMenu && ui != null) ui.ToggleHelp();

            if (state == StateMenu)
            {
                if (audioMgr != null) audioMgr.UpdateVenueAmbience(dt, false);
                input.PollHotJoin();
                UpdateWorldVisuals(dt, StateMenu);
                UpdateCameraRig(dt, StateMenu);
                voiceMgr.Update(dt);
                return;
            }
            if (audioMgr != null) audioMgr.UpdateVenueAmbience(dt, state == StatePlay || state == StateCountdown || state == StateGoal || state == StateReplay);
            if (state == StatePaused)
            {
                return;
            }
            if (net != null && net.mode == "client")
            {
                if (state == StateCountdown || state == StatePlay || state == StateGoal || state == StateReplay)
                {
                    if (state == StateCountdown) countdown = Mathf.Max(0f, countdown - dt);
                    net.ClientFrame(dt);
                    return;
                }
            }
            if (state == StatePenalties)
            {
                UpdatePenalties(dt);
                UpdateWorldVisuals(dt, StatePenalties);
                UpdateCameraRig(dt, StatePenalties);
                voiceMgr.Update(dt);
                return;
            }
            if (state == StateCountdown)
            {
                countdown -= dt;
                int n = Mathf.CeilToInt(countdown);
                if (n != lastCount && n > 0 && n <= 3)
                {
                    lastCount = n;
                    audioMgr.Play("tick", 0.55f);
                }
                if (countdown <= 0f)
                {
                    state = StatePlay;
                    stateTime = 0f;
                    lastCount = 99;
                    audioMgr.Play("whistle", 0.8f);
                }
                UpdateWorldVisuals(dt, StateCountdown);
                UpdateCameraRig(dt, StateCountdown);
                voiceMgr.Update(dt);
                return;
            }
            if (state == StateReplay)
            {
                replayTime += dt;
                ApplyReplayFrame(dt);
                UpdateCameraRig(dt, StateReplay);
                voiceMgr.Update(dt);
                if (replayTime >= replayDuration)
                {
                    state = StateGoal;
                    stateTime = 0f;
                    goalTimer = 1.9f;
                    if (voiceMgr != null)
                        voiceMgr.Banner(goalScorer != null ? "¡GOOOL DE " + goalScorer.name + "!" : "¡GOOOL!", "", 1.9f);
                }
                return;
            }
            if (state == StateGoal)
            {
                goalTimer -= dt;
                UpdateWorldVisuals(dt, StateGoal);
                UpdateCameraRig(dt, StateGoal);
                voiceMgr.Update(dt);
                if (goalTimer <= 0f)
                {
                    if (pendingEnd) EndMatch();
                    else Kickoff(false);
                }
                return;
            }
            if (state == StateEnded)
            {
                UpdateWorldVisuals(dt, StateEnded);
                UpdateCameraRig(dt, StateEnded);
                return;
            }

            // StatePlay
            UpdateHumanControl(dt);
            float scale = 1f;
            if (hitStop > 0f)
            {
                scale = 0.08f;
                hitStop -= dt;
            }
            accumulator += dt * scale;
            if (accumulator > Step * 8f) accumulator = Step * 8f;
            int steps = 0;
            while (accumulator >= Step && steps < 8 && state == StatePlay)
            {
                Simulate(Step);
                accumulator -= Step;
                steps++;
            }
            UpdateWorldVisuals(dt, StatePlay);
            UpdateCameraRig(dt, StatePlay);
            voiceMgr.Update(dt);
        }

        private void Simulate(float dt)
        {
            if (state != StatePlay) return;
            if (momentumTimer > 0f)
            {
                momentumTimer -= dt;
                if (momentumTimer <= 0f)
                {
                    momentumTimer = 0f;
                    momentumTeam = -1;
                    momentumChain = 0;
                }
            }
            if (gameMode != "practica")
            {
                matchTime -= dt;
                if (matchTime > 0f && matchTime <= 10.5f)
                {
                    int sec = Mathf.CeilToInt(matchTime);
                    if (sec != lastMatchTick && sec >= 1 && sec <= 10)
                    {
                        lastMatchTick = sec;
                        audioMgr.Play("tick", 0.45f);
                        if (sec == 10 && voiceMgr != null)
                            voiceMgr.Banner("¡ÚLTIMOS 10 SEGUNDOS!", "¡Definan el partido!", 1.6f);
                    }
                }
            }
            else if (challenge != null && !challenge.done)
            {
                challenge.timeLeft -= dt;
                if (challenge.timeLeft <= 0f)
                {
                    challenge.timeLeft = 0f;
                    challenge.done = true;
                    challenge.won = false;
                    voiceMgr.Banner("TIEMPO AGOTADO", challenge.title, 2.2f);
                    audioMgr.Play("end", 0.6f);
                }
            }
            for (int i = 0; i < players.Count; i++) UpdatePlayer(players[i], dt, true);
            ResolvePlayerCollisions(dt);
            if (ball != null) ball.Update(dt, this);
            ResolveBallInteractions(dt);
            UpdatePossession(dt);
            UpdateTutorialProgress(dt);
            UpdateStreakerSim(dt);
            replayAccum += dt;
            int guard = 0;
            while (replayAccum >= 1f / 30f && guard < 4)
            {
                replayAccum -= 1f / 30f;
                RecordReplayFrame();
                guard++;
            }
            CheckGoal();
            if (state != StatePlay) return;
            UpdatePickupsSim(dt);
            if (dog != null) dog.Update(dt, this);
            UpdateNursesSim(dt);
            UpdateTripZones(dt);
            UpdateFartZones(dt);
            UpdateProjectiles(dt);

            if (gameMode != "practica" && matchTime <= 0f && state == StatePlay)
            {
                matchTime = 0f;
                if (score[0] == score[1]) StartPenalties(false);
                else EndMatch();
            }
        }

        private void UpdateWorldVisuals(float dt, string stateName)
        {
            // En menu y pantalla final los jugadores quedan estaticos: no hace
            // falta recalcular sus transforms cada frame.
            if (stateName != StateMenu && stateName != StateEnded)
            {
                for (int i = 0; i < players.Count; i++)
                {
                    ToloPlayer p = players[i];
                    p.UpdateVisual(dt, IsControlledByHuman(p) && stateName == StatePlay, time);
                }
            }
            for (int i = 0; i < pickups.Count; i++)
            {
                if (pickups[i] != null && pickups[i].active) pickups[i].Update(dt);
            }
            if (ball != null && ball.visible && stateName != StateMenu && stateName != StateEnded) ball.Sync();
            if (streaker != null && streaker.active) streaker.UpdateVisual(dt);
            if (rig != null)
            {
                float target = stateName == StateGoal ? 1f : 0f;
                excitement = Mathf.Lerp(excitement, target, 1f - Mathf.Exp(-2f * dt));
            }
        }

        private void UpdateCameraRig(float dt, string stateName)
        {
            if (rig == null) return;
            string phase = "play";
            if (stateName == StateMenu) phase = "menu";
            else if (stateName == StateGoal || stateName == StateEnded || stateName == StateReplay) phase = "goal";
            else if (stateName == StateCountdown) phase = "play";
            else if (stateName == StatePenalties) phase = "penalties";
            Vector3 bp = ball != null ? ball.pos : Vector3.zero;
            Vector3 bv = ball != null ? ball.vel : Vector3.zero;
            rig.Update(dt, phase, bp, bv, Vector3.zero);
        }

        // ------------------------------------------------------------
        //  Jugador: fisica, acciones y estados
        // ------------------------------------------------------------
        private bool BallNear(ToloPlayer p, float range)
        {
            return ball != null && ToloMath.Dist(p.pos, ball.pos) < range && ball.pos.y < 1.9f;
        }

        private void ClampPlayer(ToloPlayer p)
        {
            float limX = ToloData.HalfL - 0.35f;
            float limZ = ToloData.HalfW - 0.35f;
            p.pos.x = Mathf.Clamp(p.pos.x, -limX, limX);
            p.pos.z = Mathf.Clamp(p.pos.z, -limZ, limZ);
        }

        private void UpdatePlayer(ToloPlayer p, float dt, bool playing)
        {
            p.TickTimers(dt);
            if (p.dead)
            {
                if (p.deadSlideT < 1.15f)
                {
                    p.deadSlideT += dt;
                    float drag = p.knockY > 0.01f ? 1.0f : 4.6f;
                    p.vel *= Mathf.Exp(-drag * dt);
                    if (Mathf.Abs(p.vel.x) + Mathf.Abs(p.vel.y) > 0.03f)
                    {
                        p.pos.x += p.vel.x * dt;
                        p.pos.z += p.vel.y * dt;
                        ClampPlayer(p);
                    }
                    else p.vel = Vector2.zero;
                }
                else p.vel = Vector2.zero;
                p.speed = 0f;
                if (p.deadTime > 32f && state == StatePlay)
                {
                    int atk = TeamAttack(p.teamId);
                    p.Revive(new Vector3(-atk * (ToloData.HalfL - 3f), 0f, ToloMath.Rand(-4f, 4f)), 0.7f);
                    Say("¡VOLVIÓ AL BARRIO!", p.name + " se levantó como pudo", "save");
                }
                return;
            }
            if (p.stunTimer > 0f)
            {
                p.stunElapsed += dt;
                float drag = p.knockY > 0.02f ? 1.1f : 4.3f;
                p.vel *= Mathf.Exp(-drag * dt);
                p.pos.x += p.vel.x * dt;
                p.pos.z += p.vel.y * dt;
                ClampPlayer(p);
                p.charging = false;
                p.charge = 0f;
                p.actionCharge = 0f;
                p.cover = false;
                p.speed = p.vel.magnitude;
                if (p.stunTimer <= 0f)
                {
                    p.knockActive = false;
                    p.vel = Vector2.zero;
                }
                return;
            }

            ToloControl c = p.ctrl;
            bool locked = !playing;
            float mx = locked ? 0f : c.mx;
            float mz = locked ? 0f : c.mz;
            float ml = Mathf.Sqrt(mx * mx + mz * mz);
            if (ml > 1f) { mx /= ml; mz /= ml; ml = 1f; }
            bool moving = ml > 0.08f;

            bool nearBall = BallNear(p, 1.95f);
            bool hasBall = nearBall && possessionTeam == p.teamId;
            // cancha mojada (LLUVIA = 2): menos agarre, frenada mas larga y arranque mas suave
            float wet = (settings != null && settings.weather == 2) ? 1f : 0f;
            // malherido: cojea y pierde algo de reaccion
            float limp = (!p.dead && p.hp > 0f && p.hp <= p.maxHp * 0.3f) ? 1f : 0f;
            float bodyDrain = p.info != null && p.info.bodyType == "fat" ? 1.12f : (p.info != null && p.info.bodyType == "thin" ? 0.9f : 1f);
            float bodyRegen = p.info != null && p.info.bodyType == "fat" ? 0.92f : (p.info != null && p.info.bodyType == "thin" ? 1.08f : 1f);
            p.cover = !locked && c.shootHeld && !nearBall;

            // pedo directo (P1) y carga de pedo con G
            if (!locked && p.humanSlot == 0 && c.fartPressed && !p.charging && p.fartCd <= 0f)
            {
                p.fartCd = 6f;
                Fart(p);
            }
            else if (!locked && p.humanSlot == 0 && c.fartHeld && !c.shootHeld && p.fartCd <= 0f && !p.charging)
            {
                p.fartCharge += dt;
                if (p.fartCharge >= 0.85f)
                {
                    p.fartCharge = 0f;
                    p.fartCd = 6f;
                    Fart(p);
                }
            }
            else
            {
                p.fartCharge = Mathf.Max(0f, p.fartCharge - dt * 3f);
            }

            // stamina / velocidad
            bool wantSprint = c.sprint && !p.charging && !p.cover && !locked;
            if (p.staminaBlocked && p.stamina > 22f) p.staminaBlocked = false;
            float maxSpeed = p.baseSpeed;
            if (wantSprint && moving && p.stamina > 0f && !p.staminaBlocked)
            {
                // sprint progresivo: cambio de ritmo inicial y ~0.5 s hasta el tope
                p.sprintRamp = Mathf.Min(1f, p.sprintRamp + dt / 0.5f);
                float ease = 1f - (1f - p.sprintRamp) * (1f - p.sprintRamp);
                float rampEase = 0.12f + 0.88f * ease;
                maxSpeed = p.baseSpeed + (p.sprintSpeed - p.baseSpeed) * rampEase * (maxSpeed / Mathf.Max(p.baseSpeed, 0.01f));
                p.stamina = Mathf.Max(0f, p.stamina - p.size.staminaDrain * bodyDrain * dt);
                if (p.stamina <= 0.5f) p.staminaBlocked = true;
            }
            else
            {
                p.sprintRamp = Mathf.Max(0f, p.sprintRamp - dt / 0.28f);
                float regenMul = moving ? 0.68f : 1.12f;
                p.stamina = Mathf.Min(100f, p.stamina + p.size.staminaRegen * bodyRegen * regenMul * dt);
            }
            if (p.staminaBlocked || p.stamina < 24f)
                maxSpeed *= 0.88f + 0.12f * Mathf.Clamp01(p.stamina / 24f);
            if (p.slowTimer > 0f) maxSpeed *= 0.46f;
            if (p.charging) maxSpeed *= 0.55f;
            if (p.cover) maxSpeed *= 0.62f;
            if (p.IsGK) maxSpeed *= 0.95f;
            if (p.buffSpeedTimer > 0f) maxSpeed *= p.buffSpeed;
            maxSpeed *= TeamMomentumSpeed(p.teamId);
            // llevar la pelota pegada al pie cuesta un poquito de velocidad
            if (hasBall) maxSpeed *= 0.975f;
            if (wet > 0f) maxSpeed *= 1f - 0.025f * wet;
            if (limp > 0f) maxSpeed *= 0.92f;

            if (!locked && c.switchPressed && hasBall && p.tackleTimer <= 0f && p.stamina > 12f)
            {
                // pequena gambeta (amague) con el boton de cambio cuando se tiene la pelota
                p.dashTimer = 0.2f;
                Vector2 dd = moving ? new Vector2(mx, mz) : p.Forward;
                p.dashDir = ToloMath.Norm(dd, p.Forward);
                p.stamina = Mathf.Max(0f, p.stamina - 12f);
                audioMgr.Play("whoosh", 0.35f);
                AdvancePractice("amagues");
            }
            c.switchPressed = false;

            if (p.dashTimer > 0f)
            {
                p.vel = p.dashDir * 12.5f;
            }
            else if (p.tackleTimer > 0f)
            {
                float fade = 0.72f + 0.28f * Mathf.Clamp01(p.tackleTimer / 0.32f);
                float wetBoost = (settings != null && settings.weather == 2) ? 1.08f : 1f;
                float boost = (12.5f + (p.tacklePower - 1f) * 4.5f) * fade * wetBoost;
                p.vel = p.tackleDir * boost;
            }
            else
            {
                float curSpeed = p.vel.magnitude;
                float accelRate = p.accel * (1f - 0.11f * wet) * (1f - 0.1f * limp);
                if (moving && curSpeed > 1.2f)
                {
                    float inLen = Mathf.Max(0.001f, Mathf.Sqrt(mx * mx + mz * mz));
                    float nx = mx / inLen, nz = mz / inLen;
                    float dotDir = (p.vel.x * nx + p.vel.y * nz) / curSpeed;
                    accelRate *= dotDir > 0.35f ? 1.08f : (dotDir > -0.2f ? 0.88f : 0.64f);
                    if (curSpeed > 5.2f) accelRate *= 0.92f;
                    if (curSpeed > 4.8f - 0.9f * wet && dotDir < 0.05f && p.skidTimer <= 0f)
                    {
                        p.skidTimer = 0.32f;
                        p.pivotTimer = Mathf.Max(p.pivotTimer, dotDir < -0.25f ? 0.2f : 0.13f);
                        p.vel *= dotDir < -0.25f ? 0.86f : 0.94f;
                        p.stamina = Mathf.Max(0f, p.stamina - (dotDir < -0.25f ? 2.4f : 1.4f));
                        if (p.stamina <= 0.5f) p.staminaBlocked = true;
                        if (this.fx != null) this.fx.SmokePuff(new Vector3(p.pos.x, 0.1f, p.pos.z), 0xc8b79c, 1);
                        audioMgr.Play("bounce", dotDir < -0.25f ? 0.16f : 0.1f);
                    }
                    if (p.skidTimer > 0f && dotDir < 0.2f) p.vel *= 1f - 1.1f * dt;
                }
                else if (!moving)
                {
                    // frenada con peso: a mas velocidad desliza antes de clavar los pies
                    accelRate *= (0.5f + 0.36f * Mathf.Clamp01(1f - curSpeed / 8f)) * (1f - 0.25f * wet);
                    if (curSpeed > 6.2f && p.skidTimer <= 0f)
                    {
                        p.skidTimer = 0.3f;
                        if (this.fx != null) this.fx.SmokePuff(new Vector3(p.pos.x, 0.1f, p.pos.z), 0xc8b79c, 1);
                        audioMgr.Play("bounce", 0.12f);
                    }
                }
                else
                {
                    accelRate *= 1.12f;
                }
                if (p.pivotTimer > 0f) accelRate *= 0.74f;
                // piernas cansadas: por debajo de 24 de stamina tambien cuesta arrancar
                if (p.staminaBlocked || p.stamina < 24f) accelRate *= 0.86f + 0.14f * Mathf.Clamp01(p.stamina / 24f);
                // desbalanceado tras un choque de hombro
                float jostleMove = Mathf.Clamp01(p.jostleTimer / 0.22f);
                if (jostleMove > 0f) accelRate *= 1f - 0.15f * jostleMove;
                if (wantSprint && moving && p.stamina > 0f && !p.staminaBlocked) accelRate *= 1.06f;

                if (moving)
                {
                    // inercia vectorial: avance rapido, componente lateral tarda en morir
                    float len = Mathf.Max(0.001f, Mathf.Sqrt(mx * mx + mz * mz));
                    float dx = mx / len, dz = mz / len;
                    float vf = p.vel.x * dx + p.vel.y * dz;
                    float vlx = p.vel.x - dx * vf;
                    float vlz = p.vel.y - dz * vf;
                    float tF = 1f - Mathf.Exp(-accelRate * dt);
                    float latGrip = accelRate * ((curSpeed > 5.5f || p.pivotTimer > 0f) ? 0.58f : 0.76f) * (1f - 0.26f * wet);
                    float tL = 1f - Mathf.Exp(-latGrip * dt);
                    vf += (maxSpeed - vf) * tF;
                    vlx *= 1f - tL;
                    vlz *= 1f - tL;
                    p.vel = new Vector2(dx * vf + vlx, dz * vf + vlz);
                }
                else
                {
                    float t = 1f - Mathf.Exp(-accelRate * dt);
                    p.vel = Vector2.Lerp(p.vel, Vector2.zero, t);
                }
                if (p.stunTimer <= 0f && p.vel.sqrMagnitude < 0.0004f) p.vel = Vector2.zero;
            }
            p.pos.x += p.vel.x * dt;
            p.pos.z += p.vel.y * dt;
            ClampPlayer(p);
            float prevSp = p.speed;
            p.speed = p.vel.magnitude;
            if (dt > 0.0001f)
                p.accelKick = ToloMath.Damp(p.accelKick, Mathf.Clamp(((p.speed - prevSp) / dt) / 18f, -1f, 1f), 6f, dt);

            // pasos: polvito al correr o salpicadura si la cancha esta mojada
            if (playing && !p.dead && p.stunTimer <= 0f && p.speed > 2.2f)
            {
                p.stepFxTimer -= dt;
                if (p.stepFxTimer <= 0f)
                {
                    p.stepFxTimer = p.IsGK ? 0.3f : 0.26f - Mathf.Min(0.08f, p.speed * 0.008f);
                    if (this.fx != null)
                    {
                        int dustCol = wet > 0f ? 0x9fb7c9 : (p.IsGK ? 0x9fd8ff : 0xbfae94);
                        this.fx.SmokePuff(new Vector3(p.pos.x, 0.06f, p.pos.z), dustCol, 1);
                    }
                }
            }

            // orientacion
            float fx = 0f, fz = 0f;
            if (c.faceX != 0f || c.faceZ != 0f)
            {
                fx = c.faceX; fz = c.faceZ;
            }
            else if (moving)
            {
                fx = mx; fz = mz;
            }
            else if (possessionOwner == p && ball != null)
            {
                fx = ball.pos.x - p.pos.x; fz = ball.pos.z - p.pos.z;
            }
            else
            {
                int atk = TeamAttack(p.teamId);
                fx = atk * ToloData.HalfL - p.pos.x;
                fz = -p.pos.z * 0.2f;
            }
            if (p.charging)
            {
                float gx = TeamAttack(p.teamId) * ToloData.HalfL;
                fx = gx - p.pos.x;
                fz = Mathf.Clamp(-p.pos.z, -4f, 4f);
            }
            if (p.tackleTimer > 0f)
            {
                fx = p.tackleDir.x; fz = p.tackleDir.y;
            }
            if (p.dashTimer > 0f)
            {
                fx = p.dashDir.x; fz = p.dashDir.y;
            }
            if (Mathf.Abs(fx) > 0.0001f || Mathf.Abs(fz) > 0.0001f)
            {
                float targetAngle = Mathf.Atan2(fx, fz);
                // a sprint cuesta mas girar el cuerpo; plantando el pie recupera agilidad
                float speedTurn = 1f - 0.32f * Mathf.Clamp01(p.speed / Mathf.Max(0.01f, p.sprintSpeed));
                float plantTurn = p.pivotTimer > 0f ? 1.18f : 1f;
                float actionTurn = p.charging ? 0.88f : (!string.IsNullOrEmpty(p.crossMode) ? 0.92f : 1f);
                float tiredTurn = (p.staminaBlocked || p.stamina < 24f) ? 0.92f + 0.08f * Mathf.Clamp01(p.stamina / 24f) : 1f;
                float jostleTurn = 1f - 0.12f * Mathf.Clamp01(p.jostleTimer / 0.22f);
                float carryTurn = hasBall ? 0.95f : 1f;
                float limpTurn = 1f - 0.06f * limp;
                p.faceAngle = ToloMath.DampAngle(p.faceAngle, targetAngle, p.turn * speedTurn * plantTurn * actionTurn * tiredTurn * jostleTurn * carryTurn * limpTurn, dt);
                p.facing = new Vector2(Mathf.Sin(p.faceAngle), Mathf.Cos(p.faceAngle));
            }

            // acciones
            bool itemEdge = c.itemPressed && !p.prevItem;
            bool crossEdge = c.crossPressed && !p.prevCross;
            bool shootEdge = c.shootPressed && !p.prevShoot;
            bool shortEdge = c.shortPressed && !p.prevShort;
            bool longEdge = c.longPressed && !p.prevLong;
            p.prevItem = c.itemPressed;
            p.prevCross = c.crossPressed;
            p.prevShoot = c.shootPressed;
            p.prevShort = c.shortPressed;
            p.prevLong = c.longPressed;

            if (!locked)
            {
                bool didHeader = false;
                if (shootEdge && nearBall && !p.IsGK && p.headerCd <= 0f && ball.pos.y > 1.05f && ball.pos.y < 2.5f)
                {
                    DoHeader(p);
                    didHeader = true;
                }
                if (!didHeader && c.shootHeld && nearBall && !p.cover && p.headerCd <= 0f)
                {
                    p.charging = true;
                    p.charge = Mathf.Min(1f, p.charge + (dt / 0.9f));
                }
                if (!c.shootHeld && p.charging)
                {
                    ReleaseShot(p, p.charge);
                }

                if (shortEdge && nearBall)
                {
                    PassBall(p, c);
                }
                if (longEdge && nearBall)
                {
                    LongPassBall(p, c);
                }
                if (nearBall && possessionTeam != 1 - p.teamId && crossEdge)
                {
                    CrossBall(p, c);
                }

                if (itemEdge && !string.IsNullOrEmpty(p.itemId) && p.itemCooldown <= 0f)
                {
                    UseItemAction(p, 0.35f);
                }
                else if (itemEdge && string.IsNullOrEmpty(p.itemId) && !nearBall)
                {
                    StartTackle(p, 0.35f);
                }

                if (crossEdge && !(nearBall && possessionTeam != 1 - p.teamId))
                {
                    float ch = c.crossHeld ? 0.85f : 0.55f;
                    if (!string.IsNullOrEmpty(p.itemId) && p.itemCooldown <= 0f) UseItemAction(p, ch);
                    else if (string.IsNullOrEmpty(p.itemId)) StartTackle(p, ch);
                }

                if (c.forceShot > 0f && nearBall)
                {
                    float fs = Mathf.Clamp(c.forceShot, 0.25f, 1f);
                    c.forceShot = 0f;
                    int atk = TeamAttack(p.teamId);
                    float gx = atk * ToloData.HalfL;
                    p.faceAngle = Mathf.Atan2(gx - p.pos.x, -p.pos.z * 0.4f);
                    p.facing = new Vector2(Mathf.Sin(p.faceAngle), Mathf.Cos(p.faceAngle));
                    p.charging = true;
                    p.charge = fs;
                    ReleaseShot(p, fs);
                }
                if (c.forceClear && BallNear(p, 2.2f))
                {
                    c.forceClear = false;
                    int atk = TeamAttack(p.teamId);
                    p.faceAngle = Mathf.Atan2(atk, 0f);
                    p.facing = new Vector2(Mathf.Sin(p.faceAngle), Mathf.Cos(p.faceAngle));
                    ClearBall(p);
                }
            }
            else
            {
                p.charging = false;
                p.charge = 0f;
                p.cover = false;
                p.actionCharge = 0f;
            }
        }

        private void StartTackle(ToloPlayer p, float charge)
        {
            if (p.tackleCd > 0f || p.stunTimer > 0f || p.dead) return;
            float ch = Mathf.Clamp(charge, 0.1f, 1f);
            // lanzarse en plancha gasta piernas (mas si es cargada)
            p.stamina = Mathf.Max(0f, p.stamina - (3f + ch * 5f));
            if (p.stamina <= 0.5f) p.staminaBlocked = true;
            float wetSlide = (settings != null && settings.weather == 2) ? 1f : 0f;
            p.tackleTimer = (0.24f + ch * 0.26f) * (1f + 0.16f * wetSlide);
            p.tackleCd = (1.1f + ch * 0.6f) * p.tackleCdMult * (1f + 0.06f * wetSlide);
            p.tackleBrutal = ch >= 0.45f;
            p.tacklePower = 1f + ch * 1.15f;
            p.tackleHit.Clear();
            p.tackleBallHit = false;
            float al = Mathf.Sqrt(p.ctrl.mx * p.ctrl.mx + p.ctrl.mz * p.ctrl.mz);
            if (al > 0.25f) p.tackleDir = new Vector2(p.ctrl.mx / al, p.ctrl.mz / al);
            else p.tackleDir = p.Forward;
            p.faceAngle = Mathf.Atan2(p.tackleDir.x, p.tackleDir.y);
            p.facing = p.tackleDir;
            p.charging = false;
            p.charge = 0f;
            p.cover = false;
            p.tackles++;
            audioMgr.Play("whoosh", ch);
            if (p.tackleBrutal) rig.AddTrauma(0.12f);
        }

        private void DoHeader(ToloPlayer p)
        {
            if (p.stunTimer > 0f || p.dead) return;
            p.charging = false;
            p.charge = 0f;
            p.headerCd = 0.45f;
            int atk = TeamAttack(p.teamId);
            float goalX = atk * ToloData.HalfL;
            float centerZ = Mathf.Clamp(-ball.pos.z * 0.6f, -ToloData.GoalW + 0.55f, ToloData.GoalW - 0.55f);
            Vector2 dir = ToloMath.Norm(new Vector2(goalX - ball.pos.x, centerZ - ball.pos.z), p.Forward);
            bool bicycle = ball.pos.y > 1.7f;
            float power = (bicycle ? 17f : 13.5f) * p.shotPower * TeamMomentumShot(p.teamId);
            float lift = bicycle ? 2.0f : -2.2f;
            KickBall(p, dir, power, lift, 0f);
            p.kickAnim = 0.3f;
            p.lastKickAt = time;
            p.shots++;
            if (p.humanSlot >= 0) OnTutorialEvent("shot");
        }

        private void ReleaseShot(ToloPlayer p, float power)
        {
            p.charging = false;
            p.charge = 0f;
            if (p.stunTimer > 0f) return;
            if (!BallNear(p, 1.95f)) return;
            if (ball.pos.y > 1.8f) return;
            int atk = TeamAttack(p.teamId);
            float goalX = atk * ToloData.HalfL;
            float centerZ = Mathf.Clamp(-ball.pos.z * 0.7f, -ToloData.GoalW + 0.55f, ToloData.GoalW - 0.55f);
            Vector2 dir;
            float curve = 0f;
            if (p.humanSlot >= 0)
            {
                float mx = p.ctrl.mx, mz = p.ctrl.mz;
                float al = Mathf.Sqrt(mx * mx + mz * mz);
                float targetZ = centerZ;
                if (al > 0.25f)
                {
                    float cgx = goalX - ball.pos.x;
                    float cgz = centerZ - ball.pos.z;
                    float cl = Mathf.Sqrt(cgx * cgx + cgz * cgz);
                    if (cl < 0.01f) cl = 1f;
                    float nx = cgx / cl, nz = cgz / cl;
                    float latX = -nz, latZ = nx;
                    float side = (mx / al) * latX + (mz / al) * latZ;
                    if (settings.aimAssist) side *= 0.45f;
                    targetZ = Mathf.Clamp(centerZ + side * (ToloData.GoalW - 0.62f + power * 0.14f), -ToloData.GoalW + 0.5f, ToloData.GoalW - 0.5f);
                    curve = Mathf.Clamp(side * (0.07f + power * 0.18f), -0.34f, 0.34f);
                }
                dir = ToloMath.Norm(new Vector2(goalX - ball.pos.x, targetZ - ball.pos.z), p.Forward);
            }
            else
            {
                Vector2 f = p.Forward;
                Vector2 g = ToloMath.Norm(new Vector2(goalX - ball.pos.x, centerZ - ball.pos.z), f);
                float dot = f.x * g.x + f.y * g.y;
                if (dot > 0.35f)
                {
                    float w = 0.45f * (dot - 0.35f) / 0.65f;
                    dir = ToloMath.Norm(new Vector2(f.x * (1f - w) + g.x * w, f.y * (1f - w) + g.y * w), g);
                }
                else dir = f;
            }
            bool volley = !p.IsGK && ball.pos.y > 0.55f;
            // Carga completa = BOMBAZO: más velocidad y trayectoria más plana.
            float sweet = power >= 0.9f ? 1.13f : 1f;
            // piernas cansadas pegan mas debil; desbalanceado por un choque sale mordido y mas alto
            float tired = 1f - Mathf.Clamp01(p.stamina / 24f);
            float off = Mathf.Clamp01(p.jostleTimer / 0.22f);
            float shotPowerVal = (10.2f + power * 18.4f) * p.shotPower * TeamMomentumShot(p.teamId) * (volley ? 1.12f : 1f) * sweet * (1f - 0.12f * tired) * (1f - 0.1f * off);
            float lift = (0.85f + power * 2.3f - (sweet > 1f ? 0.25f : 0f)) * (volley ? 1.15f : 1f) * (1f + 0.25f * off) + (p.IsGK ? 1.6f : 0f);
            KickBall(p, dir, shotPowerVal, lift, curve, power >= 0.9f);
            p.kickAnim = 0.26f;
            p.lastKickAt = time;
            p.shots++;
            if (p.humanSlot >= 0) OnTutorialEvent("shot");
        }

        private void KickBall(ToloPlayer p, Vector2 dir, float power, float lift, float curve = 0f, bool bombazo = false)
        {
            if (ball == null) return;
            Vector2 d = ToloMath.Norm(dir, p.Forward);
            ball.vel = new Vector3(d.x * power + p.vel.x * 0.18f, lift, d.y * power + p.vel.y * 0.18f);
            ball.curve = curve;
            ball.lastTouch = p;
            ball.lastKicker = p;
            ball.lastKickTime = time;
            ball.looseTimer = 0f;
            audioMgr.Play("kick", Mathf.Clamp(power / 22f, 0.35f, 1.3f));
            bool bomb = bombazo || power >= 29.5f;
            rig.AddTrauma(bomb ? 0.22f : 0.06f + power * 0.004f);
            rig.PunchFov(bomb ? 2.5f : (power > 20f ? 1.6f : 0.4f));
            excitement = Mathf.Min(1f, excitement + (bomb ? 0.18f : 0.12f));
            if (fx != null)
            {
                Vector3 bp = new Vector3(ball.pos.x, Mathf.Max(0.2f, ball.pos.y), ball.pos.z);
                if (bomb) fx.Sparks(bp, 0xfff2c9, 12, 6f);
            }
            if (bomb) hitStop = Mathf.Max(hitStop, 0.05f);
            else if (power > 19f) hitStop = Mathf.Max(hitStop, 0.025f);
        }

        private Vector2 AimDir(ToloPlayer p, ToloControl c)
        {
            if (c == null) return Vector2.zero;
            float l = Mathf.Sqrt(c.mx * c.mx + c.mz * c.mz);
            if (l < 0.25f) return Vector2.zero;
            return new Vector2(c.mx / l, c.mz / l);
        }

        public float Openness(ToloPlayer p)
        {
            float d = 12f;
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer o = players[i];
                if (o.teamId == p.teamId || o.dead) continue;
                d = Mathf.Min(d, ToloMath.Dist(p.pos, o.pos));
            }
            return d;
        }

        private ToloPlayer FindPassTarget(ToloPlayer p, ToloControl c, float minD = 2.2f, float maxD = 24f, bool longPass = false)
        {
            Vector2 aim = AimDir(p, c);
            ToloPlayer best = null;
            float bs = -999f;
            int atk = TeamAttack(p.teamId);
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer mate = players[i];
                if (mate == p || mate.teamId != p.teamId || mate.IsGK || mate.dead) continue;
                float dx = mate.pos.x - p.pos.x;
                float dz = mate.pos.z - p.pos.z;
                float d = Mathf.Sqrt(dx * dx + dz * dz);
                if (d < minD || d > maxD) continue;
                float forward = dx * atk;
                float open = Openness(mate);
                float score;
                if (aim.sqrMagnitude > 0f)
                {
                    float dot = (dx / d) * aim.x + (dz / d) * aim.y;
                    if (dot < (longPass ? 0.12f : 0.22f)) continue;
                    score = dot * (longPass ? 10f : 12f) + forward * (longPass ? 0.3f : 0.25f) + open * (longPass ? 0.8f : 0.9f) - d * (longPass ? 0.06f : 0.1f);
                }
                else if (longPass)
                {
                    score = forward * 0.9f + open * 1.4f - Mathf.Abs(mate.pos.z) * 0.1f;
                }
                else
                {
                    score = forward * 0.7f + open * 2.2f - d * 0.18f;
                }
                if (score > bs) { bs = score; best = mate; }
            }
            return best;
        }

        private void PassBall(ToloPlayer p, ToloControl c)
        {
            if (!BallNear(p, 1.95f) || p.stunTimer > 0f) return;
            p.charging = false;
            p.charge = 0f;
            ToloPlayer best = FindPassTarget(p, c);
            Vector2 aim = AimDir(p, c);
            Vector2 dir;
            if (best != null)
            {
                float bd = ToloMath.Dist(p.pos, best.pos);
                float lead = Mathf.Clamp(bd / 60f, 0.08f, 0.3f);
                dir = new Vector2(best.pos.x + best.vel.x * lead - p.pos.x, best.pos.z + best.vel.y * lead - p.pos.z);
            }
            else if (aim.sqrMagnitude > 0f) dir = aim * 10f;
            else dir = p.Forward;
            float l = dir.magnitude;
            if (l < 0.01f) l = 1f;
            float dist = Mathf.Min(22f, l);
            float power = Mathf.Clamp(8f + dist * 0.62f, 9f, 19f);
            KickBall(p, dir / l, power, 0.7f, 0f);
            audioMgr.Play("pass", 0.6f);
            p.kickAnim = 0.18f;
            p.passes++;
            lastPasser = p;
            lastPassTime = time;
            if (p.humanSlot >= 0) OnTutorialEvent("pass");
            if (best != null)
            {
                best.oneTwoWith = p;
                best.oneTwoTimer = 2.2f;
            }
        }

        private void LongPassBall(ToloPlayer p, ToloControl c)
        {
            if (!BallNear(p, 1.95f) || p.stunTimer > 0f) return;
            p.charging = false;
            p.charge = 0f;
            ToloPlayer best = FindPassTarget(p, c, 4f, 30f, true);
            Vector2 aim = AimDir(p, c);
            int atk = TeamAttack(p.teamId);
            Vector2 dir;
            if (best != null)
            {
                dir = new Vector2(best.pos.x + best.vel.x * 0.28f - p.pos.x + atk * 2.5f, best.pos.z + best.vel.y * 0.28f - p.pos.z);
            }
            else if (aim.sqrMagnitude > 0f) dir = aim * 10f;
            else dir = new Vector2(atk * 10f, ToloMath.Rand(-4f, 4f));
            float l = dir.magnitude;
            if (l < 0.01f) l = 1f;
            KickBall(p, dir / l, 21.5f, 3.4f, 0f);
            audioMgr.Play("pass", 0.7f);
            p.kickAnim = 0.22f;
            p.passes++;
            lastPasser = p;
            lastPassTime = time;
            if (p.humanSlot >= 0) OnTutorialEvent("pass");
        }

        private void CrossBall(ToloPlayer p, ToloControl c)
        {
            if (!BallNear(p, 1.95f) || p.stunTimer > 0f) return;
            p.charging = false;
            p.charge = 0f;
            int atk = TeamAttack(p.teamId);
            ToloPlayer mate = null;
            float bs = -999f;
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer m = players[i];
                if (m == p || m.teamId != p.teamId || m.IsGK || m.dead) continue;
                float advance = m.pos.x * atk;
                if (advance < 5f) continue;
                float score = advance * 1.2f - Mathf.Abs(m.pos.z) * 0.35f;
                if (score > bs) { bs = score; mate = m; }
            }
            float goalX = atk * ToloData.HalfL;
            float tx = mate != null ? mate.pos.x : goalX - atk * 3f;
            float tz = mate != null ? Mathf.Clamp(mate.pos.z, -3.2f, 3.2f) : ToloMath.Rand(-2.4f, 2.4f);
            Vector2 dir = ToloMath.Norm(new Vector2(tx - ball.pos.x, tz - ball.pos.z), p.Forward);
            KickBall(p, dir, 17.5f, 7.2f, 0f);
            audioMgr.Play("pass", 0.6f);
            rig.AddTrauma(0.08f);
            p.kickAnim = 0.24f;
            p.passes++;
            lastPasser = p;
            lastPassTime = time;
            if (p.humanSlot >= 0) OnTutorialEvent("pass");
            excitement = Mathf.Min(1f, excitement + 0.15f);
        }

        private void ClearBall(ToloPlayer p)
        {
            if (!BallNear(p, 2.2f) || p.stunTimer > 0f) return;
            int atk = TeamAttack(p.teamId);
            Vector2 dir = new Vector2(atk, ToloMath.Rand(-5f, 5f) / 30f);
            KickBall(p, dir, 20.5f, 5.4f, 0f);
            rig.AddTrauma(0.18f);
            p.kickAnim = 0.22f;
            excitement = Mathf.Min(1f, excitement + 0.15f);
        }

        // ------------------------------------------------------------
        //  Objetos
        // ------------------------------------------------------------
        private void UseItemAction(ToloPlayer p, float charge)
        {
            if (p.stunTimer > 0f || p.dead || string.IsNullOrEmpty(p.itemId)) return;
            if (p.itemCooldown > 0f) return;
            string type = p.itemId;
            ItemInfo def = ToloData.Item(type);
            p.charging = false;
            p.charge = 0f;
            p.cover = false;
            UseItem(p, type, charge);
            int consume = charge > 0.55f && p.itemUses >= 2 ? 2 : 1;
            p.itemCooldown = def.cooldown * (1f + charge * 0.45f);
            p.kickAnim = 0.34f;
            p.ConsumeItemUse(consume);
        }

        private List<ToloPlayer> CollectTargets(ToloPlayer p, Vector2 f, float range, float arc)
        {
            List<ToloPlayer> targets = new List<ToloPlayer>();
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer o = players[i];
                if (o == p || o.teamId == p.teamId || o.stunTimer > 0f || o.dead) continue;
                float dx = o.pos.x - p.pos.x;
                float dz = o.pos.z - p.pos.z;
                float d = Mathf.Sqrt(dx * dx + dz * dz);
                if (d > range + 0.3f) continue;
                if (d < 0.9f) { targets.Add(o); continue; }
                float dot = (dx * f.x + dz * f.y) / (d > 0.001f ? d : 1f);
                if (dot > Mathf.Cos(arc * 0.55f)) targets.Add(o);
            }
            return targets;
        }

        private void UseItem(ToloPlayer p, string type, float charge)
        {
            ItemInfo def = ToloData.Item(type);
            Vector2 f = p.Forward;
            if (p.humanSlot >= 0)
            {
                float al = Mathf.Sqrt(p.ctrl.mx * p.ctrl.mx + p.ctrl.mz * p.ctrl.mz);
                if (al > 0.25f) f = new Vector2(p.ctrl.mx / al, p.ctrl.mz / al);
            }
            float mult = 1f + Mathf.Max(0f, charge - 0.35f) * 0.95f;
            float range = def.range * (1f + Mathf.Max(0f, charge - 0.4f) * 0.22f);
            List<ToloPlayer> targets = CollectTargets(p, f, range, def.arc);

            // perro y enfermera tambien reaccionan a los objetos
            if (dog != null && dog.active && !dog.dead)
            {
                float dx = dog.x - p.pos.x, dz = dog.z - p.pos.z;
                float d = Mathf.Sqrt(dx * dx + dz * dz);
                if (d < range + 0.3f && (d < 0.9f || (dx * f.x + dz * f.y) / (d > 0.001f ? d : 1f) > Mathf.Cos(def.arc * 0.55f)))
                {
                    HitDog(dog, p, type, f.x, f.y, mult);
                }
            }
            for (int i = 0; i < nurses.Count; i++)
            {
                ToloNurse n = nurses[i];
                if (n == null || n.removed || n.scared || n.phase == "leave") continue;
                float dx = n.x - p.pos.x, dz = n.z - p.pos.z;
                float d = Mathf.Sqrt(dx * dx + dz * dz);
                if (d < range + 0.3f) HitNurse(n, p, type);
            }

            switch (type)
            {
                case "mortadela":
                {
                    ToloPlayer target = null;
                    float bd = 9999f;
                    for (int i = 0; i < targets.Count; i++)
                    {
                        float d = ToloMath.Dist(targets[i].pos, p.pos);
                        if (d < bd) { bd = d; target = targets[i]; }
                    }
                    ThrowProjectile(p, type, target, mult, f);
                    Say("¡MORTADELA VOLADORA!", p.name + " la manda a volar", "hit");
                    return;
                }
                case "casco":
                {
                    p.helmetTimer = 7f;
                    audioMgr.Play("pickup", 0.8f);
                    Say("¡CASCO PUESTO!", p.name + " aguanta un golpe con el casco", "hit");
                    return;
                }
                case "banana":
                {
                    float tx = Mathf.Clamp(p.pos.x + f.x * 3.8f, -ToloData.HalfL + 1f, ToloData.HalfL - 1f);
                    float tz = Mathf.Clamp(p.pos.z + f.y * 3.8f, -ToloData.HalfW + 1f, ToloData.HalfW - 1f);
                    ToloTripZone zone = new ToloTripZone(tx, tz, 9f, p, actorsRoot, 0.55f);
                    tripZones.Add(zone);
                    audioMgr.Play("whoosh", 0.3f);
                    Say("¡CÁSCARA DE PLÁTANO!", p.name + " la tiró al piso", "hit");
                    return;
                }
                case "bomba":
                {
                    for (int i = 0; i < targets.Count; i++) HitPlayer(targets[i], p, "bomba", f.x, f.y, mult);
                    rig.AddTrauma(0.28f);
                    audioMgr.Play("crash", 0.4f);
                    Say("¡BOMBA DE HUMO!", p.name + " armó la tremenda humareda", "hit");
                    return;
                }
                case "globo":
                {
                    for (int i = 0; i < targets.Count; i++) HitPlayer(targets[i], p, "globo", f.x, f.y, mult);
                    if (ToloMath.Dist(p.pos, ball.pos) < range + 0.8f)
                    {
                        ball.vel += new Vector3(f.x * 8f * mult + ToloMath.Rand(-2f, 2f), 0f, f.y * 8f * mult + ToloMath.Rand(-2f, 2f));
                        ball.vel = new Vector3(ball.vel.x, Mathf.Max(ball.vel.y, 3.4f), ball.vel.z);
                        ball.lastTouch = p;
                    }
                    audioMgr.Play("bounce", 0.8f);
                    rig.AddTrauma(0.2f);
                    Say("¡GLOBAZO DE " + p.name + "!", "Agua por todos lados", "hit");
                    return;
                }
                case "bocina":
                {
                    for (int i = 0; i < targets.Count; i++) HitPlayer(targets[i], p, "bocina", f.x, f.y, mult);
                    if (ToloMath.Dist(p.pos, ball.pos) < range + 0.8f)
                    {
                        Vector2 away = ToloMath.Norm(new Vector2(ball.pos.x - p.pos.x, ball.pos.z - p.pos.z), f);
                        float bp = (def.ballPower > 0f ? def.ballPower : 16f) * mult * p.damage;
                        ball.vel += new Vector3(away.x * bp, 0f, away.y * bp);
                        ball.vel = new Vector3(ball.vel.x, Mathf.Max(ball.vel.y, 4.2f), ball.vel.z);
                        ball.lastTouch = p;
                    }
                    audioMgr.Play("horn", 0.8f);
                    rig.AddTrauma(0.32f);
                    audioMgr.Play("crowd", 0.25f);
                    Say("¡BOCINAZO DE BARRIO!", p.name + " despertó a todo el mundo", "hit");
                    return;
                }
                case "extintor":
                {
                    for (int i = 0; i < targets.Count; i++) HitPlayer(targets[i], p, "extintor", f.x, f.y, mult);
                    if (ToloMath.Dist(p.pos, ball.pos) < range + 0.8f)
                    {
                        ball.vel += new Vector3(f.x * 9f * mult + ToloMath.Rand(-2f, 2f), 0f, f.y * 9f * mult + ToloMath.Rand(-2f, 2f));
                        ball.vel = new Vector3(ball.vel.x, Mathf.Max(ball.vel.y, 3.2f), ball.vel.z);
                        ball.lastTouch = p;
                    }
                    audioMgr.Play("whoosh", 0.6f);
                    rig.AddTrauma(0.25f);
                    Say("¡EXTINTOR!", p.name + " tiró polvo a la cara", "hit");
                    return;
                }
                case "taser":
                {
                    int zapped = 0;
                    for (int i = 0; i < targets.Count && zapped < 2; i++)
                    {
                        ToloPlayer t = targets[i];
                        zapped++;
                        bool hadHelmet = t.helmetTimer > 0f;
                        t.Stun(def.stun * (1f + charge * 0.3f), 0f, 0f, 1f, this);
                        DropBallFrom(t, f.x, f.y);
                        if (!hadHelmet)
                        {
                            DropItemFrom(t);
                            p.hits++;
                            float zapDmg = def.damage * mult * p.damage;
                            bool killed = t.TakeDamage(zapDmg, p, this);
                            if (killed) OnKill(t, p);
                            else if (!t.dead) Say(ToloData.Pick(HitBanners), "", "hit");
                        }
                        else t.hitFlash = 0.3f;
                    }
                    if (zapped == 0) audioMgr.Play("zap", 0.5f);
                    rig.AddTrauma(0.45f);
                    hitStop = 0.07f;
                    Say("¡TASER!", p.name + " electrocutó al rival", "hit");
                    return;
                }
            }

            // objetos de cuerpo a cuerpo
            bool melee = type == "martillo" || type == "silla" || type == "palo" || type == "pavo" ||
                         type == "cadena" || type == "chancla" || type == "ladrillo" || type == "pescado" ||
                         type == "sarten" || type == "manguera" || type == "rastrillo" || type == "bolillo" ||
                         type == "pepino" || type == "cruceta";
            if (melee)
            {
                for (int i = 0; i < targets.Count; i++) HitPlayer(targets[i], p, type, f.x, f.y, mult);
                if (ToloMath.Dist(p.pos, ball.pos) < range + 0.5f)
                {
                    Vector2 bdir = ToloMath.Norm(new Vector2(ball.pos.x - p.pos.x, ball.pos.z - p.pos.z), f);
                    float basePower = def.ballPower > 0f ? def.ballPower : (type == "silla" ? 24f : (type == "martillo" ? 21f : 16f));
                    float bp = basePower * mult * p.damage;
                    float vy = (type == "martillo" || type == "ladrillo") ? 6f : 3.5f;
                    ball.vel = new Vector3(bdir.x * bp, vy, bdir.y * bp);
                    ball.lastTouch = p;
                    ball.lastKicker = p;
                    ball.lastKickTime = time;
                    audioMgr.Play("kick", 1.1f);
                }
                if (type == "cadena" && ToloMath.Dist(p.pos, ball.pos) < 4.2f)
                {
                    float dx = p.pos.x - ball.pos.x;
                    float dz = p.pos.z - ball.pos.z;
                    float n = Mathf.Sqrt(dx * dx + dz * dz);
                    if (n > 0.01f)
                    {
                        ball.vel = new Vector3(dx / n * 7.5f * p.damage, ball.vel.y, dz / n * 7.5f * p.damage);
                        ball.lastTouch = p;
                    }
                }
                bool heavy = type == "silla" || type == "ladrillo";
                bool mid = type == "martillo" || type == "sarten" || type == "cruceta";
                rig.AddTrauma((heavy ? 0.7f : (mid ? 0.5f : 0.3f)) * Mathf.Min(1.5f, mult));
                rig.PunchFov(heavy ? 4f : (mid ? 2f : 1f));
                if (targets.Count == 0) audioMgr.Play("whoosh", 0.45f);
                if (targets.Count == 0 && ToloMath.Dist(p.pos, ball.pos) >= range + 0.5f)
                    Say(def.upperName + " AL AIRE", p.name + " se quedó con las ganas", "hit");
                else if (targets.Count > 0)
                    Say(def.upperName + "!", ToloData.Pick(HitBanners), "hit");
                return;
            }
            audioMgr.Play("whoosh", 0.4f);
        }

        private void ThrowProjectile(ToloPlayer p, string type, ToloPlayer target, float mult, Vector2 f)
        {
            ItemInfo def = ToloData.Item(type);
            ToloProjectile pr = new ToloProjectile();
            pr.type = type;
            pr.owner = p;
            pr.from = new Vector3(p.pos.x, 1.15f, p.pos.z);
            if (target != null)
            {
                pr.to = new Vector3(target.pos.x, 1.0f, target.pos.z);
            }
            else
            {
                pr.to = new Vector3(Mathf.Clamp(p.pos.x + f.x * 7f, -ToloData.HalfL + 0.5f, ToloData.HalfL - 0.5f), 0.8f,
                    Mathf.Clamp(p.pos.z + f.y * 7f, -ToloData.HalfW + 0.5f, ToloData.HalfW - 0.5f));
            }
            pr.t = 0f;
            pr.dur = 0.28f;
            pr.mult = mult;
            pr.spin = ToloMath.Rand(-10f, 10f);
            // objetivo: jugador o perro si esta cerca del punto de impacto
            if (target == null && dog != null && dog.active && !dog.dead)
            {
                float dd = ToloMath.Dist(dog.pos, pr.to);
                if (dd < 2.2f) pr.dogTarget = dog;
            }
            GameObject go = ToloVisuals.BuildPickupVisual(actorsRoot, def);
            go.name = "Proyectil_" + type;
            go.transform.position = pr.from;
            pr.go = go;
            projectiles.Add(pr);
            audioMgr.Play("whoosh", 0.5f);
            rig.AddTrauma(0.12f);
        }

        private void UpdateProjectiles(float dt)
        {
            for (int i = projectiles.Count - 1; i >= 0; i--)
            {
                ToloProjectile pr = projectiles[i];
                pr.t += dt / pr.dur;
                float t = Mathf.Min(1f, pr.t);
                float x = pr.from.x + (pr.to.x - pr.from.x) * t;
                float z = pr.from.z + (pr.to.z - pr.from.z) * t;
                float y = pr.from.y + (pr.to.y - pr.from.y) * t + Mathf.Sin(Mathf.PI * t) * 0.7f;
                if (pr.go != null)
                {
                    pr.go.transform.position = new Vector3(x, y - 0.55f, z);
                    pr.go.transform.Rotate(dt * pr.spin * 20f, dt * pr.spin * 14f, 0f);
                }
                if (t < 1f) continue;
                float dx = pr.to.x - pr.from.x;
                float dz = pr.to.z - pr.from.z;
                float n = Mathf.Sqrt(dx * dx + dz * dz);
                if (n < 0.01f) n = 1f;
                bool hit = false;
                if (pr.owner != null)
                {
                    for (int k = 0; k < players.Count; k++)
                    {
                        ToloPlayer o = players[k];
                        if (o == pr.owner || o.teamId == pr.owner.teamId || o.dead) continue;
                        if (ToloMath.Dist(o.pos, pr.to) < 2.5f)
                        {
                            HitPlayer(o, pr.owner, pr.type, dx / n, dz / n, pr.mult);
                            hit = true;
                            break;
                        }
                    }
                    if (!hit && pr.dogTarget != null && pr.dogTarget.active && !pr.dogTarget.dead &&
                        ToloMath.Dist(pr.dogTarget.pos, pr.to) < 2.5f)
                    {
                        HitDog(pr.dogTarget, pr.owner, pr.type, dx / n, dz / n, pr.mult);
                        hit = true;
                    }
                    if (!hit) audioMgr.Play("bounce", 0.35f);
                }
                if (pr.go != null) Object.Destroy(pr.go);
                projectiles.RemoveAt(i);
            }
        }

        private void ClearProjectiles()
        {
            for (int i = 0; i < projectiles.Count; i++)
                if (projectiles[i].go != null) Object.Destroy(projectiles[i].go);
            projectiles.Clear();
        }

        // ------------------------------------------------------------
        //  Golpes, aturdimiento, bajas
        // ------------------------------------------------------------
        private void ResolvePlayerCollisions(float dt)
        {
            float radius = 0.48f;
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer a = players[i];
                if (a.dead) continue;
                for (int j = i + 1; j < players.Count; j++)
                {
                    ToloPlayer b = players[j];
                    if (b.dead) continue;
                    float dx = b.pos.x - a.pos.x;
                    float dz = b.pos.z - a.pos.z;
                    float d = Mathf.Sqrt(dx * dx + dz * dz);
                    float minD = radius * 2f;
                    if (d < minD)
                    {
                        float nx = d > 0.001f ? dx / d : 1f;
                        float nz = d > 0.001f ? dz / d : 0f;
                        // el peso corporal manda: el grandote corre al chiquito
                        float bodyA = a.info != null && a.info.bodyType == "fat" ? 1.18f : (a.info != null && a.info.bodyType == "thin" ? 0.9f : 1f);
                        float bodyB = b.info != null && b.info.bodyType == "fat" ? 1.18f : (b.info != null && b.info.bodyType == "thin" ? 0.9f : 1f);
                        float ma = Mathf.Max(0.35f, a.size.scale * a.size.scale * bodyA);
                        float mb = Mathf.Max(0.35f, b.size.scale * b.size.scale * bodyB);
                        float shareA = mb / (ma + mb);
                        float shareB = ma / (ma + mb);
                        float overlap = minD - d;
                        a.pos.x -= nx * overlap * shareA; a.pos.z -= nz * overlap * shareA;
                        b.pos.x += nx * overlap * shareB; b.pos.z += nz * overlap * shareB;
                        ClampPlayer(a);
                        ClampPlayer(b);
                        if (a.stunTimer <= 0f && b.stunTimer <= 0f)
                        {
                            float relN = (a.vel.x - b.vel.x) * nx + (a.vel.y - b.vel.y) * nz;
                            if (relN > 0.6f)
                            {
                                float imp = Mathf.Min(3.1f, relN * 0.36f);
                                a.vel.x -= nx * imp * shareA; a.vel.y -= nz * imp * shareA;
                                b.vel.x += nx * imp * shareB; b.vel.y += nz * imp * shareB;
                                float strength = Mathf.Min(1.2f, relN / 6f);
                                a.jostleTimer = Mathf.Max(a.jostleTimer, 0.22f);
                                a.jostleX = -nx * strength; a.jostleZ = -nz * strength;
                                b.jostleTimer = Mathf.Max(b.jostleTimer, 0.22f);
                                b.jostleX = nx * strength; b.jostleZ = nz * strength;
                            }
                        }
                        if (a.teamId != b.teamId)
                        {
                            if (a.tackleTimer > 0f && a.tackleHit.Count < 8)
                            {
                                bool already = false;
                                for (int k = 0; k < a.tackleHit.Count; k++) if (object.ReferenceEquals(a.tackleHit[k], b)) { already = true; break; }
                                if (!already && d < 1.15f)
                                {
                                    a.tackleHit.Add(b);
                                    a.tackleHits++;
                                    if (a.humanSlot >= 0 && a.tackleHits >= 3) UnlockAchievement(9);
                                    HitPlayer(b, a, "tackle", a.tackleDir.x, a.tackleDir.y, a.tacklePower);
                                }
                            }
                            if (b.tackleTimer > 0f && b.tackleHit.Count < 8)
                            {
                                bool already = false;
                                for (int k = 0; k < b.tackleHit.Count; k++) if (object.ReferenceEquals(b.tackleHit[k], a)) { already = true; break; }
                                if (!already && d < 1.15f)
                                {
                                    b.tackleHit.Add(a);
                                    b.tackleHits++;
                                    if (b.humanSlot >= 0 && b.tackleHits >= 3) UnlockAchievement(9);
                                    HitPlayer(a, b, "tackle", b.tackleDir.x, b.tackleDir.y, b.tacklePower);
                                }
                            }
                        }
                    }
                }
            }
        }

        public void CheckLowHealth(ToloPlayer p)
        {
            if (p == null || p.dead) return;
            if (p.hp / p.maxHp > 0.3f) return;
            if (p.lowHealthSaid) return;
            p.lowHealthSaid = true;
            Say("¡CUIDADO!", p.name + " está a punto de caer", "info");
        }

        public void HitPlayer(ToloPlayer target, ToloPlayer source, string itemType, float nx, float nz, float charge = 1f)
        {
            if (target == null || target.dead || target.stunTimer > 0f) return;
            float defStun, defKnock, defDamage, defSlow;
            string defSound;
            if (itemType == "tackle")
            {
                defStun = 1.15f; defKnock = 7.5f; defDamage = 16f; defSlow = 0f; defSound = "hit";
            }
            else
            {
                ItemInfo def = ToloData.Item(itemType);
                defStun = def.stun; defKnock = def.knock; defDamage = def.damage; defSlow = def.slow;
                defSound = ToloData.ItemSound(def.id);
            }
            float powerMult = itemType == "tackle" ? Mathf.Min(1.7f, charge) : 1f;
            float attackerPower = source != null ? source.damage : 1f;

            if (target.helmetTimer > 0f)
            {
                target.helmetTimer = 0f;
                target.hitFlash = 0.3f;
                audioMgr.Play("post", 0.5f);
                rig.AddTrauma(0.3f);
                hitStop = 0.045f;
                DropBallFrom(target, nx, nz);
                if (ToloMath.Chance(0.4f)) DropItemFrom(target);
                if (source != null)
                {
                    source.hits++;
                    Say("¡EL CASCO AGUANTÓ!", source.name + " se quedó con las ganas", "info");
                }
                return;
            }

            target.Stun(defStun * (0.8f + powerMult * 0.35f), nx, nz, defKnock * powerMult * attackerPower, this);
            DropBallFrom(target, nx, nz);
            if (defSlow > 0f) target.slowTimer = Mathf.Max(target.slowTimer, defSlow * (0.8f + powerMult * 0.4f));
            if (ToloMath.Chance(itemType == "silla" ? 0.9f : 0.45f)) DropItemFrom(target);
            if (source != null) source.hits++;
            if (source != null && source.humanSlot >= 0)
            {
                if (itemType == "tackle") AdvancePractice("planchas");
                else AdvancePractice("objetos");
            }

            audioMgr.Play(defSound, Mathf.Clamp(0.6f + charge * 0.2f, 0.5f, 1f));
            rig.AddTrauma(itemType == "tackle" ? 0.32f : 0.5f);
            if (fx != null)
            {
                bool heavy = itemType == "silla" || itemType == "ladrillo" || itemType == "martillo" || charge > 1.25f;
                fx.Hit(new Vector3(target.pos.x, 1.15f, target.pos.z), heavy ? 0xff5b42 : 0xffe08a, heavy);
            }
            hitStop = Mathf.Max(hitStop, itemType == "silla" ? 0.1f : 0.055f);

            float dmg = Mathf.Max(1f, defDamage) * charge * attackerPower;
            bool killed = target.TakeDamage(dmg, source, this);
            if (killed)
            {
                OnKill(target, source);
            }
            else if (source != null)
            {
                string banner = itemType == "tackle" ? (ToloMath.Chance(0.5f) ? "¡PLANCHA CALLEJERA!" : ToloData.Pick(HitBanners)) : ToloData.Pick(HitBanners);
                string hitLine = ToloData.Fmt(ToloData.Pick(ToloData.HitPhrases), target.name, source.name);
                Say(banner, hitLine, "hit");
            }
            if (target != null && target.IsGK && !killed && itemType == "tackle" && charge > 1.2f)
            {
                // nada extra; el arquero aguanta como los grandes
            }
        }

        public void OnKill(ToloPlayer victim, ToloPlayer killer)
        {
            if (killer != null)
            {
                killer.kills++;
                if (killer.humanSlot >= 0)
                {
                    AdvancePractice("bajas");
                    if (killer.kills >= 3) UnlockAchievement(2);
                }
            }
            string kName = killer != null ? killer.name : "LA CALLE";
            string line = ToloData.Fmt(ToloData.Pick(ToloData.KillPhrases), victim.name, kName);
            Say(line, "quedó chumado en la cancha", "death");
            audioMgr.Play("crash", 0.8f);
            audioMgr.Play("crowd", 0.55f);
            for (int s = 0; s < ToloData.MaxHumans; s++)
            {
                if (input.joined[s]) rig.AddTrauma(0.2f);
            }
            rig.AddTrauma(0.7f);
            rig.PunchFov(5f);
            if (fx != null)
            {
                Vector3 vp = new Vector3(victim.pos.x, 1f, victim.pos.z);
                fx.Sparks(vp, 0xff4b42, 16, 7f);
                fx.SmokePuff(vp, 0xcfd9e2, 4);
            }
            hitStop = Mathf.Max(hitStop, 0.14f);
            excitement = 1f;
        }

        public void DropBallFrom(ToloPlayer target, float nx, float nz)
        {
            if (ball == null) return;
            float d = ToloMath.Dist(target.pos, ball.pos);
            if (d < 1.9f)
            {
                float power = 11.5f + Mathf.Min(4f, d);
                ball.vel = new Vector3(nx * power + ToloMath.Rand(-2.2f, 2.2f), Mathf.Max(ball.vel.y, 2.8f), nz * power + ToloMath.Rand(-2.2f, 2.2f));
                ball.lastTouch = target;
                ball.looseTimer = Mathf.Max(ball.looseTimer, 0.55f);
                if (possessionOwner == target) ClearPossession();
                audioMgr.Play("bounce", 0.45f);
            }
        }

        private void DropItemFrom(ToloPlayer target)
        {
            if (string.IsNullOrEmpty(target.itemId)) return;
            string type = target.itemId;
            Vector3 pkPos = new Vector3(
                Mathf.Clamp(target.pos.x + ToloMath.Rand(-0.8f, 0.8f), -ToloData.HalfL + 1f, ToloData.HalfL - 1f), 0f,
                Mathf.Clamp(target.pos.z + ToloMath.Rand(-0.8f, 0.8f), -ToloData.HalfW + 1f, ToloData.HalfW - 1f));
            target.ClearItem();
            SpawnPickup(type, pkPos);
        }

        private void Fart(ToloPlayer p)
        {
            if (state != StatePlay || p.dead) return;
            audioMgr.Play("fart", 0.9f);
            rig.AddTrauma(0.24f);
            string line = ToloData.Pick(ToloData.FartPhrases);
            Say("¡PEDO!", line, "info");
            if (fartZones.Count > 4)
            {
                ToloFartZone old = fartZones[0];
                if (old != null) old.Dispose();
                fartZones.RemoveAt(0);
            }
            if (fx != null) fx.SmokePuff(new Vector3(p.pos.x, 0.4f, p.pos.z), 0x9bff5a, 5);
            ToloFartZone z = new ToloFartZone(p.pos.x, p.pos.z, p.teamId, actorsRoot);
            fartZones.Add(z);
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer o = players[i];
                if (o == p || o.teamId == p.teamId || o.dead) continue;
                float dx = o.pos.x - p.pos.x;
                float dz = o.pos.z - p.pos.z;
                float d = Mathf.Sqrt(dx * dx + dz * dz);
                if (d > 4.4f || d < 0.0001f) continue;
                float nx = dx / d, nz = dz / d;
                o.Stun(0.35f, nx, nz, 6.2f, this);
                o.slowTimer = Mathf.Max(o.slowTimer, 1.4f);
                DropBallFrom(o, nx, nz);
            }
        }

        // ------------------------------------------------------------
        //  Zonas (pedo / cascara)
        // ------------------------------------------------------------
        private void UpdateFartZones(float dt)
        {
            for (int i = fartZones.Count - 1; i >= 0; i--)
            {
                ToloFartZone z = fartZones[i];
                z.time -= dt;
                if (z.time <= 0f)
                {
                    z.Dispose();
                    fartZones.RemoveAt(i);
                    continue;
                }
                float pulse = 1f + Mathf.Sin(time * 6f) * 0.025f;
                if (z.go != null)
                {
                    z.go.transform.localScale = new Vector3(pulse, 1f, pulse);
                }
                for (int k = 0; k < players.Count; k++)
                {
                    ToloPlayer o = players[k];
                    if (o.dead || o.teamId == z.teamId || o.stunTimer > 0f) continue;
                    float dx = o.pos.x - z.x;
                    float dz = o.pos.z - z.z;
                    float d = Mathf.Sqrt(dx * dx + dz * dz);
                    if (d > 2.8f) continue;
                    o.slowTimer = Mathf.Max(o.slowTimer, 0.3f);
                    if (d > 0.01f)
                    {
                        o.vel += new Vector2(dx / d, dz / d) * (5.5f * dt);
                    }
                }
            }
        }

        private void UpdateTripZones(float dt)
        {
            for (int i = tripZones.Count - 1; i >= 0; i--)
            {
                ToloTripZone z = tripZones[i];
                z.time -= dt;
                z.arm = Mathf.Max(0f, z.arm - dt);
                z.pulse += dt;
                if (z.go != null)
                {
                    Vector3 p = z.go.transform.position;
                    p.y = 0.04f + Mathf.Sin(z.pulse * 4f) * 0.012f;
                    z.go.transform.position = p;
                    z.go.transform.rotation = Quaternion.Euler(0f, 0f, Mathf.Sin(z.pulse * 2.3f) * 0.08f);
                }
                if (z.time <= 0f)
                {
                    z.Dispose();
                    tripZones.RemoveAt(i);
                    continue;
                }
                bool tripped = false;
                for (int k = 0; k < players.Count; k++)
                {
                    ToloPlayer p = players[k];
                    if (p.dead || p.stunTimer > 0f) continue;
                    if (p == z.owner && z.arm > 0f) continue;
                    float dx = p.pos.x - z.x;
                    float dz = p.pos.z - z.z;
                    if (dx * dx + dz * dz > 0.62f * 0.62f) continue;
                    p.Stun(1.2f, 0f, 0f, 0f, this);
                    p.charging = false;
                    p.charge = 0f;
                    p.tackleTimer = 0f;
                    p.vel *= 0.25f;
                    audioMgr.Play("bounce", 0.5f);
                    if (fx != null) fx.Sparks(new Vector3(p.pos.x, 0.5f, p.pos.z), 0xffe14a, 8, 5f);
                    if (z.owner != null && z.owner.humanSlot >= 0 && p.teamId != z.owner.teamId) UnlockAchievement(8);
                    Say("¡RESBALÓN!", p.name + " pisó la cáscara de plátano", "hit");
                    z.Dispose();
                    tripZones.RemoveAt(i);
                    tripped = true;
                    break;
                }
                if (tripped) continue;
            }
        }

        private void ClearZones()
        {
            for (int i = 0; i < tripZones.Count; i++) if (tripZones[i] != null) tripZones[i].Dispose();
            tripZones.Clear();
            for (int i = 0; i < fartZones.Count; i++) if (fartZones[i] != null) fartZones[i].Dispose();
            fartZones.Clear();
        }

        // ------------------------------------------------------------
        //  Recogibles
        // ------------------------------------------------------------
        private void SpawnPickup(string type, Vector3 pos)
        {
            ToloPickup pk = new ToloPickup(type, pos, pickupsRoot);
            pickups.Add(pk);
        }

        private int PickFreeSpawnIndex()
        {
            freeSpawns.Clear();
            for (int s = 0; s < SpawnPoints.Length; s++)
            {
                bool occupied = false;
                for (int k = 0; k < pickups.Count; k++)
                {
                    ToloPickup pk = pickups[k];
                    if (pk == null || !pk.active) continue;
                    if ((pk.pos.x - SpawnPoints[s].x) * (pk.pos.x - SpawnPoints[s].x) +
                        (pk.pos.z - SpawnPoints[s].z) * (pk.pos.z - SpawnPoints[s].z) < 2.2f * 2.2f)
                    {
                        occupied = true;
                        break;
                    }
                }
                if (!occupied) freeSpawns.Add(s);
            }
            if (freeSpawns.Count == 0) return -1;
            return freeSpawns[ToloMath.RandInt(0, freeSpawns.Count)];
        }

        private void SpawnInitialItems()
        {
            if (pickupsRoot == null) return;
            for (int i = 0; i < 3; i++)
            {
                if (pickups.Count >= 5) break;
                int idx = PickFreeSpawnIndex();
                if (idx < 0) break;
                string type = ToloData.Pick(ToloData.ItemPool);
                SpawnPickup(type, SpawnPoints[idx]);
            }
        }

        private void ClearPickups()
        {
            for (int i = 0; i < pickups.Count; i++) if (pickups[i] != null) pickups[i].Dispose();
            pickups.Clear();
        }

        private void UpdatePickupsSim(float dt)
        {
            itemTimer -= dt;
            if (itemTimer <= 0f)
            {
                itemTimer = ToloMath.Rand(3.4f, 5.4f);
                if (pickups.Count < 5)
                {
                    int idx = PickFreeSpawnIndex();
                    if (idx >= 0)
                    {
                        string type = ToloData.Pick(ToloData.ItemPool);
                        SpawnPickup(type, SpawnPoints[idx]);
                    }
                }
            }
            crowdGiftTimer -= dt;
            if (crowdGiftTimer <= 0f)
            {
                crowdGiftTimer = ToloMath.Rand(18f, 30f);
                if (pickups.Count < 5)
                {
                    int idx = PickFreeSpawnIndex();
                    if (idx >= 0)
                    {
                        string type = ToloData.Pick(ToloData.ItemPool);
                        SpawnPickup(type, SpawnPoints[idx]);
                        Say("¡LA TRIBUNA TIRÓ " + ToloData.Item(type).upperName + "!", "", "info");
                    }
                }
            }
            ResolvePickups();
        }

        private void ResolvePickups()
        {
            for (int i = pickups.Count - 1; i >= 0; i--)
            {
                ToloPickup pk = pickups[i];
                if (pk == null || !pk.active)
                {
                    pickups.RemoveAt(i);
                    continue;
                }
                for (int k = 0; k < players.Count; k++)
                {
                    ToloPlayer p = players[k];
                    if (!string.IsNullOrEmpty(p.itemId) || p.stunTimer > 0f || p.dead) continue;
                    if (ToloMath.Dist(p.pos, pk.pos) > 1.0f) continue;
                    if (p.AddItem(pk.type))
                    {
                        p.itemCooldown = 0.1f;
                        audioMgr.Play("pickup", 0.7f);
                        if (p.humanSlot >= 0) OnTutorialEvent("item");
                        if (pk.type == "cruceta")
                            Say(ToloData.Fmt(ToloData.Pick(ToloData.CrucetaPickupLines), p.name), "", "info");
                        else
                            Say(p.name + " AGARRÓ " + pk.def.upperName, "", "info");
                        pk.Dispose();
                        pickups.RemoveAt(i);
                    }
                    break;
                }
            }
        }

        // ------------------------------------------------------------
        //  Perro, enfermera, pelota y posesion
        // ------------------------------------------------------------
        public void HitDog(ToloDog d, ToloPlayer source, string itemType, float nx, float nz, float charge)
        {
            if (d == null || d.dead || !d.active) return;
            float baseDmg = 10f, baseStun = 0.3f;
            if (itemType == "tackle") { baseDmg = 16f; baseStun = 0.45f; }
            else
            {
                ItemInfo def = ToloData.Item(itemType);
                baseDmg = Mathf.Max(4f, def.damage);
                baseStun = 0.35f;
            }
            float dmg = baseDmg * charge * (source != null ? source.damage : 1f);
            d.hp = Mathf.Max(0f, d.hp - dmg);
            d.stunTimer = Mathf.Max(d.stunTimer, baseStun);
            if (d.carrying) d.DropBall(this, nx, nz);
            audioMgr.Play("bark", 0.6f);
            if (source != null) source.hits++;
            if (source != null && source.humanSlot >= 0) AdvancePractice("perro");
            if (d.lineCd <= 0f)
            {
                Say(ToloData.Pick(DogHit), "TROSKY", "info");
                d.lineCd = 1.8f;
            }
            if (d.hp <= 0f) KillDog(d, source);
        }

        private void KillDog(ToloDog d, ToloPlayer source)
        {
            if (d.dead) return;
            d.dead = true;
            d.deadTimer = 7f;
            if (d.carrying) d.DropBall(this, 0f, 0f, true);
            d.carrying = false;
            if (d.tRoot != null) d.tRoot.rotation = Quaternion.Euler(0f, 0f, 90f);
            Say(ToloData.Pick(DogKill), "TROSKY", "death");
            audioMgr.Play("bark", 0.5f);
            audioMgr.Play("bounce", 0.4f);
            rig.AddTrauma(0.22f);
            if (source != null) source.hits++;
        }

        public bool HitNurse(ToloNurse n, ToloPlayer source, string itemType)
        {
            if (n == null || n.scared || n.phase == "leave" || n.removed) return false;
            n.scared = true;
            n.phase = "leave";
            n.timer = 4f;
            n.exitX = n.x;
            n.exitZ = n.side * (ToloData.WallZ + 3.2f);
            audioMgr.Play("post", 0.5f);
            rig.AddTrauma(0.25f);
            if (source != null) source.hits++;
            string tName = n.target != null ? n.target.name : "nadie";
            Say("¡ENFERMERA ASUSTADA!", "Salió corriendo sin curar a " + tName, "save");
            audioMgr.Play("crowd", 0.25f);
            excitement = Mathf.Min(1f, excitement + 0.3f);
            return true;
        }

        private void ClearNurses()
        {
            for (int i = 0; i < nurses.Count; i++) if (nurses[i] != null) nurses[i].Dispose();
            nurses.Clear();
        }

        private void UpdateNursesSim(float dt)
        {
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer p = players[i];
                if (p.reviveIn > 0f) p.reviveIn = Mathf.Max(0f, p.reviveIn - dt);
                if (!p.dead) continue;
                if (p.deadTime < 10f || p.reviveIn > 0f) continue;
                bool hasNurse = false;
                for (int k = 0; k < nurses.Count; k++)
                    if (!nurses[k].removed && nurses[k].target == p) { hasNurse = true; break; }
                if (hasNurse || nurses.Count >= 2) continue;
                float side = p.pos.z >= 0f ? 1f : -1f;
                float startX = Mathf.Clamp(p.pos.x, -12f, 12f);
                float startZ = side * (ToloData.WallZ + 2.4f);
                ToloNurse n = new ToloNurse();
                n.Build(actorsRoot, startX, startZ, p);
                nurses.Add(n);
                p.reviveIn = 8f;
                Say("¡ENFERMERA AL RESCATE!", p.name + " tiene visita con jeringa y botiquín", "info");
            }
            for (int i = nurses.Count - 1; i >= 0; i--)
            {
                ToloNurse n = nurses[i];
                n.Update(dt, this);
                if (n.removed)
                {
                    n.Dispose();
                    nurses.RemoveAt(i);
                }
            }
        }

        public void ClearPossession()
        {
            possessionTeam = -1;
            possessionOwner = null;
            possessionHold = 0f;
        }

        private void UpdatePossession(float dt)
        {
            if (ball == null) return;
            ToloPlayer best = null;
            float bd = 1.4f;
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer p = players[i];
                if (p.dead || p.stunTimer > 0f) continue;
                float d = ToloMath.Dist(p.pos, ball.pos);
                if (d < bd) { bd = d; best = p; }
            }
            if (best != null && ball.pos.y < 1.6f && ball.looseTimer <= 0f)
            {
                if (possessionOwner != best)
                {
                    possessionOwner = best;
                    possessionHold = 0f;
                }
                possessionHold += dt;
                if (possessionHold >= 0.08f) possessionTeam = best.teamId;
                if (possessionTeam >= 0 && gameMode != "practica" && state == StatePlay && possessionTeam < 2)
                    possessionSeconds[possessionTeam] += dt;
            }
            else if (ball.pos.y >= 1.6f || best == null)
            {
                if (possessionOwner != null && !possessionOwner.dead && ball.pos.y < 2.2f && ToloMath.Dist(possessionOwner.pos, ball.pos) < 2.4f)
                {
                    // sigue siendo del mismo equipo mientras la pelota no se aleje demasiado
                }
                else
                {
                    ClearPossession();
                }
            }
        }

        public void BallDust(Vector3 at, int hex)
        {
            // Efecto liviano: sin sistemas de particulas para mantener el build pequeno.
        }

        public void goalCooldownFx()
        {
        }

        private void ResolveBallInteractions(float dt)
        {
            if (ball == null) return;
            if (dog != null && dog.carrying) return;
            if (ball.pos.y > 1.5f) return;
            for (int i = 0; i < players.Count; i++)
            {
                ToloPlayer p = players[i];
                float dx = ball.pos.x - p.pos.x;
                float dz = ball.pos.z - p.pos.z;
                float d = Mathf.Sqrt(dx * dx + dz * dz);
                if (p.dead)
                {
                    if (d < 0.7f && d > 0.0001f)
                    {
                        float nx = dx / d, nz = dz / d;
                        ball.pos += new Vector3(nx * (0.7f - d), 0f, nz * (0.7f - d));
                        float vn = ball.vel.x * nx + ball.vel.z * nz;
                        if (vn < 0f)
                        {
                            ball.vel = new Vector3(ball.vel.x - 1.5f * vn * nx, ball.vel.y, ball.vel.z - 1.5f * vn * nz);
                            audioMgr.Play("bounce", 0.3f);
                        }
                    }
                    continue;
                }
                if (p.stunTimer > 0f) continue;

                bool justKicked = ball.lastKicker == p && time - ball.lastKickTime < 0.24f;
                if (p.tackleTimer > 0f && !p.tackleBallHit && d < 1.3f && ball.pos.y < 0.9f)
                {
                    p.tackleBallHit = true;
                    float power = 9f + p.tacklePower * 3.2f;
                    ball.vel = new Vector3(p.tackleDir.x * power + p.vel.x * 0.25f, Mathf.Max(ball.vel.y, 1.1f), p.tackleDir.y * power + p.vel.y * 0.25f);
                    ball.lastTouch = p;
                    ball.lastKicker = p;
                    ball.lastKickTime = time;
                    audioMgr.Play("bounce", 0.4f);
                }

                if (justKicked) continue;
                float incoming = Mathf.Sqrt(ball.vel.x * ball.vel.x + ball.vel.z * ball.vel.z);
                if (d < 0.0001f) { dx = 0.001f; dz = 0f; d = 0.001f; }
                float nX = dx / d, nZ = dz / d;
                if (p.IsGK)
                {
                    bool towardOwn = ball.vel.x * -TeamAttack(p.teamId) > 1f;
                    float gkReach = Mathf.Clamp(0.78f - Mathf.Max(0f, incoming - 11f) * 0.012f, 0.34f, 0.78f);
                    if (incoming > 9f && towardOwn && Mathf.Abs(ball.pos.z) < ToloData.GoalW + 1f &&
                        d < gkReach && time - p.lastSaveAt > 0.55f)
                    {
                        p.lastSaveAt = time;
                        p.saves++;
                        float parryPow = 4.2f + incoming * 0.36f;
                        float lat = Mathf.Clamp(nZ * 0.65f + (ball.vel.z / Mathf.Max(6f, incoming)) * 0.35f, -1f, 1f);
                        int attackDir = TeamAttack(p.teamId);
                        ball.vel = new Vector3(attackDir * parryPow, Mathf.Max(ball.vel.y, 1.2f + Mathf.Min(2.4f, incoming * 0.05f)), lat * parryPow * 0.65f);
                        ball.curve *= 0.2f;
                        ball.pos.x = p.pos.x + attackDir * 0.4f;
                        ball.pos.z += nZ * Mathf.Max(0f, 0.55f - d) * 0.4f;
                        ball.lastTouch = p;
                        ball.looseTimer = Mathf.Max(ball.looseTimer, 0.35f);
                        audioMgr.Play("save", 0.8f);
                        Say(ToloData.Fmt(ToloData.Pick(SavePhrases), p.name), p.name + " atajó como los grandes", "save");
                        rig.AddTrauma(0.22f + Mathf.Min(0.18f, Mathf.Max(0f, incoming - 18f) * 0.012f));
                        excitement = Mathf.Min(1f, excitement + 0.15f);
                    }
                    continue;
                }
                if (d < 0.78f)
                {
                    int lastTeam = ball.lastTouch != null ? ball.lastTouch.teamId : -1;
                    bool canTrap = p.humanSlot >= 0 && !p.charging && !p.cover && p.tackleTimer <= 0f &&
                                   p.speed < 2.4f && incoming > 3f && incoming < 26f &&
                                   (lastTeam == -1 || lastTeam == p.teamId) && ball.pos.y < 1.2f;
                    if (canTrap && d > 0.0001f)
                    {
                        ball.pos += new Vector3(nX * (0.78f - d), 0f, nZ * (0.78f - d));
                        ball.vel = new Vector3(ball.vel.x * 0.12f, Mathf.Min(ball.vel.y, 0.4f), ball.vel.z * 0.12f);
                        ball.lastTouch = p;
                        if (possessionOwner == null) { possessionOwner = p; possessionTeam = p.teamId; }
                        audioMgr.Play("bounce", 0.18f);
                        continue;
                    }
                    float relSpeed = Mathf.Sqrt((ball.vel.x - p.vel.x) * (ball.vel.x - p.vel.x) + (ball.vel.z - p.vel.y) * (ball.vel.z - p.vel.y));
                    if (p == possessionOwner && relSpeed < 4.5f) continue;
                    float relVx = ball.vel.x - p.vel.x, relVz = ball.vel.z - p.vel.y;
                    float vn = relVx * nX + relVz * nZ;
                    ball.pos += new Vector3(nX * (0.78f - d), 0f, nZ * (0.78f - d));
                    if (vn < 0f)
                    {
                        float rest = 0.42f;
                        ball.vel.x -= (1f + rest) * vn * nX;
                        ball.vel.z -= (1f + rest) * vn * nZ;
                        ball.vel.x = ball.vel.x * 0.9f + p.vel.x * 0.35f;
                        ball.vel.z = ball.vel.z * 0.9f + p.vel.y * 0.35f;
                        if (incoming > 15f && ball.vel.y < 1f) ball.vel.y = Mathf.Max(ball.vel.y, 1f);
                    }
                    else
                    {
                        float push = Mathf.Max(0.8f, p.speed * 0.35f);
                        ball.vel.x = ball.vel.x * 0.92f + nX * push * 0.25f;
                        ball.vel.z = ball.vel.z * 0.92f + nZ * push * 0.25f;
                    }
                    ball.lastTouch = p;
                }
            }

            ToloPlayer owner = possessionOwner;
            if (owner != null && !owner.dead && owner.stunTimer <= 0f && ball.pos.y < 1.05f)
            {
                bool justKicked = ball.lastKicker == owner && time - ball.lastKickTime < 0.24f;
                float d = ToloMath.Dist(owner.pos, ball.pos);
                float relSpeed = Mathf.Sqrt((ball.vel.x - owner.vel.x) * (ball.vel.x - owner.vel.x) + (ball.vel.z - owner.vel.y) * (ball.vel.z - owner.vel.y));
                if (!justKicked && d < 1.8f && (relSpeed < 14f || d < 0.95f))
                {
                    Vector2 f = owner.Forward;
                    float spO = owner.speed;
                    float targetDist = (owner.charging ? 0.6f : 0.56f + Mathf.Min(0.54f, spO * 0.06f)) * owner.control;
                    float tx = owner.pos.x + f.x * targetDist;
                    float tz = owner.pos.z + f.y * targetDist;
                    float dxB = tx - ball.pos.x, dzB = tz - ball.pos.z;
                    float footDist = Mathf.Sqrt(dxB * dxB + dzB * dzB);
                    float pullRate = (owner.charging ? 24f : (footDist > 0.6f ? 15.5f : (spO > 6f ? 5.4f : 8.5f))) * Mathf.Clamp(owner.control, 0.75f, 1.2f);
                    float follow = 1f - Mathf.Exp(-pullRate * dt);
                    ball.pos = new Vector3(ball.pos.x + dxB * follow, ball.pos.y, ball.pos.z + dzB * follow);
                    ball.vel = new Vector3(
                        ToloMath.Damp(ball.vel.x, owner.vel.x + dxB * (footDist > 0.5f ? 5.5f : 3.2f), 12f, dt),
                        ball.vel.y,
                        ToloMath.Damp(ball.vel.z, owner.vel.y + dzB * (footDist > 0.5f ? 5.5f : 3.2f), 12f, dt));
                    if (ball.pos.y < 0.34f) ball.vel = new Vector3(ball.vel.x, 0f, ball.vel.z);
                    ball.lastTouch = owner;
                    if (!owner.charging && spO > 1.6f && owner.touchTimer <= 0f)
                    {
                        owner.touchTimer = spO > owner.baseSpeed * 1.05f ? 0.22f : 0.34f;
                        owner.kickAnim = Mathf.Max(owner.kickAnim, 0.07f);
                    }
                }
            }
        }

        private void CheckGoal()
        {
            if (state != StatePlay || ball == null) return;
            if (dog != null && dog.carrying) return;
            float line = ToloData.HalfL;
            bool zOk = Mathf.Abs(ball.pos.z) < ToloData.GoalW - 0.05f;
            bool yOk = ball.pos.y < ToloData.GoalH - 0.05f;
            if (!zOk || !yOk) return;
            if (ball.prev.x < line && ball.pos.x >= line)
            {
                ScoreGoal(0);
            }
            else if (ball.prev.x > -line && ball.pos.x <= -line)
            {
                ScoreGoal(1);
            }
        }

        private static int ColorHex(Color c)
        {
            Color32 q = c;
            return (q.r << 16) | (q.g << 8) | q.b;
        }

        private void ScoreGoal(int teamId)
        {
            if (state != StatePlay) return;
            ToloPlayer scorer = ball.lastTouch;
            bool own = scorer != null && scorer.teamId != teamId;
            score[teamId]++;
            if (momentumTimer > 0f && momentumTeam == teamId)
                momentumChain = Mathf.Min(3, momentumChain + 1);
            else
            {
                momentumTeam = teamId;
                momentumChain = 1;
            }
            momentumTimer = 10f + momentumChain * 1.5f;
            if (scorer != null)
            {
                scorer.goals++;
                scorer.celebrateTimer = 1.45f;
                if (!own && scorer.teamId == teamId)
                {
                    ToloPlayer mate = null;
                    float bestMate = 999f;
                    for (int i = 0; i < players.Count; i++)
                    {
                        ToloPlayer tm = players[i];
                        if (tm == null || tm == scorer || tm.teamId != scorer.teamId || tm.dead || tm.stunTimer > 0f || tm.IsGK) continue;
                        float md = (tm.pos.x - scorer.pos.x) * (tm.pos.x - scorer.pos.x) + (tm.pos.z - scorer.pos.z) * (tm.pos.z - scorer.pos.z);
                        if (md < bestMate) { bestMate = md; mate = tm; }
                    }
                    if (mate != null) mate.celebrateTimer = 1.1f;
                }
            }
            if (scorer != null && !own && lastPasser != null && lastPasser != scorer &&
                lastPasser.teamId == scorer.teamId && time - lastPassTime < 8f)
            {
                lastPasser.assists++;
                if (lastPasser.humanSlot >= 0) AdvancePractice("asistencias");
                Say("¡ASISTENCIA!", lastPasser.name + " se la puso a " + scorer.name, "info");
                if (lastPasser.humanSlot >= 0 && lastPasser.assists >= 3) UnlockAchievement(10);
            }
            lastPasser = null;
            lastPassTime = -99f;
            goalTeam = teamId;
            goalScorer = scorer;
            goalOwn = own;
            string name = scorer != null ? scorer.name : "Alguien";
            string text = own ? ToloData.Pick(OwnGoalMessages) : ToloData.Pick(ToloData.GoalPhrases);
            string sub = own ? "¡GOL EN PROPIA DE " + name + "!" : "¡GOOOL DE " + name + "!";
            Say(text, sub, "goal");
            if (scorer != null && !own)
            {
                if (scorer.humanSlot >= 0)
                {
                    AdvancePractice("goles");
                    UnlockAchievement(0);
                    if (scorer.goals >= 3) UnlockAchievement(1);
                }
                if (scorer.goals == 2)
                {
                    voiceMgr.Banner("¡DOBLETE!", name + " va por el hat-trick", 2.2f);
                }
                else if (scorer.goals >= 3)
                {
                    voiceMgr.Banner("¡HAT-TRICK!", name + " se despachó con tres", 2.2f);
                }
            }
            audioMgr.Play("goal", 1f);
            audioMgr.Play("crowd", 0.7f);
            if (fx != null)
            {
                Vector3 c = new Vector3(ball != null ? ball.pos.x : 0f, 1.4f, ball != null ? ball.pos.z : 0f);
                fx.Confetti(c, 34);
                fx.Confetti(Vector3.zero + new Vector3(0f, 1.6f, 0f), 24);
                if (scorer != null) fx.Sparks(new Vector3(scorer.pos.x, 1.2f, scorer.pos.z), ColorHex(teamId == 0 ? ToloData.Teams[settings.teamA].color : ToloData.Teams[settings.teamB].color), 14, 6f);
            }
            rig.AddTrauma(1f);
            rig.PunchFov(7f);
            Haptic();
            excitement = 1f;
            hitStop = 0.09f;
            pendingEnd = sudden || (gameMode != "practica" && matchTime <= 0f);
            if (replayTotal >= 12)
            {
                StartReplay();
            }
            else
            {
                state = StateGoal;
                stateTime = 0f;
                goalTimer = 2.7f;
            }
            audioMgr.StartAmbient();
        }

        private void UpdatePenalties(float dt)
        {
            ToloPenalty pn = penalty;
            if (pn == null) return;
            int turn = pn.turn;
            int atk = TeamAttack(turn);
            float goalX = atk * ToloData.HalfL;
            ToloPlayer kicker = pn.kicker;
            ToloPlayer keeper = pn.keeper;
            int humanSlot = HumanSlotForTeam(turn);

            if (pn.phase == "ready")
            {
                if (humanSlot >= 0)
                {
                    ToloControl c = input.Get(humanSlot);
                    pn.aim = Mathf.Clamp(pn.aim + c.mx * dt * 2.2f, -1f, 1f);
                    if (c.shootHeld) pn.charge = Mathf.Min(1f, pn.charge + dt / 0.85f);
                    else if (pn.charge > 0.015f || c.shootPressed)
                    {
                        if (pn.charge < 0.18f) pn.charge = 0.22f;
                        TakePenaltyShot();
                    }
                    if (c.switchPressed) pn.aim = 0f;
                }
                else
                {
                    pn.timer -= dt;
                    if (pn.timer <= 0.75f)
                    {
                        if (pn.aim == 0f) pn.aim = PenaltyAimOptions[ToloMath.RandInt(0, PenaltyAimOptions.Length)];
                        pn.charge = Mathf.Min(0.95f, 0.55f + (1.7f - pn.timer) * 0.35f);
                    }
                    if (pn.timer <= 0f) TakePenaltyShot();
                }
                if (pn.phase == "ready" && kicker != null)
                {
                    float targetZ = Mathf.Clamp(pn.aim * (ToloData.GoalW - 0.4f), -ToloData.GoalW + 0.3f, ToloData.GoalW - 0.3f);
                    float targetFace = Mathf.Atan2(goalX - kicker.pos.x, targetZ - kicker.pos.z);
                    kicker.faceAngle = ToloMath.DampAngle(kicker.faceAngle, targetFace, 8f, dt);
                    kicker.facing = new Vector2(Mathf.Sin(kicker.faceAngle), Mathf.Cos(kicker.faceAngle));
                    if (kicker.kickAnim > 0f) kicker.kickAnim = Mathf.Max(0f, kicker.kickAnim - dt);
                }
                if (pn.phase == "ready") return;
            }

            if (pn.phase == "flight")
            {
                pn.flightTimer += dt;
                if (keeper != null)
                {
                    float dz = pn.keeperTargetZ - keeper.pos.z;
                    float sp = 15f + gkSkill * 4f;
                    float step = Mathf.Sign(dz) * Mathf.Min(Mathf.Abs(dz), sp * dt);
                    keeper.pos.z = Mathf.Clamp(keeper.pos.z + step, -ToloData.GoalW - 0.35f, ToloData.GoalW + 0.35f);
                    keeper.faceAngle = Mathf.Atan2(-atk, 0f);
                    keeper.facing = new Vector2(Mathf.Sin(keeper.faceAngle), Mathf.Cos(keeper.faceAngle));
                }
                ball.Update(dt, this);
                float keeperDist = keeper != null ? ToloMath.Dist2(new Vector2(keeper.pos.x, keeper.pos.z), new Vector2(ball.pos.x, ball.pos.z)) : 99f;
                bool inMouth = Mathf.Abs(ball.pos.z) < ToloData.GoalW - 0.05f && ball.pos.y < ToloData.GoalH - 0.04f;
                bool crossedLine = atk > 0 ? ball.pos.x >= ToloData.HalfL - 0.18f : ball.pos.x <= -ToloData.HalfL + 0.18f;
                if (!pn.resolved && pn.flightTimer > 0.1f && keeper != null && keeperDist < 0.72f && ball.pos.y < 2.35f && Mathf.Abs(ball.pos.x - goalX) < 2.2f)
                {
                    pn.resolved = true;
                    ball.vel = new Vector3(-atk * Mathf.Max(5f, Mathf.Abs(ball.vel.x) * 0.35f), 2.8f, ball.vel.z + ToloMath.Rand(-2f, 2f));
                    audioMgr.Play("save", 0.9f);
                    FinishPenaltyKick("save");
                }
                else if (!pn.resolved && crossedLine && inMouth)
                {
                    pn.resolved = true;
                    FinishPenaltyKick("goal");
                }
                else if (!pn.resolved && (pn.flightTimer > 1.65f || (crossedLine && !inMouth)))
                {
                    pn.resolved = true;
                    FinishPenaltyKick("miss");
                }
                if (pn.phase == "result") return;
            }

            if (pn.phase == "result")
            {
                ball.Update(dt, this);
                pn.resultTimer -= dt;
                if (pn.resultTimer <= 0f) AdvancePenalty();
            }
        }

        // Racha de equipo (paridad web): el equipo que convierte suma hasta x3
        // (+6 % velocidad y +8 % potencia de tiro por nivel) durante 7 s.
        public float TeamMomentumSpeed(int teamId)
        {
            if (momentumTimer <= 0f || momentumTeam != teamId || momentumChain <= 0) return 1f;
            return 1.06f + Mathf.Min(2, Mathf.Max(0, momentumChain - 1)) * 0.015f;
        }

        public float TeamMomentumShot(int teamId)
        {
            if (momentumTimer <= 0f || momentumTeam != teamId || momentumChain <= 0) return 1f;
            return 1.08f + Mathf.Min(2, Mathf.Max(0, momentumChain - 1)) * 0.03f;
        }

        // ------------------------------------------------------------
        //  Frases, audio, logros
        // ------------------------------------------------------------
        public void Say(string text, string sub = "", string kind = "info")
        {
            if (voiceMgr == null) return;
            if (kind == "goal" || kind == "death")
            {
                voiceMgr.Say(text, 3.2f, false, "");
                voiceMgr.Banner(text, sub, 2.4f);
            }
            else if (kind == "hit" || kind == "save")
            {
                voiceMgr.Say(text, 2.4f, false, "");
                voiceMgr.Banner(text, sub, 1.6f);
            }
            else
            {
                voiceMgr.Say(text, 2.4f, false, "");
                voiceMgr.Banner(text, sub, 1.7f);
            }
        }

        public void UnlockAchievement(int index)
        {
            if (settings == null) return;
            if (settings.records == null) settings.records = new ToloRecords();
            if (settings.records.achievements == null || settings.records.achievements.Length != 11)
                settings.records.achievements = new bool[11];
            if (settings.records.achievements[index]) return;
            settings.Unlock(index);
            string name = index >= 0 && index < ToloData.AchievementNames.Length ? ToloData.AchievementNames[index] : "LOGRO";
            if (voiceMgr != null && state != StateGoal && state != StateEnded)
                voiceMgr.Banner("LOGRO DESBLOQUEADO · " + name, "", 1.8f);
            audioMgr.Play("jingle", 0.55f);
        }
    }
}
