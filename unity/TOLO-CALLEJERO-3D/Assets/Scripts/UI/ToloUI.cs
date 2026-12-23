using System.Collections.Generic;
using UnityEngine;

namespace Tolo
{
    // Interfaz completa del juego dibujada con IMGUI (sin assets externos):
    // menu de equipos/modo/estadio, HUD, pausa, penales, fin de partido y ayuda.
    public class ToloUI : MonoBehaviour
    {
        public ToloGame game;
        public bool helpOpen;
        public bool settingsOpen;
        public bool teamNamesOpen;
        private int settingsPage;
        private string editShortA = "", editNameA = "", editShortB = "", editNameB = "";
        private float fpsAccum;
        private int fpsFrames;
        private int fpsShown = -1;
        private string fpsText = "";
        private string diagText = "";
        private bool showAchievements;
        private bool netOpen;
        private bool confirmResetRecords;
        private bool keyRemapOpen;
        private int keyRemapWait = -1;
        private string netIp = "127.0.0.1";
        private static readonly Rect TrUp = new Rect(160f, 716f, 104f, 100f);
        private static readonly Rect TrDown = new Rect(160f, 920f, 104f, 100f);
        private static readonly Rect TrLeft = new Rect(54f, 818f, 104f, 100f);
        private static readonly Rect TrRight = new Rect(266f, 818f, 104f, 100f);
        private static readonly Rect TrShoot = new Rect(1610f, 900f, 220f, 128f);
        private static readonly Rect TrShort = new Rect(1578f, 786f, 140f, 98f);
        private static readonly Rect TrCross = new Rect(1728f, 786f, 130f, 98f);
        private static readonly Rect TrLong = new Rect(1468f, 786f, 104f, 98f);
        private static readonly Rect TrSprint = new Rect(1468f, 900f, 132f, 128f);

        private static Color BgDark = new Color(0.02f, 0.035f, 0.075f, 0.78f);
        private static Color PanelCol = new Color(0.045f, 0.08f, 0.15f, 0.94f);
        private static Color PanelLight = new Color(0.075f, 0.125f, 0.22f, 0.95f);
        private static Color Gold = new Color(1f, 0.824f, 0.247f, 1f);
        private static Color Cyan = new Color(0.22f, 0.91f, 1f, 1f);
        private static Color Pink = new Color(1f, 0.357f, 0.553f, 1f);
        private static Color Green = new Color(0.608f, 1f, 0.353f, 1f);
        private static Color Red = new Color(1f, 0.294f, 0.259f, 1f);
        private static Color TextCol = new Color(0.957f, 0.969f, 1f, 1f);
        private static Color Muted = new Color(0.624f, 0.69f, 0.8f, 1f);
        private static Color Ink = new Color(0.045f, 0.06f, 0.1f, 1f);
        private static readonly Color[] SlotCols = new Color[4];
        private bool themeApplied;
        private bool themeHC;
        private static readonly string[] CamNames = { "AUTO", "CERCA", "AEREA", "LATERAL" };
        private static readonly string[] CrestSymbols = { "●", "▲", "★", "◆", "✦", "■" };
        private static readonly string[] MenuCamLabels = { "AUTOMATICA  ›", "CERCA  ›", "AEREA  ›", "LATERAL  ›" };
        private static readonly int[] FpsLimits = { 30, 60, 120 };
        private static readonly string[] FpsLabels = { "30 FPS", "60 FPS", "120 FPS" };
        private static readonly string[] GraphicsQualityLabels = { "AUTO", "ALTO", "MEDIO", "BAJO" };
        private static Color SubWhite = new Color(1f, 1f, 1f, 0.82f);

        // Cache de textos del HUD para no concatenar strings en cada OnGUI.
        private int hudS0 = -999;
        private int hudS1 = -999;
        private bool hudPenalty;
        private string hudScoreText = "0 - 0";
        private int hudClockKey = -999999;
        private string hudClockText = "";
        private string hudModeKey = "";
        private string hudModeText = "";
        private int hudDiffLevel = -1;
        private string hudDiffText = "";
        private int hudCamMode = -1;
        private string hudCamText = "";
        private int hudMomentumKey = -99;
        private string hudMomentumText = "";
        private Color hudMomentumColor = Color.white;
        private readonly string[] hudItemKeys = new string[4];
        private readonly int[] hudItemUses = new int[4];
        private readonly string[] hudItemTexts = { "SIN OBJETO", "SIN OBJETO", "SIN OBJETO", "SIN OBJETO" };
        private readonly ToloPlayer[] hudPlayerRefs = new ToloPlayer[4];
        private readonly string[] hudPlayerTitles = new string[4];
        private string helpItemsText;
        private string[] helpSlotLines;
        private int menuSlotsKey = -1;
        private ToloChallenge practiceRef;
        private int practiceProgInt = -1, practiceTimeInt = -1;
        private bool practiceDoneFlag;
        private string practiceProgTxt = "", practiceTimeTxt = "", practiceStatusTxt = "";
        private int practiceIndexShown = -1;
        private string practiceTitleTxt = "", practiceDescTxt = "";
        private readonly string[] menuSlotTitles = new string[4];
        private readonly string[] menuSlotSubs = new string[4];

        private int pauseCacheKey = -1;
        private string pauseScoreLine = "";
        private string pauseTimeLine = "";
        private string pauseStatsLine = "";
        private string pauseMvpLine = "";
        private int penCacheTurn = -1;
        private bool penCacheSudden;
        private ToloPlayer penCacheKicker;
        private ToloPlayer penCacheKeeper;
        private int penCacheHuman = -2;
        private string penHeader = "";
        private string penTurnLine = "";
        private string penKeeperLine = "";
        private string penHelp = "";
        private int penScoreShown0 = -1;
        private int penScoreShown1 = -1;
        private string penScoreText0 = "0";
        private string penScoreText1 = "0";
        private bool endCacheValid;
        private string endTitle = "";
        private Color endTitleColor;
        private string endMatchLine = "";
        private string endExtra = "";
        private int endRowCount;
        private readonly string[] endRowP = new string[4];
        private readonly string[] endRowName = new string[4];
        private readonly string[] endRowTeam = new string[4];
        private readonly Color[] endRowTeamColor = new Color[4];
        private readonly string[] endRowGoals = new string[4];
        private readonly string[] endRowAssists = new string[4];
        private readonly string[] endRowHits = new string[4];
        private readonly string[] endRowSaves = new string[4];
        private readonly string[] endRowKills = new string[4];
        private string endPossL = "";
        private string endPossR = "";
        private int endPct0 = 50;
        private string endLogros = "";
        private string endMvpLine = "";
        private Color endMvpColor = Color.white;

        private struct LabelKey : System.IEquatable<LabelKey>
        {
            public int size;
            public Color32 col;
            public bool bold;
            public int anchor;
            public bool wrap;

            public bool Equals(LabelKey o)
            {
                return size == o.size && bold == o.bold && anchor == o.anchor && wrap == o.wrap &&
                       col.r == o.col.r && col.g == o.col.g && col.b == o.col.b && col.a == o.col.a;
            }

            public override bool Equals(object obj)
            {
                return obj is LabelKey && Equals((LabelKey)obj);
            }

            public override int GetHashCode()
            {
                unchecked
                {
                    int h = size;
                    h = h * 31 + col.r;
                    h = h * 31 + col.g;
                    h = h * 31 + col.b;
                    h = h * 31 + col.a;
                    h = h * 31 + (bold ? 1 : 0);
                    h = h * 31 + anchor;
                    h = h * 31 + (wrap ? 1 : 0);
                    return h;
                }
            }
        }

        private struct BtnKey : System.IEquatable<BtnKey>
        {
            public Color32 bg;
            public Color32 fg;
            public int size;

            public bool Equals(BtnKey o)
            {
                return size == o.size &&
                       bg.r == o.bg.r && bg.g == o.bg.g && bg.b == o.bg.b && bg.a == o.bg.a &&
                       fg.r == o.fg.r && fg.g == o.fg.g && fg.b == o.fg.b && fg.a == o.fg.a;
            }

            public override bool Equals(object obj)
            {
                return obj is BtnKey && Equals((BtnKey)obj);
            }

            public override int GetHashCode()
            {
                unchecked
                {
                    int h = size;
                    h = h * 31 + bg.r;
                    h = h * 31 + bg.g;
                    h = h * 31 + bg.b;
                    h = h * 31 + bg.a;
                    h = h * 31 + fg.r;
                    h = h * 31 + fg.g;
                    h = h * 31 + fg.b;
                    h = h * 31 + fg.a;
                    return h;
                }
            }
        }

        private GUIStyle labelBase;
        private GUIStyle buttonBase;
        private readonly Dictionary<Color32, Texture2D> texCache = new Dictionary<Color32, Texture2D>();
        private readonly Dictionary<LabelKey, GUIStyle> labelStyleCache = new Dictionary<LabelKey, GUIStyle>();
        private readonly Dictionary<BtnKey, GUIStyle> btnStyleCache = new Dictionary<BtnKey, GUIStyle>();

        private void Awake()
        {
            game = ToloGame.Instance;
            if (game != null) game.ui = this;
        }

        public void ToggleHelp()
        {
            helpOpen = !helpOpen;
            if (helpOpen)
            {
                showAchievements = false;
                settingsOpen = false;
                teamNamesOpen = false;
                settingsPage = 0;
                confirmResetRecords = false;
            }
            if (game != null && game.audioMgr != null) game.audioMgr.Play("ui", 0.45f);
        }

        public void CloseOverlays()
        {
            helpOpen = false;
            showAchievements = false;
            settingsOpen = false;
            teamNamesOpen = false;
            settingsPage = 0;
            confirmResetRecords = false;
            keyRemapOpen = false;
            keyRemapWait = -1;
            netOpen = false;
        }

        public bool CloseSettings()
        {
            if (keyRemapOpen)
            {
                if (keyRemapWait >= 0) keyRemapWait = -1;
                else keyRemapOpen = false;
                if (game != null && game.audioMgr != null) game.audioMgr.Play("ui", 0.4f);
                return true;
            }
            if (!settingsOpen) return false;
            settingsOpen = false;
            settingsPage = 0;
            confirmResetRecords = false;
            if (game != null && game.audioMgr != null) game.audioMgr.Play("ui", 0.4f);
            return true;
        }

        public bool CloseMenuOverlay()
        {
            if (keyRemapOpen)
            {
                if (keyRemapWait >= 0) keyRemapWait = -1;
                else keyRemapOpen = false;
                if (game != null && game.audioMgr != null) game.audioMgr.Play("ui", 0.4f);
                return true;
            }
            if (!settingsOpen && !helpOpen && !teamNamesOpen && !confirmResetRecords) return false;
            settingsOpen = false;
            settingsPage = 0;
            helpOpen = false;
            teamNamesOpen = false;
            confirmResetRecords = false;
            if (game != null && game.audioMgr != null) game.audioMgr.Play("ui", 0.4f);
            return true;
        }

        // Paleta accesible: alto contraste (daltonismo) con negro puro, texto
        // blanco y acentos primarios bien separados en luminancia.
        private static void ApplyPalette(bool highContrast)
        {
            if (highContrast)
            {
                BgDark = new Color(0f, 0f, 0f, 0.94f);
                PanelCol = new Color(0f, 0f, 0f, 0.99f);
                PanelLight = new Color(0.11f, 0.11f, 0.15f, 0.99f);
                Gold = new Color(1f, 1f, 0f, 1f);
                Cyan = new Color(0f, 1f, 1f, 1f);
                Pink = new Color(1f, 0.55f, 1f, 1f);
                Green = new Color(0f, 1f, 0.25f, 1f);
                Red = new Color(1f, 0.42f, 0.2f, 1f);
                TextCol = Color.white;
                Muted = new Color(0.9f, 0.94f, 1f, 1f);
                Ink = Color.black;
                SubWhite = Color.white;
            }
            else
            {
                BgDark = new Color(0.02f, 0.035f, 0.075f, 0.78f);
                PanelCol = new Color(0.045f, 0.08f, 0.15f, 0.94f);
                PanelLight = new Color(0.075f, 0.125f, 0.22f, 0.95f);
                Gold = new Color(1f, 0.824f, 0.247f, 1f);
                Cyan = new Color(0.22f, 0.91f, 1f, 1f);
                Pink = new Color(1f, 0.357f, 0.553f, 1f);
                Green = new Color(0.608f, 1f, 0.353f, 1f);
                Red = new Color(1f, 0.294f, 0.259f, 1f);
                TextCol = new Color(0.957f, 0.969f, 1f, 1f);
                Muted = new Color(0.624f, 0.69f, 0.8f, 1f);
                Ink = new Color(0.045f, 0.06f, 0.1f, 1f);
                SubWhite = new Color(1f, 1f, 1f, 0.82f);
            }
            SlotCols[0] = Cyan;
            SlotCols[1] = Gold;
            SlotCols[2] = Pink;
            SlotCols[3] = Green;
        }

        private void EnsureStyles()
        {
            if (labelBase != null) return;
            labelBase = new GUIStyle(GUI.skin.label);
            labelBase.wordWrap = false;
            labelBase.richText = false;
            labelBase.padding = new RectOffset(0, 0, 0, 0);
            labelBase.margin = new RectOffset(0, 0, 0, 0);
            labelBase.alignment = TextAnchor.MiddleCenter;
            labelBase.clipping = TextClipping.Clip;

            buttonBase = new GUIStyle(GUI.skin.button);
            buttonBase.padding = new RectOffset(8, 8, 4, 4);
            buttonBase.margin = new RectOffset(0, 0, 0, 0);
            buttonBase.alignment = TextAnchor.MiddleCenter;
            buttonBase.border = new RectOffset(0, 0, 0, 0);
            buttonBase.clipping = TextClipping.Clip;
        }

        private Texture2D Tex(Color c)
        {
            Color32 key = c;
            Texture2D t;
            if (texCache.TryGetValue(key, out t) && t != null) return t;
            t = new Texture2D(1, 1, TextureFormat.RGBA32, false);
            t.hideFlags = HideFlags.HideAndDontSave;
            t.SetPixel(0, 0, key);
            t.Apply();
            texCache[key] = t;
            return t;
        }

        private GUIStyle LabelStyle(int size, Color col, bool bold, TextAnchor anchor, bool wrap = false)
        {
            LabelKey key = new LabelKey();
            key.size = size;
            key.col = col;
            key.bold = bold;
            key.anchor = (int)anchor;
            key.wrap = wrap;
            GUIStyle s;
            if (labelStyleCache.TryGetValue(key, out s) && s != null) return s;
            s = new GUIStyle(labelBase);
            s.fontSize = size;
            s.fontStyle = bold ? FontStyle.Bold : FontStyle.Normal;
            s.alignment = anchor;
            s.wordWrap = wrap;
            s.normal.textColor = key.col;
            labelStyleCache[key] = s;
            return s;
        }

        private GUIStyle BtnStyle(Color bg, Color fg, int size)
        {
            BtnKey key = new BtnKey();
            key.bg = bg;
            key.fg = fg;
            key.size = size;
            GUIStyle s;
            if (btnStyleCache.TryGetValue(key, out s) && s != null) return s;
            s = new GUIStyle(buttonBase);
            s.fontSize = size;
            s.fontStyle = FontStyle.Bold;
            s.alignment = TextAnchor.MiddleCenter;
            s.wordWrap = false;
            Color bgColor = key.bg;
            Color fgColor = key.fg;
            Color hover = Color.Lerp(bgColor, Color.white, 0.18f);
            Color active = Color.Lerp(bgColor, Color.black, 0.22f);
            s.normal.background = Tex(bgColor);
            s.hover.background = Tex(hover);
            s.active.background = Tex(active);
            s.focused.background = Tex(bgColor);
            s.onNormal.background = Tex(active);
            s.onHover.background = Tex(hover);
            s.onActive.background = Tex(active);
            s.normal.textColor = fgColor;
            s.hover.textColor = fgColor;
            s.active.textColor = fgColor;
            s.focused.textColor = fgColor;
            s.onNormal.textColor = fgColor;
            btnStyleCache[key] = s;
            return s;
        }

        private bool Btn(Rect r, string text, Color bg, Color fg, int size = 26)
        {
            return GUI.Button(r, text, BtnStyle(bg, fg, size));
        }

        private void Label(Rect r, string text, int size, Color col, bool bold = false,
            TextAnchor anchor = TextAnchor.MiddleCenter, bool wrap = false)
        {
            if (Event.current != null && Event.current.type != EventType.Repaint) return;
            GUI.Label(r, text, LabelStyle(size, col, bold, anchor, wrap));
        }

        private void Panel(Rect r, Color bg)
        {
            if (Event.current != null && Event.current.type != EventType.Repaint) return;
            GUI.DrawTexture(r, Tex(bg));
        }

        private void Bar(Rect r, float frac, Color fill, Color back)
        {
            if (Event.current != null && Event.current.type != EventType.Repaint) return;
            GUI.DrawTexture(r, Tex(back));
            frac = Mathf.Clamp01(frac);
            if (frac > 0.001f)
            {
                GUI.DrawTexture(new Rect(r.x + 2f, r.y + 2f, (r.width - 4f) * frac, r.height - 4f), Tex(fill));
            }
        }

        private static string KeyName(KeyCode k)
        {
            switch (k)
            {
                case KeyCode.Space: return "ESPACIO";
                case KeyCode.LeftShift: return "SHIFT IZQ";
                case KeyCode.RightShift: return "SHIFT DER";
                case KeyCode.Period: return "PUNTO";
                case KeyCode.Comma: return "COMA";
                case KeyCode.Slash: return "BARRA /";
                case KeyCode.Backslash: return "BARRA \\";
                case KeyCode.UpArrow: return "FLECHA ARRIBA";
                case KeyCode.DownArrow: return "FLECHA ABAJO";
                case KeyCode.LeftArrow: return "FLECHA IZQ";
                case KeyCode.RightArrow: return "FLECHA DER";
                case KeyCode.Return: return "ENTER";
                case KeyCode.Escape: return "ESC";
                case KeyCode.RightControl: return "CTRL DER";
                case KeyCode.Keypad0: return "NUM 0";
                case KeyCode.Keypad1: return "NUM 1";
                case KeyCode.Keypad2: return "NUM 2";
                case KeyCode.Keypad3: return "NUM 3";
                case KeyCode.Keypad4: return "NUM 4";
                case KeyCode.Keypad5: return "NUM 5";
                case KeyCode.Keypad6: return "NUM 6";
                case KeyCode.Keypad7: return "NUM 7";
                case KeyCode.Keypad8: return "NUM 8";
                case KeyCode.KeypadPlus: return "NUM +";
                default: return k.ToString().ToUpper();
            }
        }

        private void Update()
        {
            if (game == null) game = ToloGame.Instance;
            if (game == null) return;
            fpsAccum += Time.unscaledDeltaTime;
            fpsFrames++;
            if (fpsAccum >= 0.5f)
            {
                int v = Mathf.RoundToInt(fpsFrames / Mathf.Max(0.001f, fpsAccum));
                fpsFrames = 0;
                fpsAccum = 0f;
                if (v != fpsShown) { fpsShown = v; fpsText = v.ToString() + " FPS"; }
                if (game != null && game.settings != null)
                {
                    string gpu = SystemInfo.graphicsDeviceName;
                    if (string.IsNullOrEmpty(gpu)) gpu = SystemInfo.graphicsDeviceType.ToString();
                    if (gpu.Length > 34) gpu = gpu.Substring(0, 34);
                    int memMb = (int)(System.GC.GetTotalMemory(false) / (1024L * 1024L));
                    diagText = "GPU " + gpu + " · " + SystemInfo.systemMemorySize + " MB RAM · " + memMb + " MB MEM · " + fpsText +
                        " · CALIDAD " + GraphicsQualityLabels[Mathf.Clamp(game.settings.graphicsQuality, 0, 3)] +
                        (game.settings.batterySaver ? " · AHORRO" : "");
                }
            }
            if (game.input == null) return;
            bool mobile = Application.isMobilePlatform;
            if (!mobile) return;
            bool active = game.state == ToloGame.StatePlay || game.state == ToloGame.StateCountdown || game.state == ToloGame.StatePenalties;
            if (!active)
            {
                game.input.ClearTouch();
                return;
            }
            bool up = false, down = false, left = false, right = false, shoot = false, shortP = false, cross = false, longP = false, sprint = false;
            float sw = Mathf.Max(1, Screen.width);
            float sh = Mathf.Max(1, Screen.height);
            for (int i = 0; i < Input.touchCount; i++)
            {
                Touch t = Input.GetTouch(i);
                if (t.phase == TouchPhase.Ended || t.phase == TouchPhase.Canceled) continue;
                float vx = t.position.x * 1920f / sw;
                float vy = (sh - t.position.y) * 1080f / sh;
                if (PointIn(TouchRect(TrUp, true), vx, vy)) up = true;
                if (PointIn(TouchRect(TrDown, true), vx, vy)) down = true;
                if (PointIn(TouchRect(TrLeft, true), vx, vy)) left = true;
                if (PointIn(TouchRect(TrRight, true), vx, vy)) right = true;
                if (PointIn(TouchRect(TrShoot, false), vx, vy)) shoot = true;
                if (PointIn(TouchRect(TrShort, false), vx, vy)) shortP = true;
                if (PointIn(TouchRect(TrCross, false), vx, vy)) cross = true;
                if (PointIn(TouchRect(TrLong, false), vx, vy)) longP = true;
                if (PointIn(TouchRect(TrSprint, false), vx, vy)) sprint = true;
            }
            game.input.TouchUp = up;
            game.input.TouchDown = down;
            game.input.TouchLeft = left;
            game.input.TouchRight = right;
            game.input.TouchShoot = shoot;
            game.input.TouchShort = shortP;
            game.input.TouchCross = cross;
            game.input.TouchLong = longP;
            game.input.TouchSprint = sprint;
        }

        private static bool PointIn(Rect r, float x, float y)
        {
            return x >= r.x && x <= r.xMax && y >= r.y && y <= r.yMax;
        }

        private Rect TouchRect(Rect baseRect, bool leftCluster)
        {
            float sc = game != null && game.settings != null ? Mathf.Clamp(game.settings.touchScale, 0.75f, 1.35f) : 1f;
            float w = baseRect.width * sc;
            float h = baseRect.height * sc;
            float x = leftCluster ? baseRect.x * sc : 1920f - (1920f - baseRect.x) * sc;
            float y = 1080f - (1080f - baseRect.y - baseRect.height) * sc - h;
            if (game != null && game.settings != null && game.settings.leftHanded) x = 1920f - x - w;
            return new Rect(x, y, w, h);
        }

        private void TouchBtn(Rect r, string text, bool active, Color col)
        {
            Color bg = active ? Color.Lerp(col, Color.black, 0.15f) : new Color(0.04f, 0.07f, 0.13f, 0.6f);
            float op = game != null && game.settings != null ? Mathf.Clamp(game.settings.touchOpacity, 0.35f, 1f) : 1f;
            bg.a *= op;
            Panel(r, bg);
            Color fg = active ? Ink : TextCol;
            fg.a *= Mathf.Lerp(0.75f, 1f, op);
            Label(r, text, 22, fg, true);
        }

        private void DrawTouchOverlay()
        {
            if (game == null || game.input == null || !Application.isMobilePlatform) return;
            string st = game.state;
            if (st != ToloGame.StatePlay && st != ToloGame.StateCountdown && st != ToloGame.StatePenalties) return;
            ToloInput inp = game.input;
            TouchBtn(TouchRect(TrUp, true), "▲", inp.TouchUp, Cyan);
            TouchBtn(TouchRect(TrDown, true), "▼", inp.TouchDown, Cyan);
            TouchBtn(TouchRect(TrLeft, true), "◀", inp.TouchLeft, Cyan);
            TouchBtn(TouchRect(TrRight, true), "▶", inp.TouchRight, Cyan);
            TouchBtn(TouchRect(TrShoot, false), "TIRO", inp.TouchShoot, Gold);
            TouchBtn(TouchRect(TrShort, false), "PASE", inp.TouchShort, Green);
            TouchBtn(TouchRect(TrCross, false), "CENTRO", inp.TouchCross, Pink);
            TouchBtn(TouchRect(TrLong, false), "LARGO", inp.TouchLong, Cyan);
            TouchBtn(TouchRect(TrSprint, false), "SPRINT", inp.TouchSprint, Gold);
        }

        private void OnGUI()
        {
            if (game == null)
            {
                game = ToloGame.Instance;
                if (game == null) return;
                if (game.ui == null) game.ui = this;
            }
            bool hc = game.settings != null && game.settings.highContrast;
            if (!themeApplied || themeHC != hc) { themeApplied = true; themeHC = hc; ApplyPalette(hc); }
            // IMGUI sin GUILayout: no hace falta dibujar el evento Layout.
            if (Event.current != null && Event.current.type == EventType.Layout) return;
            EnsureStyles();
            float scale = Mathf.Min(Screen.width / 1920f, Screen.height / 1080f);
            if (scale <= 0.001f) scale = 1f;
            float ox = (Screen.width - 1920f * scale) * 0.5f;
            float oy = (Screen.height - 1080f * scale) * 0.5f;
            Matrix4x4 oldMatrix = GUI.matrix;
            Color oldColor = GUI.color;
            GUI.matrix = Matrix4x4.TRS(new Vector3(ox, oy, 0f), Quaternion.identity, new Vector3(scale, scale, 1f));

            string st = game.state;
            if (st != ToloGame.StateEnded) endCacheValid = false;
            if (st != ToloGame.StatePaused) pauseCacheKey = -1;
            if (st != ToloGame.StatePenalties) penCacheTurn = -1;
            if (st == ToloGame.StateMenu)
            {
                if (helpOpen) DrawHelp();
                else if (settingsOpen) DrawSettings();
                else if (teamNamesOpen) DrawTeamNames();
                else DrawMenu();
                if (netOpen) DrawNetPanel();
            }
            else
            {
                bool wasSettingsOpen = settingsOpen;
                DrawHud();
                DrawTouchOverlay();
                if (st == ToloGame.StatePaused)
                {
                    DrawPause();
                    if (wasSettingsOpen && settingsOpen) DrawSettings();
                }
                else if (st == ToloGame.StateEnded) DrawEnd();
                else if (st == ToloGame.StatePenalties) DrawPenaltyHud();
                if (settingsOpen && st != ToloGame.StatePaused) settingsOpen = false;
            }
            if (game.settings.showFps && fpsText.Length > 0) DrawFps();

            GUI.matrix = oldMatrix;
            GUI.color = oldColor;
        }

        // ------------------------------------------------------------
        //  MENU PRINCIPAL
        // ------------------------------------------------------------
        private void DrawMenu()
        {
            GUI.DrawTexture(new Rect(0, 0, 1920, 1080), Tex(BgDark));
            GUI.DrawTexture(new Rect(0, 0, 1920, 7), Tex(Gold));
            GUI.DrawTexture(new Rect(0, 7, 480, 3), Tex(Pink));
            GUI.DrawTexture(new Rect(480, 7, 480, 3), Tex(Cyan));
            GUI.DrawTexture(new Rect(960, 7, 480, 3), Tex(Green));
            GUI.DrawTexture(new Rect(1440, 7, 480, 3), Tex(Gold));

            Label(new Rect(0, 34, 1920, 104), "TOLO CALLEJERO 3D", 86, Gold, true);
            Label(new Rect(0, 138, 1920, 36), "FUTBOL DE BARRIO  ·  5 VS 5  ·  HASTA 4 JUGADORES LOCALES", 23, Cyan, true);

            // ---------- Panel izquierdo: equipos y jugadores ----------
            Rect left = new Rect(56, 196, 880, 830);
            Panel(left, PanelCol);
            GUI.DrawTexture(new Rect(left.x, left.y, left.width, 4), Tex(Gold));
            Label(new Rect(left.x + 24, left.y + 14, 300, 34), "EQUIPOS", 24, Gold, true, TextAnchor.MiddleLeft);
            if (Btn(new Rect(left.x + left.width - 264, left.y + 10, 240, 36), "NOMBRES ▸", PanelLight, TextCol, 17))
            {
                OpenTeamNames();
            }

            DrawTeamCard(0, new Rect(left.x + 22, left.y + 56, 406, 350));
            DrawTeamCard(1, new Rect(left.x + 452, left.y + 56, 406, 350));

            Label(new Rect(left.x + 24, left.y + 420, 400, 34), "JUGADORES LOCALES", 24, Gold, true, TextAnchor.MiddleLeft);
            Label(new Rect(left.x + 450, left.y + 424, 410, 28), "TOCA TU TECLA DE TIRO O ENTRA CON CLIC", 14, Muted, false, TextAnchor.MiddleRight);
            int slotsKey = game.settings.teamA | (game.settings.teamB << 4);
            for (int sl = 0; sl < 4; sl++) if (game.input.joined[sl]) slotsKey |= 1 << (8 + sl);
            if (slotsKey != menuSlotsKey)
            {
                menuSlotsKey = slotsKey;
                for (int sl = 0; sl < 4; sl++)
                {
                    bool j = game.input.joined[sl];
                    int sd = sl % 2;
                    KeyMap km = ToloInput.ActiveMaps[Mathf.Clamp(sl, 0, ToloInput.ActiveMaps.Length - 1)];
                    string ts = game.matchTeams[sd].shortName;
                    menuSlotTitles[sl] = "P" + (sl + 1) + "  ·  " + km.label + (j ? "  ·  " + ts : "  ·  UNIRSE");
                    string keys = KeyName(km.up) + KeyName(km.left) + KeyName(km.down) + KeyName(km.right) + " / " + KeyName(km.shoot);
                    menuSlotSubs[sl] = j ? ("LADO " + (sd == 0 ? "A" : "B") + " · " + keys) : "WASD / FLECHAS / IJKL / NUMPAD";
                }
            }
            for (int slot = 0; slot < 4; slot++)
            {
                int col = slot % 2;
                int row = slot / 2;
                Rect r = new Rect(left.x + 22 + col * 430, left.y + 462 + row * 88, 406, 74);
                bool joined = game.input.joined[slot];
                int side = slot % 2;
                Color teamCol = game.matchTeams[side].color;
                Color bg = joined ? Color.Lerp(teamCol, Color.black, 0.15f) : PanelLight;
                Color fg = joined ? Ink : TextCol;
                if (Btn(r, menuSlotTitles[slot], bg, fg, 22))
                {
                    game.ToggleJoin(slot);
                }
                GUI.DrawTexture(new Rect(r.x, r.y, 7, r.height), Tex(SlotCols[slot]));
                Label(new Rect(r.x + 16, r.y + r.height - 26, r.width - 24, 22), menuSlotSubs[slot], 13, joined ? SubWhite : Muted, false, TextAnchor.MiddleLeft);
            }

            // ---------- Panel derecho: opciones de partido ----------
            Rect right = new Rect(958, 196, 906, 830);
            Panel(right, PanelCol);
            GUI.DrawTexture(new Rect(right.x, right.y, right.width, 4), Tex(Cyan));
            Label(new Rect(right.x + 24, right.y + 14, 300, 34), "PARTIDO", 24, Cyan, true, TextAnchor.MiddleLeft);

            // modo
            float rowX = right.x + 28;
            float optX = right.x + 238;
            Label(new Rect(rowX, right.y + 66, 200, 44), "MODO", 20, Muted, true, TextAnchor.MiddleLeft);
            if (DrawChoice(new Rect(optX, right.y + 62, 150, 48), "AMISTOSO", !game.settings.cupMode && game.settings.mode == 0, Gold)) game.SetModeIndex(0);
            if (DrawChoice(new Rect(optX + 158, right.y + 62, 150, 48), "PRACTICA", !game.settings.cupMode && game.settings.mode == 1, Gold)) game.SetModeIndex(1);
            if (DrawChoice(new Rect(optX + 316, right.y + 62, 150, 48), "PENALES", !game.settings.cupMode && game.settings.mode == 2, Gold)) game.SetModeIndex(2);
            if (DrawChoice(new Rect(optX + 474, right.y + 62, 150, 48), "COPA", game.settings.cupMode, Green))
            {
                if (!game.settings.cupMode) game.SetCupMode(true);
            }

            // duracion
            Label(new Rect(rowX, right.y + 124, 200, 44), "DURACION", 20, Muted, true, TextAnchor.MiddleLeft);
            if (DrawChoice(new Rect(optX, right.y + 120, 204, 48), "2:00", game.settings.duration == 120, Cyan)) game.SetDuration(120);
            if (DrawChoice(new Rect(optX + 212, right.y + 120, 204, 48), "3:00", game.settings.duration == 180, Cyan)) game.SetDuration(180);
            if (DrawChoice(new Rect(optX + 424, right.y + 120, 204, 48), "5:00", game.settings.duration == 300, Cyan)) game.SetDuration(300);

            // dificultad
            Label(new Rect(rowX, right.y + 182, 200, 44), "DIFICULTAD", 20, Muted, true, TextAnchor.MiddleLeft);
            if (DrawChoice(new Rect(optX, right.y + 178, 204, 48), "FACIL", game.settings.difficulty == 0, Pink)) game.SetDifficulty(0);
            if (DrawChoice(new Rect(optX + 212, right.y + 178, 204, 48), "NORMAL", game.settings.difficulty == 1, Pink)) game.SetDifficulty(1);
            if (DrawChoice(new Rect(optX + 424, right.y + 178, 204, 48), "DURO", game.settings.difficulty == 2, Pink)) game.SetDifficulty(2);

            // estadio
            VenueInfo venue = ToloData.Venues[Mathf.Clamp(game.venueIndex, 0, ToloData.Venues.Length - 1)];
            Label(new Rect(rowX, right.y + 240, 200, 44), "ESTADIO", 20, Muted, true, TextAnchor.MiddleLeft);
            if (Btn(new Rect(optX, right.y + 236, 64, 48), "<", PanelLight, TextCol, 26)) game.CycleVenue(-1);
            Panel(new Rect(optX + 72, right.y + 236, 488, 92), PanelLight);
            GUI.DrawTexture(new Rect(optX + 72, right.y + 236, 7, 92), Tex(venue.accent));
            Label(new Rect(optX + 88, right.y + 242, 460, 40), venue.full, 26, venue.accent, true, TextAnchor.MiddleLeft);
            Label(new Rect(optX + 88, right.y + 282, 460, 30), venue.sub, 16, Muted, false, TextAnchor.MiddleLeft);
            if (Btn(new Rect(optX + 568, right.y + 236, 64, 48), ">", PanelLight, TextCol, 26)) game.CycleVenue(1);

            // camara y clima
            int camMode = Mathf.Clamp(game.settings.cameraMode, 0, 3);
            Label(new Rect(rowX, right.y + 346, 200, 44), "CAMARA", 20, Muted, true, TextAnchor.MiddleLeft);
            if (Btn(new Rect(optX, right.y + 342, 250, 44), MenuCamLabels[camMode], PanelLight, TextCol, 20))
                game.CycleCameraSetting();
            Label(new Rect(optX + 262, right.y + 346, 74, 44), "CLIMA", 16, Muted, true, TextAnchor.MiddleLeft);
            if (Btn(new Rect(optX + 326, right.y + 342, 190, 44), game.WeatherLabel(), PanelLight, TextCol, 17))
                game.CycleWeather();

            // resumen
            Panel(new Rect(right.x + 24, right.y + 408, right.width - 48, 188), new Color(0.03f, 0.055f, 0.105f, 0.9f));
            GUI.DrawTexture(new Rect(right.x + 24, right.y + 408, 5, 188), Tex(Gold));
            if (game.settings.cupMode)
            {
                Label(new Rect(right.x + 42, right.y + 420, right.width - 80, 30), "COPA DEL BARRIO · " + game.CupStageName(), 18, Gold, true, TextAnchor.MiddleLeft);
                Label(new Rect(right.x + 42, right.y + 458, right.width - 80, 28), game.matchTeams[0].shortName + " vs " + game.matchTeams[1].shortName + " · ganá para avanzar; si perdés quedás afuera.", 16, TextCol, false, TextAnchor.MiddleLeft);
                Label(new Rect(right.x + 42, right.y + 490, right.width - 80, 28), "3 fechas: cuartos, semifinal y final. En Copa se bloquean equipos y modo.", 16, Muted, false, TextAnchor.MiddleLeft);
                Label(new Rect(right.x + 42, right.y + 520, right.width - 80, 28), "Jugá con tu equipo en el lado A (P1/P3). P2/P4 juegan del lado rival.", 16, Muted, false, TextAnchor.MiddleLeft);
            }
            else
            {
                Label(new Rect(right.x + 42, right.y + 420, right.width - 80, 30), "5 VS 5 SIN REGLAS  ·  8 EQUIPOS  ·  8 ESTADIOS  ·  21 OBJETOS", 18, TextCol, true, TextAnchor.MiddleLeft);
                Label(new Rect(right.x + 42, right.y + 458, right.width - 80, 28), "Trosky el perro roba la pelota, la enfermera revive a los caídos y si empatan se define por penales.", 16, Muted, false, TextAnchor.MiddleLeft);
                Label(new Rect(right.x + 42, right.y + 490, right.width - 80, 28), "P1: teclas de movimiento + ESPACIO tiro / E pase / R pase largo / Q centro-objeto-plancha.", 16, Muted, false, TextAnchor.MiddleLeft);
                Label(new Rect(right.x + 42, right.y + 520, right.width - 80, 28), "Mantén ESPACIO para cargar el disparo y SHIFT para pujar. F cambia de jugador y G suelta el pedo.", 16, Muted, false, TextAnchor.MiddleLeft);
            }
            ToloRecords rec = game.settings != null ? game.settings.records : null;
            if (rec != null)
            {
                Label(new Rect(right.x + 42, right.y + 530, right.width - 80, 20),
                    "RÉCORDS: " + rec.matches + " PARTIDOS · " + rec.wins + " VICTORIAS · " + rec.goals + " GOLES · " + rec.cups + " COPAS · MEJOR RACHA " + rec.bestWinStreak + " · " + rec.MedalCount() + "/7 MEDALLAS · " + rec.AchievementCount() + "/11 LOGROS",
                    12, Gold, false, TextAnchor.MiddleLeft);
                Label(new Rect(right.x + 42, right.y + 550, right.width - 80, 20),
                    "RANGO: " + rec.CareerRank() + " · CARRERA: " + rec.careerAssists + " ASIST · " + rec.careerSaves + " ATAJADAS · " + rec.careerKills + " BAJAS · " + rec.careerCleanSheets + " VALLAS" + (rec.careerPenaltiesWon > 0 ? " · " + rec.careerPenaltiesWon + " PENALES" : ""),
                    12, Cyan, false, TextAnchor.MiddleLeft);
                string histLine = rec.HistoryLine(3);
                if (!string.IsNullOrEmpty(histLine))
                    Label(new Rect(right.x + 42, right.y + 570, right.width - 80, 20), histLine, 11, Muted, false, TextAnchor.MiddleLeft);
            }
            if (game.settings.cupMode && Btn(new Rect(right.x + 550, right.y + 756, 320, 48), "ABANDONAR COPA", new Color(0.5f, 0.15f, 0.17f, 0.95f), TextCol, 18))
            {
                game.AbandonCup();
            }

            // boton jugar
            Color playBg = game.HumanCount() > 0 ? Gold : Color.Lerp(Gold, Color.black, 0.45f);
            if (Btn(new Rect(right.x + 28, right.y + 604, right.width - 56, 104), "JUGAR", playBg, Ink, 48))
            {
                game.audioMgr.Play("ui", 0.6f);
                game.StartMatch();
            }
            Label(new Rect(right.x + 28, right.y + 718, right.width - 56, 26), "ENTER = JUGAR   ·   H = AYUDA   ·   CLIC EN UN JUGADOR PARA UNIRLO", 16, TextCol, true);
            if (Btn(new Rect(right.x + 28, right.y + 756, 168, 48), "AYUDA", PanelLight, TextCol, 18))
                ToggleHelp();
            if (Btn(new Rect(right.x + 204, right.y + 756, 186, 48), "TUTORIAL", PanelLight, TextCol, 18))
            {
                game.StartTutorial();
            }
            if (Btn(new Rect(right.x + 398, right.y + 756, 160, 48), "AJUSTES", PanelLight, TextCol, 18))
            {
                settingsOpen = true;
                settingsPage = 0;
                helpOpen = false;
                showAchievements = false;
                netOpen = false;
                confirmResetRecords = false;
                if (game.audioMgr != null) game.audioMgr.Play("ui", 0.45f);
            }
            if (Btn(new Rect(right.x + 566, right.y + 756, 146, 48), "LOGROS", PanelLight, TextCol, 17))
            {
                showAchievements = !showAchievements;
                if (showAchievements)
                {
                    helpOpen = false;
                    settingsOpen = false;
                }
            }
            if (Btn(new Rect(right.x + 720, right.y + 756, 156, 48), "EN RED", PanelLight, TextCol, 17))
            {
                netOpen = !netOpen;
            }

            Label(new Rect(right.x + 24, right.y + 814, right.width - 48, 22), ToloData.RulesText, 14, Muted, false, TextAnchor.MiddleCenter);

            if (showAchievements) DrawAchievements(new Rect(right.x + 24, right.y + 408, right.width - 48, 170));
        }

        private void DrawNetPanel()
        {
            Panel(new Rect(600, 280, 720, 470), new Color(0.03f, 0.055f, 0.105f, 0.98f));
            Label(new Rect(630, 300, 660, 36), "EN RED · LAN / WIFI", 28, Gold, true, TextAnchor.MiddleLeft);
            Label(new Rect(630, 342, 660, 24), "UDP puerto " + ToloNet.Port + " · mismo WiFi/LAN · hasta 4 jugadores", 15, Muted, false, TextAnchor.MiddleLeft);
            if (game.net == null)
            {
                if (Btn(new Rect(630, 660, 200, 46), "CERRAR", PanelLight, TextCol, 18)) netOpen = false;
                return;
            }
            Label(new Rect(630, 384, 660, 26), game.net.status, 18, Cyan, true, TextAnchor.MiddleLeft);
            if (game.net.mode == "host")
            {
                Label(new Rect(630, 426, 660, 26), "Tu IP: " + game.net.localIp + ":" + ToloNet.Port, 20, Gold, true, TextAnchor.MiddleLeft);
                Label(new Rect(630, 460, 660, 24), "Conectados: " + game.net.peers.Count, 16, TextCol, false, TextAnchor.MiddleLeft);
                for (int i = 0; i < game.net.peers.Count && i < 3; i++)
                    Label(new Rect(630, 488 + i * 24, 660, 22), "P" + (game.net.peers[i].slot + 1) + " · " + game.net.peers[i].name, 15, Muted, false, TextAnchor.MiddleLeft);
                if (Btn(new Rect(630, 560, 420, 58), "JUGAR PARTIDO ONLINE", Gold, Ink, 26))
                {
                    netOpen = false;
                    game.StartNetHostMatch();
                }
                if (Btn(new Rect(1066, 560, 220, 58), "CERRAR SALA", new Color(0.5f, 0.15f, 0.17f, 0.95f), TextCol, 18))
                    game.net.Leave();
            }
            else if (game.net.mode == "client")
            {
                if (Btn(new Rect(630, 560, 320, 58), "SALIR DE LA SALA", new Color(0.5f, 0.15f, 0.17f, 0.95f), TextCol, 20))
                    game.net.Leave();
            }
            else
            {
                Label(new Rect(630, 440, 220, 28), "IP DEL ANFITRION:", 17, Muted, false, TextAnchor.MiddleLeft);
                netIp = GUI.TextField(new Rect(860, 432, 300, 42), netIp, 24);
                if (Btn(new Rect(630, 500, 300, 58), "CREAR SALA (HOST)", new Color(0.12f, 0.42f, 0.28f, 0.98f), TextCol, 22))
                    game.net.StartHost();
                if (Btn(new Rect(950, 500, 280, 58), "UNIRSE", Gold, Ink, 24))
                    game.net.Join(netIp);
            }
            if (Btn(new Rect(630, 660, 200, 46), "CERRAR", PanelLight, TextCol, 18)) netOpen = false;
        }

        private bool DrawChoice(Rect r, string text, bool selected, Color accent)
        {
            Color bg = selected ? accent : PanelLight;
            Color fg = selected ? Ink : TextCol;
            return Btn(r, text, bg, fg, 19);
        }

        private void DrawTeamCard(int side, Rect r)
        {
            TeamInfo tm = game.matchTeams[side];
            Panel(r, PanelLight);
            GUI.DrawTexture(new Rect(r.x, r.y, r.width, 8), Tex(tm.color));
            GUI.DrawTexture(new Rect(r.x, r.y + 8, 8, r.height - 8), Tex(tm.accent));
            Label(new Rect(r.x + 18, r.y + 14, 26, 30), side == 0 ? "A" : "B", 22, tm.accent, true, TextAnchor.MiddleLeft);
            Label(new Rect(r.x + 44, r.y + 12, 250, 36), tm.shortName, 27, tm.color, true, TextAnchor.MiddleLeft);
            Label(new Rect(r.x + 44, r.y + 46, 300, 24), tm.name, 14, Muted, false, TextAnchor.MiddleLeft);

            if (Btn(new Rect(r.x + r.width - 100, r.y + 16, 38, 38), "<", PanelCol, TextCol, 20))
                game.CycleTeamPreset(side, -1);
            if (Btn(new Rect(r.x + r.width - 54, r.y + 16, 38, 38), ">", PanelCol, TextCol, 20))
                game.CycleTeamPreset(side, 1);

            bool hasHuman = false;
            for (int slot = side; slot < 4; slot += 2) if (game.input.joined[slot]) hasHuman = true;
            Label(new Rect(r.x + 44, r.y + 74, 300, 22), hasHuman ? "EQUIPO CONTROLADO POR JUGADOR LOCAL" : "EQUIPO DE LA IA", 13, hasHuman ? Green : Muted, true, TextAnchor.MiddleLeft);

            for (int i = 0; i < tm.roster.Length; i++)
            {
                PlayerInfo p = tm.roster[i];
                float y = r.y + 108 + i * 42;
                Color dot = p.gk ? Cyan : tm.accent;
                GUI.DrawTexture(new Rect(r.x + 18, y + 10, 8, 8), Tex(dot));
                Label(new Rect(r.x + 34, y, 250, 26), p.name, 16, TextCol, true, TextAnchor.MiddleLeft);
                Label(new Rect(r.x + 230, y, r.width - 248, 26), p.tag, 13, p.gk ? Cyan : Muted, false, TextAnchor.MiddleRight);
            }
            bool locked = game.settings.cupMode;
            int crest = game.TeamCrest(side);
            Label(new Rect(r.x + r.width - 205, r.y + 48, 34, 28), CrestSymbols[Mathf.Clamp(crest, 0, CrestSymbols.Length - 1)], 21, tm.accent, true);
            if (!locked)
            {
                if (Btn(new Rect(r.x + 10, r.y + 316, 122, 26), "COLOR ▸", PanelCol, TextCol, 12))
                    game.CycleTeamColor(side, false);
                if (Btn(new Rect(r.x + 140, r.y + 316, 122, 26), "ACENTO ▸", PanelCol, TextCol, 12))
                    game.CycleTeamColor(side, true);
                if (Btn(new Rect(r.x + 270, r.y + 316, 126, 26), "ESCUDO ▸", PanelCol, TextCol, 12))
                    game.CycleTeamCrest(side);
            }
            else
            {
                Label(new Rect(r.x + 16, r.y + 316, r.width - 32, 26), "COLORES Y ESCUDO BLOQUEADOS EN COPA", 11, Muted, false, TextAnchor.MiddleLeft);
            }
        }

        private void OpenTeamNames()
        {
            teamNamesOpen = true;
            helpOpen = false;
            settingsOpen = false;
            showAchievements = false;
            netOpen = false;
            editShortA = string.IsNullOrEmpty(game.settings.teamAShort) ? game.matchTeams[0].shortName : game.settings.teamAShort;
            editNameA = string.IsNullOrEmpty(game.settings.teamAName) ? game.matchTeams[0].name : game.settings.teamAName;
            editShortB = string.IsNullOrEmpty(game.settings.teamBShort) ? game.matchTeams[1].shortName : game.settings.teamBShort;
            editNameB = string.IsNullOrEmpty(game.settings.teamBName) ? game.matchTeams[1].name : game.settings.teamBName;
            if (game.audioMgr != null) game.audioMgr.Play("ui", 0.45f);
        }

        private void DrawTeamNames()
        {
            GUI.DrawTexture(new Rect(0, 0, 1920, 1080), Tex(new Color(0.015f, 0.025f, 0.055f, 0.92f)));
            Rect r = new Rect(430, 170, 1060, 700);
            Panel(r, new Color(0.04f, 0.07f, 0.13f, 0.98f));
            GUI.DrawTexture(new Rect(r.x, r.y, r.width, 6), Tex(Cyan));
            Label(new Rect(r.x, r.y + 20, r.width, 54), "NOMBRES DE EQUIPOS", 44, Gold, true);
            Label(new Rect(r.x, r.y + 78, r.width, 28), "SIGLA HASTA 6 CARACTERES · NOMBRE HASTA 22 · SE GUARDA EN ESTE DISPOSITIVO", 15, Muted, false);

            for (int side = 0; side < 2; side++)
            {
                TeamInfo tm = game.matchTeams[side];
                float x = r.x + 50 + side * 500;
                float w = 460;
                Panel(new Rect(x, r.y + 128, w, 310), PanelLight);
                GUI.DrawTexture(new Rect(x, r.y + 128, 6, 310), Tex(tm.color));
                Label(new Rect(x + 18, r.y + 138, w - 36, 32), "EQUIPO " + (side == 0 ? "A" : "B"), 22, side == 0 ? Gold : Cyan, true, TextAnchor.MiddleLeft);
                Label(new Rect(x + 18, r.y + 186, w - 36, 24), "SIGLA (MAX 6)", 15, Muted, false, TextAnchor.MiddleLeft);
                if (side == 0) editShortA = GUI.TextField(new Rect(x + 18, r.y + 212, w - 36, 46), editShortA, 24);
                else editShortB = GUI.TextField(new Rect(x + 18, r.y + 212, w - 36, 46), editShortB, 24);
                Label(new Rect(x + 18, r.y + 272, w - 36, 24), "NOMBRE (MAX 22)", 15, Muted, false, TextAnchor.MiddleLeft);
                if (side == 0) editNameA = GUI.TextField(new Rect(x + 18, r.y + 298, w - 36, 46), editNameA, 22);
                else editNameB = GUI.TextField(new Rect(x + 18, r.y + 298, w - 36, 46), editNameB, 22);
                string sh = (side == 0 ? editShortA : editShortB).Trim();
                string nm = (side == 0 ? editNameA : editNameB).Trim();
                string preview = "VISTA: " + (string.IsNullOrEmpty(sh) ? tm.shortName : sh) + " · " + (string.IsNullOrEmpty(nm) ? tm.name : nm);
                Label(new Rect(x + 18, r.y + 364, w - 36, 52), preview, 16, TextCol, true, TextAnchor.MiddleLeft, true);
            }

            if (Btn(new Rect(r.x + 60, r.y + 476, 320, 58), "APLICAR NOMBRES", Gold, Ink, 24))
            {
                game.SetTeamNames(0, editNameA, editShortA);
                game.SetTeamNames(1, editNameB, editShortB);
                teamNamesOpen = false;
                if (game.audioMgr != null) game.audioMgr.Play("ui", 0.45f);
            }
            if (Btn(new Rect(r.x + 400, r.y + 476, 280, 58), "RESTABLECER", PanelLight, TextCol, 22))
            {
                game.ResetTeamNames();
                editShortA = game.matchTeams[0].shortName;
                editNameA = game.matchTeams[0].name;
                editShortB = game.matchTeams[1].shortName;
                editNameB = game.matchTeams[1].name;
            }
            if (Btn(new Rect(r.x + 700, r.y + 476, 300, 58), "CERRAR (ESC)", PanelLight, TextCol, 22))
            {
                teamNamesOpen = false;
                if (game.audioMgr != null) game.audioMgr.Play("ui", 0.45f);
            }
            Label(new Rect(r.x + 50, r.y + 574, r.width - 100, 28), "Si dejás un campo vacío, ese equipo usa el nombre original de su plantilla.", 16, Muted, false, TextAnchor.MiddleLeft);
            Label(new Rect(r.x + 50, r.y + 608, r.width - 100, 28), "Los nombres personalizados se mantienen al cambiar colores o escudos; al cambiar de equipo vuelven al original.", 15, Muted, false, TextAnchor.MiddleLeft);
        }

        private void DrawAchievements(Rect r)
        {
            Panel(r, new Color(0.02f, 0.035f, 0.07f, 0.97f));
            GUI.DrawTexture(new Rect(r.x, r.y, r.width, 3), Tex(Gold));
            ToloRecords rec = game.settings != null ? game.settings.records : null;
            int total = ToloData.AchievementNames != null ? ToloData.AchievementNames.Length : 0;
            int have = rec != null ? rec.AchievementCount() : 0;
            Label(new Rect(r.x + 14, r.y + 4, 420, 24), "LOGROS DEL BARRIO · " + have + "/" + total + " · ESTADIOS " + (rec != null ? rec.VenueCount() : 0) + "/8", 15, Gold, true, TextAnchor.MiddleLeft);
            if (total == 0) return;
            for (int i = 0; i < total; i++)
            {
                bool got = rec != null && rec.achievements != null &&
                           i < rec.achievements.Length && rec.achievements[i];
                string desc = ToloData.AchievementDescs != null && i < ToloData.AchievementDescs.Length
                    ? ToloData.AchievementDescs[i] : "";
                float x = r.x + 14 + (i % 2) * (r.width * 0.5f);
                float y = r.y + 30 + (i / 2) * 22;
                string line = (got ? "★ " : "· ") + ToloData.AchievementNames[i] + (desc.Length > 0 ? " · " + desc : "");
                Label(new Rect(x, y, r.width * 0.48f, 22), line, 12, got ? Gold : Muted, got, TextAnchor.MiddleLeft);
            }
        }

        // ------------------------------------------------------------
        //  HUD DE PARTIDO
        // ------------------------------------------------------------
        private void DrawPracticeHud()
        {
            ToloChallenge ch = game.challenge;
            if (game.gameMode != "practica" || ch == null) { practiceRef = null; return; }
            int progInt = Mathf.FloorToInt(Mathf.Min(ch.progress, ch.target));
            int timeInt = Mathf.CeilToInt(Mathf.Max(0f, ch.timeLeft));
            if (practiceRef != ch || practiceProgInt != progInt || practiceTimeInt != timeInt || practiceDoneFlag != ch.done)
            {
                practiceRef = ch;
                practiceProgInt = progInt;
                practiceTimeInt = timeInt;
                practiceDoneFlag = ch.done;
                practiceProgTxt = progInt + "/" + Mathf.RoundToInt(ch.target);
                practiceTimeTxt = ch.done ? (ch.won ? "✔ LISTO" : "✖ TIEMPO") : timeInt + "s";
                practiceStatusTxt = ch.done ? (ch.won ? "MEDALLA " + (ch.medal ?? "ORO") : "FALLÓ · REINTENTÁ") : "RETO EN CURSO";
            }
            if (practiceIndexShown != game.challengeIndex || practiceTitleTxt.Length == 0)
            {
                practiceIndexShown = game.challengeIndex;
                practiceTitleTxt = "🎯 " + ch.title;
                practiceDescTxt = ch.desc;
            }
            Rect r = new Rect(24, 24, 440, 178);
            Panel(r, new Color(0.03f, 0.055f, 0.11f, 0.9f));
            GUI.DrawTexture(new Rect(r.x, r.y, 6, r.height), Tex(ch.done ? (ch.won ? Green : Red) : Gold));
            Label(new Rect(r.x + 18, r.y + 8, 300, 28), practiceTitleTxt, 19, Gold, true, TextAnchor.MiddleLeft);
            Label(new Rect(r.x + 320, r.y + 8, 106, 28), practiceTimeTxt, 19, ch.timeLeft < 10f && !ch.done ? Red : TextCol, true, TextAnchor.MiddleRight);
            Label(new Rect(r.x + 18, r.y + 40, 404, 24), practiceDescTxt, 15, TextCol, false, TextAnchor.MiddleLeft);
            Panel(new Rect(r.x + 18, r.y + 72, 300, 16), new Color(0.12f, 0.15f, 0.22f, 1f));
            float ratio = ch.target > 0.01f ? Mathf.Clamp01(ch.progress / ch.target) : 0f;
            if (ratio > 0f) GUI.DrawTexture(new Rect(r.x + 18, r.y + 72, 300 * ratio, 16), Tex(ch.done ? Green : Cyan));
            Label(new Rect(r.x + 326, r.y + 68, 100, 24), practiceProgTxt, 16, TextCol, true, TextAnchor.MiddleLeft);
            Label(new Rect(r.x + 18, r.y + 96, 404, 24), practiceStatusTxt, 14, Muted, false, TextAnchor.MiddleLeft);
            if (Btn(new Rect(r.x + 18, r.y + 132, 194, 34), "‹ RETO ANTERIOR", PanelCol, TextCol, 13))
                game.ChangePracticeChallenge(-1);
            if (Btn(new Rect(r.x + 228, r.y + 132, 194, 34), "SIGUIENTE RETO ›", PanelCol, TextCol, 13))
                game.ChangePracticeChallenge(1);
        }

        private void DrawHud()
        {
            string st = game.state;
            if (st == ToloGame.StateMenu) return;

            // marcador arriba al centro (textos cacheados hasta que cambian)
            bool inPenalty = game.penalty != null;
            int s0 = inPenalty ? game.penalty.scored[0] : game.score[0];
            int s1 = inPenalty ? game.penalty.scored[1] : game.score[1];
            if (s0 != hudS0 || s1 != hudS1 || inPenalty != hudPenalty)
            {
                hudS0 = s0;
                hudS1 = s1;
                hudPenalty = inPenalty;
                hudScoreText = s0 + " - " + s1;
            }
            int clockKey = inPenalty ? -1 : (game.gameMode == "practica" ? -2 : Mathf.CeilToInt(game.matchTime));
            if (clockKey != hudClockKey)
            {
                hudClockKey = clockKey;
                hudClockText = inPenalty ? "PENALES" : (game.gameMode == "practica" ? "PRACTICA" : game.FormatTime(game.matchTime));
            }
            Rect sb = new Rect(660, 20, 600, 112);
            Panel(sb, new Color(0.03f, 0.055f, 0.11f, 0.92f));
            TeamInfo t0 = game.matchTeams[0];
            TeamInfo t1 = game.matchTeams[1];
            GUI.DrawTexture(new Rect(sb.x, sb.y, 9, sb.height), Tex(t0.color));
            GUI.DrawTexture(new Rect(sb.x + sb.width - 9, sb.y, 9, sb.height), Tex(t1.color));
            GUI.DrawTexture(new Rect(sb.x, sb.y, sb.width, 3), Tex(Gold));
            Label(new Rect(sb.x + 16, sb.y + 10, 190, 36), t0.shortName, 22, t0.color, true, TextAnchor.MiddleLeft);
            Label(new Rect(sb.x + sb.width - 206, sb.y + 10, 190, 36), t1.shortName, 22, t1.color, true, TextAnchor.MiddleRight);
            Label(new Rect(sb.x + 160, sb.y + 2, sb.width - 320, 62), hudScoreText, 54, TextCol, true);
            Label(new Rect(sb.x + 160, sb.y + 66, sb.width - 320, 32), hudClockText, 24, Gold, true);
            if (game.gameMode != hudModeKey)
            {
                hudModeKey = game.gameMode;
                hudModeText = hudModeKey == "practica" ? "PRACTICA LIBRE" : (hudModeKey == "penales" ? "PENALES" : (hudModeKey == "copa" ? "COPA DEL BARRIO" : "AMISTOSO"));
            }
            if (game.settings.difficulty != hudDiffLevel)
            {
                hudDiffLevel = game.settings.difficulty;
                hudDiffText = "DIF. " + game.DifficultyName();
            }
            Label(new Rect(sb.x + 16, sb.y + 74, 140, 24), hudModeText, 13, Muted, true, TextAnchor.MiddleLeft);
            Label(new Rect(sb.x + sb.width - 156, sb.y + 74, 140, 24), hudDiffText, 13, Muted, true, TextAnchor.MiddleRight);

            // Racha de equipo (x1..x3) debajo del marcador
            int momTeam = game.momentumTeam;
            int momChain = Mathf.Clamp(game.momentumChain, 0, 3);
            bool momOn = game.momentumTimer > 0f && momTeam >= 0 && momTeam < 2 && momChain > 0 &&
                game.state != ToloGame.StateEnded && game.gameMode != "penales";
            int momTenths = momOn ? Mathf.CeilToInt(game.momentumTimer * 10f) : 0;
            int momKey = momOn ? (((momTeam + 1) * 10 + momChain) * 1000) + momTenths : -1;
            if (momKey != hudMomentumKey)
            {
                hudMomentumKey = momKey;
                if (momOn)
                {
                    hudMomentumText = "🔥 EN RACHA x" + momChain + " · " + game.matchTeams[momTeam].name + " · " + (momTenths / 10f).ToString("0.0") + "s";
                    hudMomentumColor = game.matchTeams[momTeam].color;
                }
                else hudMomentumText = "";
            }
            if (momOn && !string.IsNullOrEmpty(hudMomentumText))
            {
                Rect mr = new Rect(700, 138, 520, 34);
                Panel(mr, new Color(0.03f, 0.055f, 0.11f, 0.9f));
                GUI.DrawTexture(new Rect(mr.x, mr.y, 6, mr.height), Tex(hudMomentumColor));
                Label(mr, hudMomentumText, 18, hudMomentumColor, true, TextAnchor.MiddleCenter);
            }

            // etiqueta de camara arriba derecha
            int camMode = Mathf.Clamp(game.settings.cameraMode, 0, 3);
            if (camMode != hudCamMode)
            {
                hudCamMode = camMode;
                hudCamText = "CAMARA: " + CamNames[camMode] + "  [C]";
            }
            Panel(new Rect(1690, 26, 202, 40), new Color(0.03f, 0.055f, 0.11f, 0.85f));
            Label(new Rect(1690, 26, 202, 40), hudCamText, 14, Muted, true);
            if (st == ToloGame.StatePlay || st == ToloGame.StatePaused)
            {
                Panel(new Rect(1690, 72, 202, 36), new Color(0.03f, 0.055f, 0.11f, 0.85f));
                Label(new Rect(1690, 72, 202, 36), "[ESC] PAUSA  ·  [F] CAMBIAR", 13, Muted, true);
            }
            DrawPracticeHud();
            if (st == ToloGame.StatePlay || st == ToloGame.StateCountdown) DrawRadar();

            // paneles de jugadores humanos abajo izquierda
            DrawHumanPanels();

            // ayudas de controles abajo derecha
            DrawControlHint();

            if (st == ToloGame.StateReplay)
            {
                Panel(new Rect(720, 180, 480, 130), new Color(0.03f, 0.05f, 0.1f, 0.9f));
                GUI.DrawTexture(new Rect(720, 180, 480, 5), Tex(Cyan));
                Label(new Rect(720, 194, 480, 64), "⏪ REPLAY", 50, Cyan, true);
                Label(new Rect(720, 256, 480, 32), "ULTIMOS SEGUNDOS", 18, Gold, true);
            }
            if (st == ToloGame.StatePlay || st == ToloGame.StateCountdown)
            {
                if (game.settings.showBanners && game.voiceMgr != null && game.voiceMgr.bannerTimer > 0f && !string.IsNullOrEmpty(game.voiceMgr.banner))
                {
                    DrawBanner(game.voiceMgr.banner, game.voiceMgr.bannerSub, false);
                }
                if (st == ToloGame.StateCountdown)
                {
                    int n = Mathf.CeilToInt(game.countdown);
                    if (n < 1) n = 1;
                    Panel(new Rect(760, 380, 400, 300), new Color(0.02f, 0.035f, 0.07f, 0.72f));
                    Label(new Rect(760, 396, 400, 46), "¡PREPARADOS!", 31, Cyan, true);
                    Label(new Rect(760, 440, 400, 210), n.ToString(), 170, Gold, true);
                }
            }
            else if (st == ToloGame.StateGoal && game.settings.showBanners)
            {
                Panel(new Rect(410, 210, 1100, 250), new Color(0.03f, 0.05f, 0.1f, 0.86f));
                GUI.DrawTexture(new Rect(410, 210, 1100, 6), Tex(Gold));
                GUI.DrawTexture(new Rect(410, 454, 1100, 6), Tex(Gold));
                string banner = game.voiceMgr != null && !string.IsNullOrEmpty(game.voiceMgr.banner) ? game.voiceMgr.banner : "¡GOOOL!";
                string sub = game.voiceMgr != null ? game.voiceMgr.bannerSub : "";
                Label(new Rect(440, 232, 1040, 110), banner, 52, Gold, true, TextAnchor.MiddleCenter, true);
                Label(new Rect(440, 350, 1040, 60), sub, 30, TextCol, true, TextAnchor.MiddleCenter, true);
                string teamName = game.goalTeam >= 0 && game.goalTeam < 2 ? game.matchTeams[game.goalTeam].name : "";
                Color teamCol = game.goalTeam >= 0 && game.goalTeam < 2 ? game.matchTeams[game.goalTeam].color : Gold;
                Label(new Rect(440, 410, 1040, 38), teamName + "  ·  " + s0 + " - " + s1, 22, teamCol, true);
            }

            if (st != ToloGame.StateEnded && game.settings.subtitles && game.voiceMgr != null && game.voiceMgr.subtitleTimer > 0f && !string.IsNullOrEmpty(game.voiceMgr.subtitle)
                && !(game.voiceMgr.banner == game.voiceMgr.subtitle))
            {
                Panel(new Rect(510, 1016, 900, 44), new Color(0.02f, 0.03f, 0.06f, 0.8f));
                Label(new Rect(520, 1018, 880, 40), game.voiceMgr.subtitle, 22, TextCol, false, TextAnchor.MiddleCenter, true);
            }
            if (game.tutorial != null) DrawTutorial();
        }

        // Radar 2D compacto (paridad web): cancha, 10 jugadores, vivos y pelota.
        private void DrawRadar()
        {
            if (game == null || game.players == null) return;
            Rect r = new Rect(24f, 24f, 204f, 160f);
            Panel(r, new Color(0.03f, 0.055f, 0.11f, 0.82f));
            GUI.DrawTexture(new Rect(r.x, r.y, r.width, 3f), Tex(Cyan));
            Label(new Rect(r.x + 10f, r.y + 6f, 140f, 18f), "RADAR", 12, Muted, true, TextAnchor.MiddleLeft);
            Rect f = new Rect(r.x + 12f, r.y + 28f, 180f, 122f);
            Panel(f, new Color(0.045f, 0.085f, 0.07f, 0.9f));
            Color guide = new Color(1f, 1f, 1f, 0.16f);
            GUI.DrawTexture(new Rect(f.x, f.y + f.height * 0.5f, f.width, 1f), Tex(guide));
            GUI.DrawTexture(new Rect(f.x + f.width * 0.5f, f.y, 1f, f.height), Tex(guide));
            Color box = new Color(1f, 1f, 1f, 0.22f);
            GUI.DrawTexture(new Rect(f.x, f.y + f.height * 0.32f, 10f, f.height * 0.36f), Tex(box));
            GUI.DrawTexture(new Rect(f.x + f.width - 10f, f.y + f.height * 0.32f, 10f, f.height * 0.36f), Tex(box));
            float halfL = ToloData.HalfL, halfW = ToloData.HalfW;
            for (int i = 0; i < game.players.Count; i++)
            {
                ToloPlayer p = game.players[i];
                if (p == null) continue;
                float nx = Mathf.Clamp01((p.pos.x + halfL) / (halfL * 2f));
                float ny = Mathf.Clamp01((p.pos.z + halfW) / (halfW * 2f));
                float px = f.x + nx * f.width, py = f.y + (1f - ny) * f.height;
                if (p.humanSlot >= 0 && !p.dead)
                {
                    GUI.DrawTexture(new Rect(px - 4f, py - 4f, 8f, 8f), Tex(Color.white));
                    GUI.DrawTexture(new Rect(px - 2.5f, py - 2.5f, 5f, 5f), Tex(SlotCols[Mathf.Clamp(p.humanSlot, 0, 3)]));
                }
                else
                {
                    Color c = p.dead ? new Color(0.35f, 0.38f, 0.42f, 0.75f) : p.team.color;
                    GUI.DrawTexture(new Rect(px - 2.5f, py - 2.5f, 5f, 5f), Tex(c));
                }
            }
            if (game.ball != null)
            {
                float bx = Mathf.Clamp01((game.ball.pos.x + halfL) / (halfL * 2f));
                float bz = Mathf.Clamp01((game.ball.pos.z + halfW) / (halfW * 2f));
                GUI.DrawTexture(new Rect(f.x + bx * f.width - 3f, f.y + (1f - bz) * f.height - 3f, 6f, 6f), Tex(Gold));
            }
        }

        private void DrawTutorial()
        {
            ToloTutorial tut = game.tutorial;
            int step = Mathf.Clamp(tut.step, 0, ToloGame.TutorialIds.Length - 1);
            Rect r = new Rect(30, 30, 560, 196);
            Panel(r, new Color(0.03f, 0.05f, 0.1f, 0.94f));
            GUI.DrawTexture(new Rect(r.x, r.y, r.width, 5), Tex(Gold));
            Label(new Rect(r.x + 20, r.y + 12, r.width - 40, 24), "TUTORIAL INTERACTIVO", 15, Cyan, true, TextAnchor.MiddleLeft);
            string title = (step + 1) + "/" + ToloGame.TutorialIds.Length + " · " + ToloGame.TutorialTitles[step];
            Label(new Rect(r.x + 20, r.y + 38, r.width - 40, 34), title, 26, Gold, true, TextAnchor.MiddleLeft);
            Label(new Rect(r.x + 20, r.y + 74, r.width - 40, 52), ToloGame.TutorialDescs[step], 18, TextCol, false, TextAnchor.UpperLeft, true);
            float stepPct = step == 0 ? Mathf.Clamp01(tut.move / 2.5f) : 1f;
            float pct = ((step + stepPct) / ToloGame.TutorialIds.Length);
            Bar(new Rect(r.x + 20, r.y + 132, r.width - 40, 10), pct, Gold, new Color(0.14f, 0.17f, 0.24f, 1f));
            if (Btn(new Rect(r.x + 20, r.y + 150, r.width - 40, 34), "SALTAR TUTORIAL  ▶", new Color(0.11f, 0.16f, 0.27f, 0.98f), TextCol, 15))
            {
                game.StopTutorial();
            }
        }

        private void DrawBanner(string text, string sub, bool big)
        {
            Rect r = new Rect(430, 148, 1060, 112);
            Panel(r, new Color(0.03f, 0.05f, 0.1f, 0.82f));
            GUI.DrawTexture(new Rect(r.x, r.y, 6, r.height), Tex(Gold));
            GUI.DrawTexture(new Rect(r.x + r.width - 6, r.y, 6, r.height), Tex(Cyan));
            Label(new Rect(r.x + 20, r.y + 8, r.width - 40, 54), text, 34, Gold, true, TextAnchor.MiddleCenter, true);
            Label(new Rect(r.x + 20, r.y + 64, r.width - 40, 38), sub, 21, TextCol, false, TextAnchor.MiddleCenter, true);
        }

        private void DrawHumanPanels()
        {
            float y = 806f;
            for (int slot = 0; slot < 4; slot++)
            {
                if (!game.input.joined[slot]) continue;
                ToloPlayer p = game.controlled[slot];
                Rect r = new Rect(24, y, 380, 78);
                Panel(r, new Color(0.03f, 0.055f, 0.105f, 0.9f));
                GUI.DrawTexture(new Rect(r.x, r.y, 7, r.height), Tex(SlotCols[slot]));
                if (p == null)
                {
                    if (hudPlayerRefs[slot] != null)
                    {
                        hudPlayerRefs[slot] = null;
                        hudPlayerTitles[slot] = "P" + (slot + 1);
                    }
                    if (hudPlayerTitles[slot] == null) hudPlayerTitles[slot] = "P" + (slot + 1);
                    Label(new Rect(r.x + 16, r.y + 8, 240, 30), hudPlayerTitles[slot], 22, SlotCols[slot], true, TextAnchor.MiddleLeft);
                    Label(new Rect(r.x + 16, r.y + 38, 340, 26), "SIN JUGADOR", 14, Muted, false, TextAnchor.MiddleLeft);
                }
                else
                {
                    if (hudPlayerRefs[slot] != p)
                    {
                        hudPlayerRefs[slot] = p;
                        hudPlayerTitles[slot] = "P" + (slot + 1) + " · " + p.name;
                    }
                    Label(new Rect(r.x + 16, r.y + 4, 250, 28), hudPlayerTitles[slot], 18, SlotCols[slot], true, TextAnchor.MiddleLeft);
                    Label(new Rect(r.x + 16, r.y + 2, r.width - 30, 26), p.team.shortName, 12, Muted, false, TextAnchor.MiddleRight);
                    Bar(new Rect(r.x + 16, r.y + 36, 210, 14), p.maxHp > 0f ? p.hp / p.maxHp : 0f,
                        p.hp / p.maxHp > 0.5f ? Green : (p.hp / p.maxHp > 0.25f ? Gold : Red), new Color(0.14f, 0.17f, 0.24f, 1f));
                    Bar(new Rect(r.x + 16, r.y + 54, 210, 10), p.stamina / 100f, Cyan, new Color(0.14f, 0.17f, 0.24f, 1f));
                    Color itemCol = Muted;
                    if (!string.IsNullOrEmpty(p.itemId))
                    {
                        ItemInfo def = ToloData.Item(p.itemId);
                        itemCol = def.color;
                        if (hudItemKeys[slot] != p.itemId || hudItemUses[slot] != p.itemUses)
                        {
                            hudItemKeys[slot] = p.itemId;
                            hudItemUses[slot] = p.itemUses;
                            hudItemTexts[slot] = def.upperName + " x" + p.itemUses;
                        }
                    }
                    else if (hudItemKeys[slot] != null)
                    {
                        hudItemKeys[slot] = null;
                        hudItemUses[slot] = 0;
                        hudItemTexts[slot] = "SIN OBJETO";
                    }
                    Panel(new Rect(r.x + 238, r.y + 34, 132, 34), new Color(0.06f, 0.1f, 0.17f, 0.95f));
                    GUI.DrawTexture(new Rect(r.x + 238, r.y + 34, 4, 34), Tex(itemCol));
                    Label(new Rect(r.x + 246, r.y + 34, 120, 34), hudItemTexts[slot], 12, itemCol, true);
                    Label(new Rect(r.x + 238, r.y + 8, 132, 22), p.dead ? "CAIDO" : (p.stunTimer > 0f ? "ATURDIDO" : (p.cover ? "CUBIERTO" : "")),
                        13, p.dead ? Red : Gold, true);
                }
                y -= 84f;
            }
        }

        private void DrawControlHint()
        {
            Rect r = new Rect(1520, 890, 376, 156);
            Panel(r, new Color(0.03f, 0.05f, 0.1f, 0.82f));
            Label(new Rect(r.x + 12, r.y + 6, r.width - 24, 24), "CONTROLES P1 (WASD)", 15, Gold, true, TextAnchor.MiddleLeft);
            Label(new Rect(r.x + 12, r.y + 32, r.width - 24, 22), "ESPACIO (mantener): tiro cargado / cabezazo", 13, TextCol, false, TextAnchor.MiddleLeft);
            Label(new Rect(r.x + 12, r.y + 54, r.width - 24, 22), "E pase corto  ·  R pase largo  ·  Q centro", 13, TextCol, false, TextAnchor.MiddleLeft);
            Label(new Rect(r.x + 12, r.y + 76, r.width - 24, 22), "Q sin pelota: objeto / plancha (mantener)", 13, TextCol, false, TextAnchor.MiddleLeft);
            Label(new Rect(r.x + 12, r.y + 98, r.width - 24, 22), "SHIFT sprint  ·  F cambiar  ·  G pedo", 13, TextCol, false, TextAnchor.MiddleLeft);
            Label(new Rect(r.x + 12, r.y + 124, r.width - 24, 22), "P2 FLECHAS · P3 IJKL · P4 NUMPAD", 12, Muted, true, TextAnchor.MiddleLeft);
        }

        // ------------------------------------------------------------
        //  PAUSA / PENALES / FIN
        // ------------------------------------------------------------
        private void DrawPause()
        {
            GUI.DrawTexture(new Rect(0, 0, 1920, 1080), Tex(new Color(0.02f, 0.03f, 0.06f, 0.68f)));
            Rect r = new Rect(610, 270, 700, 540);
            Panel(r, PanelCol);
            GUI.DrawTexture(new Rect(r.x, r.y, r.width, 6), Tex(Gold));
            Label(new Rect(r.x, r.y + 26, r.width, 80), "PAUSA", 64, Gold, true);
            int key = game.score[0] * 100000 + game.score[1] * 1000 + Mathf.CeilToInt(game.matchTime) + (int)(game.possessionSeconds[0] * 10f) * 1000000;
            if (key != pauseCacheKey)
            {
                pauseCacheKey = key;
                pauseScoreLine = game.matchTeams[0].name + "  " + game.score[0] + " - " + game.score[1] + "  " + game.matchTeams[1].name;
                pauseTimeLine = "Tiempo restante: " + game.FormatTime(game.matchTime);
                int shots0 = 0, shots1 = 0, saves0 = 0, saves1 = 0;
                ToloPlayer mvp = null;
                float bestScore = -999f;
                for (int i = 0; i < game.players.Count; i++)
                {
                    ToloPlayer pl = game.players[i];
                    if (pl == null) continue;
                    if (pl.teamId == 0) { shots0 += pl.shots; saves0 += pl.saves; }
                    else { shots1 += pl.shots; saves1 += pl.saves; }
                    float sc = pl.goals * 4f + pl.assists * 3f + pl.saves * 3f + pl.kills * 2f + pl.hits * 0.35f - pl.deaths * 0.5f;
                    if (sc > bestScore) { bestScore = sc; mvp = pl; }
                }
                float p0 = game.possessionSeconds[0], p1 = game.possessionSeconds[1];
                int pct0 = p0 + p1 > 0.01f ? Mathf.RoundToInt(p0 / (p0 + p1) * 100f) : 50;
                pauseStatsLine = "POSESIÓN " + pct0 + "% - " + (100 - pct0) + "%   ·   TIROS " + shots0 + " - " + shots1 + "   ·   ATAJADAS " + saves0 + " - " + saves1;
                pauseMvpLine = mvp != null ? "★ FIGURA: " + mvp.name + "  ·  " + mvp.goals + " G · " + mvp.assists + " A · " + mvp.saves + " ATAJADAS" : "";
            }
            Label(new Rect(r.x + 30, r.y + 112, r.width - 60, 30), pauseScoreLine, 20, TextCol, true);
            Label(new Rect(r.x + 30, r.y + 148, r.width - 60, 28), pauseTimeLine, 18, Muted, true);
            Label(new Rect(r.x + 30, r.y + 184, r.width - 60, 24), pauseStatsLine, 15, Cyan, true);
            Label(new Rect(r.x + 30, r.y + 212, r.width - 60, 24), pauseMvpLine, 15, Gold, true);
            if (Btn(new Rect(r.x + 90, r.y + 270, 520, 70), "REANUDAR", Gold, Ink, 32))
                game.TogglePause();
            if (Btn(new Rect(r.x + 90, r.y + 370, 250, 56), "SALIR AL MENU", PanelLight, TextCol, 20))
                game.ToMenu();
            if (Btn(new Rect(r.x + 360, r.y + 370, 250, 56), "AJUSTES", PanelLight, TextCol, 22))
            {
                settingsOpen = true;
                settingsPage = 0;
                confirmResetRecords = false;
                if (game.audioMgr != null) game.audioMgr.Play("ui", 0.45f);
            }
            Label(new Rect(r.x, r.y + 362, r.width, 30), "ESC = REANUDAR", 15, Muted, true);
        }

        private void DrawPenaltyHud()
        {
            ToloPenalty pn = game.penalty;
            if (pn == null) return;
            Rect r = new Rect(500, 760, 920, 280);
            Panel(r, new Color(0.03f, 0.05f, 0.1f, 0.94f));
            GUI.DrawTexture(new Rect(r.x, r.y, r.width, 5), Tex(Gold));
            int humanSlot = -1;
            for (int slot = 0; slot < 4; slot++)
                if (game.input.joined[slot] && slot % 2 == pn.turn) { humanSlot = slot; break; }
            if (pn.turn != penCacheTurn || pn.sudden != penCacheSudden || pn.kicker != penCacheKicker ||
                pn.keeper != penCacheKeeper || humanSlot != penCacheHuman)
            {
                penCacheTurn = pn.turn;
                penCacheSudden = pn.sudden;
                penCacheKicker = pn.kicker;
                penCacheKeeper = pn.keeper;
                penCacheHuman = humanSlot;
                penHeader = pn.sudden ? "TANDA DE PENALES  ·  MUERTE SUBITA" : "TANDA DE PENALES";
                TeamInfo tm = game.matchTeams[pn.turn];
                string kickerName = pn.kicker != null ? pn.kicker.name : "ALGUIEN";
                penTurnLine = "TURNO DE " + tm.name + "  ·  PATEA: " + kickerName;
                penKeeperLine = pn.keeper != null ? "ARQUERO: " + pn.keeper.name : "";
                penHelp = humanSlot >= 0
                    ? "A/D o FLECHAS: APUNTAR  ·  MANTENER " + KeyName(ToloInput.ActiveMaps[Mathf.Clamp(humanSlot, 0, ToloInput.ActiveMaps.Length - 1)].shoot) + ": CARGAR Y SOLTAR PARA PATEAR"
                    : "PATEA LA IA...";
            }
            if (pn.scored[0] != penScoreShown0) { penScoreShown0 = pn.scored[0]; penScoreText0 = penScoreShown0.ToString(); }
            if (pn.scored[1] != penScoreShown1) { penScoreShown1 = pn.scored[1]; penScoreText1 = penScoreShown1.ToString(); }
            Label(new Rect(r.x, r.y + 10, r.width, 34), penHeader, 24, Gold, true);
            Label(new Rect(r.x + 20, r.y + 48, r.width - 40, 34), penTurnLine, 22, game.matchTeams[pn.turn].color, true);
            Label(new Rect(r.x + 80, r.y + 92, 120, 26), "PUNTERIA", 14, Muted, true, TextAnchor.MiddleLeft);
            Rect aimBar = new Rect(r.x + 210, r.y + 96, 500, 18);
            Bar(aimBar, 0.5f, new Color(0.14f, 0.17f, 0.24f, 1f), new Color(0.14f, 0.17f, 0.24f, 1f));
            if (Event.current == null || Event.current.type == EventType.Repaint)
            {
                float aimX = aimBar.x + (pn.aim * 0.5f + 0.5f) * aimBar.width;
                GUI.DrawTexture(new Rect(aimX - 5f, aimBar.y - 6f, 10f, 30f), Tex(Gold));
            }
            Label(new Rect(r.x + 80, r.y + 122, 120, 26), "FUERZA", 14, Muted, true, TextAnchor.MiddleLeft);
            Bar(new Rect(r.x + 210, r.y + 126, 500, 18), pn.charge, Gold, new Color(0.14f, 0.17f, 0.24f, 1f));
            GUI.DrawTexture(new Rect(r.x + 722, r.y + 92, 4, 54), Tex(Muted));

            // historial
            for (int side = 0; side < 2; side++)
            {
                float y = r.y + 164 + side * 34;
                Label(new Rect(r.x + 30, y, 180, 28), game.matchTeams[side].shortName, 17, game.matchTeams[side].color, true, TextAnchor.MiddleLeft);
                List<string> hist = pn.history[side];
                for (int i = 0; i < 8; i++)
                {
                    string mark = "";
                    Color mc = new Color(0.2f, 0.25f, 0.34f, 1f);
                    if (i < hist.Count)
                    {
                        if (hist[i] == "gol") { mark = "GOL"; mc = Green; }
                        else if (hist[i] == "atajada") { mark = "ATAJ"; mc = Cyan; }
                        else { mark = "FALLO"; mc = Red; }
                    }
                    Panel(new Rect(r.x + 220 + i * 72, y, 64, 26), new Color(0.06f, 0.1f, 0.17f, 0.95f));
                    Label(new Rect(r.x + 220 + i * 72, y, 64, 26), mark, 12, mc, true);
                }
                Label(new Rect(r.x + r.width - 130, y, 100, 28), side == 0 ? penScoreText0 : penScoreText1, 24, TextCol, true, TextAnchor.MiddleRight);
            }

            string resultText = "";
            Color resultCol = Gold;
            if (pn.phase == "result")
            {
                if (pn.result == "goal") { resultText = "¡GOL!"; resultCol = Green; }
                else if (pn.result == "save") { resultText = "¡ATAJADA!"; resultCol = Cyan; }
                else { resultText = "¡AFUERA!"; resultCol = Red; }
            }
            if (resultText != "")
            {
                Panel(new Rect(r.x + r.width * 0.5f - 180, r.y - 94, 360, 74), new Color(0.03f, 0.05f, 0.1f, 0.94f));
                Label(new Rect(r.x + r.width * 0.5f - 180, r.y - 94, 360, 74), resultText, 50, resultCol, true);
            }

            Label(new Rect(r.x, r.y + r.height - 36, r.width, 30), penHelp, 16, TextCol, true);
            if (penKeeperLine != "")
            {
                Label(new Rect(r.x + r.width - 380, r.y + 48, 360, 34), penKeeperLine, 16, Muted, false, TextAnchor.MiddleRight);
            }
        }

        private void BuildEndCache()
        {
            int winner = game.endWinner;
            int humanTeam = game.HumanTeam();
            if (!string.IsNullOrEmpty(game.cupResult))
            {
                if (game.cupResult == "champion") { endTitle = "¡CAMPEÓN DE LA COPA!"; endTitleColor = Gold; }
                else if (game.cupResult == "runnerup") { endTitle = "SUBCAMPEÓN DE LA COPA"; endTitleColor = Cyan; }
                else if (game.cupResult == "eliminated") { endTitle = "AFUERA DE LA COPA"; endTitleColor = Red; }
                else { endTitle = game.settings.cupStage >= 2 ? "¡A LA FINAL!" : "¡A SEMIFINALES!"; endTitleColor = Green; }
            }
            else if (winner < 0) { endTitle = "¡EMPATE EN LA CANCHA!"; endTitleColor = Gold; }
            else if (winner == humanTeam) { endTitle = "¡VICTORIA DEL BARRIO!"; endTitleColor = Green; }
            else { endTitle = "¡DERROTA, PERO SE JUGO!"; endTitleColor = Red; }
            endMatchLine = game.matchTeams[0].shortName + "  " + game.score[0] + " - " + game.score[1] + "  " + game.matchTeams[1].shortName;
            if (game.penaltyResult != null)
                endExtra = "PENALES: " + game.matchTeams[0].shortName + " " + game.penaltyResult.score[0] + " - " + game.penaltyResult.score[1] + " " + game.matchTeams[1].shortName;
            else
                endExtra = ToloData.Venues[Mathf.Clamp(game.venueIndex, 0, ToloData.Venues.Length - 1)].full + "  ·  " + game.SettingsModeName() + "  ·  DIF. " + game.DifficultyName() + (string.IsNullOrEmpty(game.cupResult) ? "" : "  ·  COPA DEL BARRIO");
            endRowCount = 0;
            for (int i = 0; i < game.players.Count && endRowCount < 4; i++)
            {
                ToloPlayer p = game.players[i];
                if (p.humanSlot < 0) continue;
                int k = endRowCount++;
                endRowP[k] = "P" + (p.humanSlot + 1);
                endRowName[k] = p.name;
                endRowTeam[k] = p.team.shortName;
                endRowTeamColor[k] = p.team.color;
                endRowGoals[k] = p.goals.ToString();
                endRowAssists[k] = p.assists.ToString();
                endRowHits[k] = p.hits.ToString();
                endRowSaves[k] = p.saves.ToString();
                endRowKills[k] = p.kills.ToString();
            }
            float poss0 = game.possessionSeconds[0], poss1 = game.possessionSeconds[1];
            float total = poss0 + poss1;
            endPct0 = total > 1f ? Mathf.RoundToInt(poss0 / total * 100f) : 50;
            int pct1 = 100 - endPct0;
            endPossL = "POSESION " + game.matchTeams[0].shortName + " " + endPct0 + "%";
            endPossR = game.matchTeams[1].shortName + " " + pct1 + "%";
            System.Text.StringBuilder sb = new System.Text.StringBuilder(96);
            sb.Append("LOGROS: ");
            if (game.settings.records != null && game.settings.records.achievements != null)
            {
                for (int i = 0; i < game.settings.records.achievements.Length && i < ToloData.AchievementNames.Length; i++)
                {
                    if (game.settings.records.achievements[i])
                    {
                        sb.Append("★ ");
                        sb.Append(ToloData.AchievementNames[i]);
                        sb.Append("   ");
                    }
                }
            }
            endLogros = sb.ToString();
            // Figura del partido (paridad web): goles/asistencias/atajadas/bajas.
            ToloPlayer mvp = null;
            float bestScore = -999f;
            for (int i = 0; i < game.players.Count; i++)
            {
                ToloPlayer p = game.players[i];
                if (p == null) continue;
                float score = p.goals * 4f + p.assists * 3f + p.saves * 3f + p.kills * 2f + p.hits * 0.35f - p.deaths * 0.5f;
                if (score > bestScore) { bestScore = score; mvp = p; }
            }
            if (mvp != null)
            {
                endMvpLine = "★ FIGURA DEL PARTIDO: " + mvp.name + "  ·  " + mvp.goals + " GOLES · " + mvp.assists + " ASIST · " + mvp.saves + " ATAJADAS · " + mvp.kills + " BAJAS";
                endMvpColor = mvp.team.color;
            }
            else endMvpLine = "";
            endCacheValid = true;
        }

        private void DrawEnd()
        {
            if (!endCacheValid) BuildEndCache();
            GUI.DrawTexture(new Rect(0, 0, 1920, 1080), Tex(new Color(0.02f, 0.03f, 0.06f, 0.76f)));
            Rect r = new Rect(220, 80, 1480, 920);
            Panel(r, PanelCol);
            GUI.DrawTexture(new Rect(r.x, r.y, r.width, 7), Tex(Gold));
            Label(new Rect(r.x, r.y + 28, r.width, 76), endTitle, 58, endTitleColor, true);
            Label(new Rect(r.x, r.y + 106, r.width, 56), endMatchLine, 42, TextCol, true);
            Label(new Rect(r.x, r.y + 168, r.width, 32), endExtra, 22, Gold, true);
            if (!string.IsNullOrEmpty(endMvpLine))
                Label(new Rect(r.x + 40, r.y + 202, r.width - 80, 26), endMvpLine, 17, endMvpColor, true);

            // tabla de goleadores/estadisticas humanas
            float x0 = r.x + 80;
            float tw = r.width - 160;
            float ty = r.y + 232;
            Panel(new Rect(x0, ty, tw, 40), PanelLight);
            Label(new Rect(x0 + 14, ty + 4, 60, 32), "P", 16, Gold, true, TextAnchor.MiddleLeft);
            Label(new Rect(x0 + 70, ty + 4, 360, 32), "JUGADOR", 16, Gold, true, TextAnchor.MiddleLeft);
            Label(new Rect(x0 + 450, ty + 4, 150, 32), "EQUIPO", 16, Gold, true, TextAnchor.MiddleLeft);
            Label(new Rect(x0 + 610, ty + 4, 100, 32), "GOLES", 16, Gold, true);
            Label(new Rect(x0 + 730, ty + 4, 140, 32), "ASIST.", 16, Gold, true);
            Label(new Rect(x0 + 870, ty + 4, 100, 32), "GOLPES", 16, Gold, true);
            Label(new Rect(x0 + 990, ty + 4, 120, 32), "ATAJADAS", 16, Gold, true);
            Label(new Rect(x0 + 1120, ty + 4, 100, 32), "BAJAS", 16, Gold, true);
            for (int row = 0; row < endRowCount; row++)
            {
                float y = ty + 48 + row * 46;
                Panel(new Rect(x0, y, tw, 40), new Color(0.06f, 0.1f, 0.17f, 0.9f));
                Label(new Rect(x0 + 14, y + 4, 60, 32), endRowP[row], 17, Gold, true, TextAnchor.MiddleLeft);
                Label(new Rect(x0 + 70, y + 4, 360, 32), endRowName[row], 18, TextCol, true, TextAnchor.MiddleLeft);
                Label(new Rect(x0 + 450, y + 4, 150, 32), endRowTeam[row], 16, endRowTeamColor[row], true, TextAnchor.MiddleLeft);
                Label(new Rect(x0 + 610, y + 4, 100, 32), endRowGoals[row], 19, TextCol, true);
                Label(new Rect(x0 + 730, y + 4, 140, 32), endRowAssists[row], 19, TextCol, true);
                Label(new Rect(x0 + 870, y + 4, 100, 32), endRowHits[row], 19, TextCol, true);
                Label(new Rect(x0 + 990, y + 4, 120, 32), endRowSaves[row], 19, TextCol, true);
                Label(new Rect(x0 + 1120, y + 4, 100, 32), endRowKills[row], 19, TextCol, true);
            }
            if (endRowCount == 0)
            {
                Label(new Rect(x0, ty + 54, tw, 36), "Sin jugadores humanos registrados", 18, Muted);
            }

            // posesion y equipo
            float py = ty + 320;
            Label(new Rect(x0, py, 240, 30), endPossL, 17, game.matchTeams[0].color, true, TextAnchor.MiddleLeft);
            Bar(new Rect(x0 + 260, py + 6, tw - 520, 18), endPct0 / 100f, game.matchTeams[0].color, new Color(0.14f, 0.17f, 0.24f, 1f));
            Label(new Rect(x0 + tw - 240, py, 240, 30), endPossR, 17, game.matchTeams[1].color, true, TextAnchor.MiddleRight);

            Label(new Rect(r.x + 40, r.y + 690, r.width - 80, 30), endLogros, 17, Gold, true, TextAnchor.MiddleCenter);
            Label(new Rect(r.x + 40, r.y + 728, r.width - 80, 30), ToloData.RulesText, 18, Muted, false, TextAnchor.MiddleCenter);

            string cupBtn = game.settings.cupMode && game.cupResult == "advanced" ? "SIGUIENTE FASE" : "REVANCHA";
            if (Btn(new Rect(r.x + 180, r.y + 790, 520, 84), cupBtn, Gold, Ink, 38))
            {
                game.audioMgr.Play("ui", 0.5f);
                game.Rematch();
            }
            if (Btn(new Rect(r.x + 780, r.y + 790, 520, 84), "MENU PRINCIPAL", PanelLight, TextCol, 34))
            {
                game.ToMenu();
            }
            Label(new Rect(r.x, r.y + 882, r.width, 28), "ENTER = REVANCHA   ·   ESC = PAUSA EN JUEGO", 15, Muted, true);
        }

        // ------------------------------------------------------------
        //  AJUSTES (audio, subtitulos, vibracion, camara, auto-cambio)
        // ------------------------------------------------------------
        private float SliderRow(Rect row, string label, float value, Color fill)
        {
            Label(new Rect(row.x, row.y, 220, 44), label, 20, TextCol, true, TextAnchor.MiddleLeft);
            float delta = 0f;
            if (Btn(new Rect(row.x + 228, row.y, 44, 44), "-", PanelLight, TextCol, 24)) delta -= 0.1f;
            Bar(new Rect(row.x + 282, row.y + 15, row.width - 464, 14), value, fill, new Color(0.14f, 0.17f, 0.24f, 1f));
            if (Btn(new Rect(row.x + row.width - 138, row.y, 44, 44), "+", PanelLight, TextCol, 24)) delta += 0.1f;
            Label(new Rect(row.x + row.width - 86, row.y, 86, 44), Mathf.RoundToInt(value * 100f) + "%", 18, Gold, true, TextAnchor.MiddleRight);
            return delta;
        }

        private bool ToggleRow(Rect row, string label, bool value)
        {
            Label(new Rect(row.x, row.y, row.width - 190, 44), label, 20, TextCol, true, TextAnchor.MiddleLeft);
            return Btn(new Rect(row.x + row.width - 180, row.y, 180, 44), value ? "SÍ" : "NO",
                value ? new Color(0.12f, 0.42f, 0.28f, 0.98f) : new Color(0.11f, 0.16f, 0.27f, 0.98f),
                value ? Green : Muted, 19);
        }

        private float StepRow(Rect row, string label, float value, float min, float max, float step, Color fill)
        {
            Label(new Rect(row.x, row.y, 220, 44), label, 20, TextCol, true, TextAnchor.MiddleLeft);
            float delta = 0f;
            if (Btn(new Rect(row.x + 228, row.y, 44, 44), "-", PanelLight, TextCol, 24)) delta -= step;
            float norm = Mathf.Clamp01((value - min) / Mathf.Max(0.0001f, max - min));
            Bar(new Rect(row.x + 282, row.y + 15, row.width - 464, 14), norm, fill, new Color(0.14f, 0.17f, 0.24f, 1f));
            if (Btn(new Rect(row.x + row.width - 138, row.y, 44, 44), "+", PanelLight, TextCol, 24)) delta += step;
            Label(new Rect(row.x + row.width - 86, row.y, 86, 44), Mathf.RoundToInt(value * 100f) + "%", 18, Gold, true, TextAnchor.MiddleRight);
            return delta;
        }

        private void DrawFps()
        {
            Rect r = new Rect(18, 18, 112, 30);
            Panel(r, new Color(0.03f, 0.05f, 0.1f, 0.82f));
            Label(r, fpsText, 16, Green, true);
        }

        private void DrawSettings()
        {
            if (keyRemapOpen) { DrawKeyRemap(game.settings); return; }
            GUI.DrawTexture(new Rect(0, 0, 1920, 1080), Tex(new Color(0.015f, 0.025f, 0.055f, 0.92f)));
            Rect r = new Rect(430, 80, 1060, 920);
            Panel(r, new Color(0.04f, 0.07f, 0.13f, 0.98f));
            GUI.DrawTexture(new Rect(r.x, r.y, r.width, 6), Tex(Cyan));
            ToloSettings s = game.settings;
            bool changed = false;
            Label(new Rect(r.x, r.y + 18, r.width, 54), settingsPage == 0 ? "AJUSTES" : "AJUSTES · PANTALLA", 46, Gold, true);
            Label(new Rect(r.x, r.y + 74, r.width, 28), settingsPage == 0
                ? "AUDIO, SUBTITULOS, VIBRACION Y CAMBIO AUTOMATICO · SE GUARDA SOLO"
                : "PARTICULAS, FPS Y CONTROLES TACTILES · SE GUARDA SOLO", 15, Muted, false);

            if (settingsPage == 0)
            {
                Label(new Rect(r.x + 50, r.y + 116, 300, 28), "AUDIO", 20, Cyan, true, TextAnchor.MiddleLeft);
                if (Btn(new Rect(r.x + 650, r.y + 110, 180, 34), "PROBAR SONIDO", PanelLight, TextCol, 15)) game.TestSound();
                if (Btn(new Rect(r.x + 840, r.y + 110, 170, 34), "PROBAR VOZ", PanelLight, TextCol, 15)) game.TestVoice();
                float rowW = r.width - 100;
                float d = SliderRow(new Rect(r.x + 50, r.y + 148, rowW, 44), "MÚSICA", s.music, Cyan);
                if (d != 0f) { s.music = Mathf.Clamp01(Mathf.Round((s.music + d) * 100f) / 100f); changed = true; }
                d = SliderRow(new Rect(r.x + 50, r.y + 200, rowW, 44), "EFECTOS", s.sfx, Green);
                if (d != 0f) { s.sfx = Mathf.Clamp01(Mathf.Round((s.sfx + d) * 100f) / 100f); changed = true; }
                d = SliderRow(new Rect(r.x + 50, r.y + 252, rowW, 44), "VOZ", s.voice, Gold);
                if (d != 0f) { s.voice = Mathf.Clamp01(Mathf.Round((s.voice + d) * 100f) / 100f); changed = true; }

                Label(new Rect(r.x + 50, r.y + 316, 300, 28), "JUEGO", 20, Cyan, true, TextAnchor.MiddleLeft);
                if (ToggleRow(new Rect(r.x + 50, r.y + 348, rowW, 44), "SUBTITULOS EN PANTALLA", s.subtitles)) { s.subtitles = !s.subtitles; changed = true; }
                if (ToggleRow(new Rect(r.x + 50, r.y + 394, rowW, 44), "SACUDIDA DE CAMARA", s.screenShake)) { s.screenShake = !s.screenShake; changed = true; }
                if (ToggleRow(new Rect(r.x + 50, r.y + 440, rowW, 44), "VIBRACION EN CELULAR", s.vibration)) { s.vibration = !s.vibration; changed = true; }
                if (ToggleRow(new Rect(r.x + 50, r.y + 486, rowW, 44), "CAMBIO AUTOMATICO DE JUGADOR", s.autoSwitch)) { s.autoSwitch = !s.autoSwitch; changed = true; }
                if (ToggleRow(new Rect(r.x + 50, r.y + 532, rowW, 44), "ALTO CONTRASTE (DALTONISMO)", s.highContrast)) { s.highContrast = !s.highContrast; changed = true; }
                if (ToggleRow(new Rect(r.x + 50, r.y + 578, rowW, 44), "MODO RENDIMIENTO (MENOS SOMBRAS)", s.performanceMode)) { s.performanceMode = !s.performanceMode; changed = true; }

                Label(new Rect(r.x + 50, r.y + 628, 300, 28), "DATOS", 20, Cyan, true, TextAnchor.MiddleLeft);
                if (Btn(new Rect(r.x + 50, r.y + 660, 420, 48), "RESTABLECER AJUSTES", PanelLight, TextCol, 19))
                {
                    s.music = 0.55f; s.sfx = 0.85f; s.voice = 0.9f;
                    s.subtitles = true; s.showBanners = true; s.screenShake = true; s.vibration = true; s.autoSwitch = true;
                    s.particles = true; s.reducedMotion = false; s.showFps = false; s.fpsLimit = 120;
                    s.touchScale = 1f; s.touchOpacity = 1f; s.leftHanded = false;
                    s.aimAssist = false; s.blood = true; s.cameraZoom = 1f;
                    s.highContrast = false;
                    s.performanceMode = false;
                    s.graphicsQuality = 0;
                    s.batterySaver = false;
                    s.keyRemap = ToloData.DefaultKeyRemap();
                    confirmResetRecords = false;
                    changed = true;
                }
                Color resetBg = confirmResetRecords ? new Color(0.5f, 0.15f, 0.17f, 0.98f) : PanelLight;
                string resetLabel = confirmResetRecords ? "¿SEGURO? TOCA DE NUEVO" : "BORRAR RÉCORDS Y LOGROS";
                if (Btn(new Rect(r.x + 490, r.y + 660, 420, 48), resetLabel, resetBg, TextCol, 18))
                {
                    if (!confirmResetRecords) confirmResetRecords = true;
                    else { confirmResetRecords = false; game.ResetRecords(); }
                }
                Label(new Rect(r.x + 50, r.y + 712, r.width - 100, 26), confirmResetRecords ? "Se borran partidos, goles, copas, logros y estadios visitados." : "Los récords y logros se guardan en este dispositivo.", 15, confirmResetRecords ? Gold : Muted, false, TextAnchor.MiddleLeft);
                Label(new Rect(r.x + 50, r.y + 816, r.width - 100, 28), "El volumen de voz y los subtitulos se aplican al instante en la partida.", 15, Muted, false);
                Label(new Rect(r.x + 50, r.y + 848, r.width - 100, 28), "Vibracion: Android/iOS. Pantalla completa y mandos se toman de la plataforma.", 15, Muted, false);
            }
            else
            {
                float rowW = r.width - 100;
                Label(new Rect(r.x + 50, r.y + 114, 500, 28), "PANTALLA Y RENDIMIENTO", 20, Cyan, true, TextAnchor.MiddleLeft);
                if (ToggleRow(new Rect(r.x + 50, r.y + 142, rowW, 44), "PARTICULAS Y EFECTOS", s.particles)) { s.particles = !s.particles; changed = true; }
                if (ToggleRow(new Rect(r.x + 50, r.y + 190, rowW, 44), "REDUCIR MOVIMIENTO", s.reducedMotion)) { s.reducedMotion = !s.reducedMotion; changed = true; }
                if (ToggleRow(new Rect(r.x + 50, r.y + 238, rowW, 44), "MOSTRAR FPS EN PANTALLA", s.showFps)) { s.showFps = !s.showFps; changed = true; }
                if (ToggleRow(new Rect(r.x + 50, r.y + 286, rowW, 44), "CARTELES Y AVISOS DE EVENTOS", s.showBanners)) { s.showBanners = !s.showBanners; changed = true; }
                if (ToggleRow(new Rect(r.x + 50, r.y + 334, rowW, 44), "SANGRE EN LOS GOLPES", s.blood)) { s.blood = !s.blood; changed = true; }
                if (ToggleRow(new Rect(r.x + 50, r.y + 382, rowW, 44), "AYUDA DE PUNTERIA AL DISPARAR", s.aimAssist)) { s.aimAssist = !s.aimAssist; changed = true; }

                Label(new Rect(r.x + 50, r.y + 436, 220, 44), "LIMITE DE FPS", 20, TextCol, true, TextAnchor.MiddleLeft);
                for (int i = 0; i < FpsLimits.Length; i++)
                {
                    bool sel = s.fpsLimit == FpsLimits[i];
                    if (Btn(new Rect(r.x + 300 + i * 216, r.y + 436, 202, 44), FpsLabels[i],
                        sel ? new Color(0.12f, 0.42f, 0.28f, 0.98f) : PanelLight, sel ? Green : TextCol, 19))
                    {
                        s.fpsLimit = FpsLimits[i];
                        changed = true;
                    }
                }

                Label(new Rect(r.x + 50, r.y + 492, 500, 28), "CAMARA Y CONTROLES TACTILES", 20, Cyan, true, TextAnchor.MiddleLeft);
                float zd = StepRow(new Rect(r.x + 50, r.y + 522, rowW, 44), "ZOOM DE CAMARA", s.cameraZoom, 0.8f, 1.3f, 0.05f, Gold);
                if (zd != 0f) { s.cameraZoom = Mathf.Clamp(Mathf.Round((s.cameraZoom + zd) * 100f) / 100f, 0.8f, 1.3f); changed = true; }
                if (ToggleRow(new Rect(r.x + 50, r.y + 570, rowW, 44), "MODO ZURDO (BOTONES A LA IZQUIERDA)", s.leftHanded)) { s.leftHanded = !s.leftHanded; changed = true; }
                float sd = StepRow(new Rect(r.x + 50, r.y + 618, rowW, 44), "TAMANO DE BOTONES", s.touchScale, 0.75f, 1.35f, 0.05f, Cyan);
                if (sd != 0f) { s.touchScale = Mathf.Clamp(Mathf.Round((s.touchScale + sd) * 100f) / 100f, 0.75f, 1.35f); changed = true; }
                float od = StepRow(new Rect(r.x + 50, r.y + 666, rowW, 44), "OPACIDAD DE BOTONES TACTILES", s.touchOpacity, 0.35f, 1f, 0.05f, Green);
                if (od != 0f) { s.touchOpacity = Mathf.Clamp(Mathf.Round((s.touchOpacity + od) * 100f) / 100f, 0.35f, 1f); changed = true; }

                Label(new Rect(r.x + 50, r.y + 714, 240, 44), "CALIDAD GRAFICA", 20, TextCol, true, TextAnchor.MiddleLeft);
                if (Btn(new Rect(r.x + 300, r.y + 714, 280, 44), GraphicsQualityLabels[Mathf.Clamp(s.graphicsQuality, 0, 3)], PanelLight, TextCol, 18))
                {
                    s.graphicsQuality = (Mathf.Clamp(s.graphicsQuality, 0, 3) + 1) % 4;
                    changed = true;
                }
                if (ToggleRow(new Rect(r.x + 50, r.y + 762, rowW, 44), "AHORRO DE BATERIA (30 FPS)", s.batterySaver)) { s.batterySaver = !s.batterySaver; changed = true; }
                Label(new Rect(r.x + 50, r.y + 816, r.width - 100, 28), "Calidad AUTO/ALTO/MEDIO/BAJO ajusta sombras, AA y luces; ahorro fija 30 FPS y pantalla despierta solo al uso.", 14, Muted, false);
                Label(new Rect(r.x + 50, r.y + 848, r.width - 100, 28), "Reducir movimiento desactiva la sacudida de camara; FPS y efectos se aplican al instante.", 14, Muted, false);
            }

            if (diagText.Length > 0)
                Label(new Rect(r.x + 50, r.y + 884, r.width - 100, 26), diagText, 13, Cyan, false, TextAnchor.MiddleLeft);

            if (changed)
            {
                s.Save();
                game.ApplySettings();
                if (game.audioMgr != null) game.audioMgr.Play("ui", 0.4f);
            }

            if (Btn(new Rect(r.x + 50, r.y + 746, 300, 62), "CERRAR AJUSTES", Gold, Ink, 24))
            {
                settingsOpen = false;
                settingsPage = 0;
                confirmResetRecords = false;
                keyRemapOpen = false;
                keyRemapWait = -1;
                if (game.audioMgr != null) game.audioMgr.Play("ui", 0.45f);
            }
            if (Btn(new Rect(r.x + 366, r.y + 746, 330, 62), "⌨ REMAPEAR TECLAS", PanelLight, TextCol, 21))
            {
                keyRemapOpen = true;
                keyRemapWait = -1;
                if (game.audioMgr != null) game.audioMgr.Play("ui", 0.4f);
            }
            if (Btn(new Rect(r.x + 712, r.y + 746, 300, 62), settingsPage == 0 ? "MÁS AJUSTES  ›" : "‹  GENERAL", PanelLight, TextCol, 22))
            {
                settingsPage = settingsPage == 0 ? 1 : 0;
                confirmResetRecords = false;
                if (game.audioMgr != null) game.audioMgr.Play("ui", 0.4f);
            }
        }

        // ------------------------------------------------------------
        //  REMAPEO DE TECLAS P1-P4 (captura la próxima tecla pulsada)
        // ------------------------------------------------------------
        private static readonly string[] RemapActionNames =
        {
            "ARRIBA", "ABAJO", "IZQUIERDA", "DERECHA", "TIRO",
            "PASE CORTO", "PASE LARGO", "CENTRO", "SPRINT", "CAMBIO",
        };

        private void DrawKeyRemap(ToloSettings s)
        {
            if (s.keyRemap == null || s.keyRemap.Length != ToloData.KeyMaps.Length * 10)
                s.keyRemap = ToloData.DefaultKeyRemap();
            GUI.DrawTexture(new Rect(0, 0, 1920, 1080), Tex(new Color(0.015f, 0.025f, 0.055f, 0.94f)));
            Rect r = new Rect(80, 50, 1760, 980);
            Panel(r, new Color(0.04f, 0.07f, 0.13f, 0.99f));
            GUI.DrawTexture(new Rect(r.x, r.y, r.width, 6), Tex(Cyan));
            Event ev = Event.current;
            if (keyRemapWait >= 0 && ev != null && ev.type == EventType.KeyDown)
            {
                KeyCode k = ev.keyCode;
                if (k != KeyCode.None && k != KeyCode.Escape)
                {
                    int slot = Mathf.Clamp(keyRemapWait / 10, 0, ToloInput.ActiveMaps.Length - 1);
                    int act = Mathf.Clamp(keyRemapWait % 10, 0, 9);
                    s.keyRemap[slot * 10 + act] = (int)k;
                    keyRemapWait = -1;
                    s.Save();
                    game.ApplySettings();
                    if (game.audioMgr != null) game.audioMgr.Play("ui", 0.45f);
                }
                else if (k == KeyCode.Escape)
                {
                    keyRemapWait = -1;
                }
                ev.Use();
            }
            Label(new Rect(r.x, r.y + 18, r.width, 52), "REMAPEO DE TECLAS · P1 A P4", 42, Gold, true);
            Label(new Rect(r.x, r.y + 74, r.width, 28), "TOCA UNA ACCIÓN Y PRESIONÁ LA NUEVA TECLA · SE GUARDA AL INSTANTE · ESC CANCELA LA CAPTURA", 15, Muted, false);
            KeyMap[] maps = ToloInput.ActiveMaps;
            for (int slot = 0; slot < 4; slot++)
            {
                float cx = r.x + 30 + slot * 430;
                float cy = r.y + 118;
                Panel(new Rect(cx, cy, 410, 790), new Color(0.03f, 0.055f, 0.105f, 0.92f));
                GUI.DrawTexture(new Rect(cx, cy, 6, 790), Tex(SlotCols[slot]));
                Label(new Rect(cx + 18, cy + 10, 374, 34), "P" + (slot + 1) + " · " + maps[slot].label, 18, SlotCols[slot], true, TextAnchor.MiddleLeft);
                for (int a = 0; a < 10; a++)
                {
                    float ry = cy + 54 + a * 70;
                    Label(new Rect(cx + 18, ry, 190, 54), RemapActionNames[a], 17, TextCol, true, TextAnchor.MiddleLeft);
                    int idx = slot * 10 + a;
                    bool waiting = keyRemapWait == idx;
                    string keyTxt = waiting ? "PRESIONÁ..." : KeyName(KeyOf(maps[slot], a));
                    if (Btn(new Rect(cx + 204, ry, 188, 52), keyTxt, waiting ? Gold : PanelLight, waiting ? Ink : TextCol, 15))
                    {
                        keyRemapWait = idx;
                    }
                }
            }
            if (Btn(new Rect(r.x + 520, r.y + 916, 350, 46), "RESTABLECER TECLAS", PanelLight, TextCol, 18))
            {
                s.keyRemap = ToloData.DefaultKeyRemap();
                keyRemapWait = -1;
                s.Save();
                game.ApplySettings();
                if (game.audioMgr != null) game.audioMgr.Play("ui", 0.4f);
            }
            if (Btn(new Rect(r.x + 900, r.y + 916, 340, 46), "VOLVER A AJUSTES", Gold, Ink, 20))
            {
                keyRemapOpen = false;
                keyRemapWait = -1;
                if (game.audioMgr != null) game.audioMgr.Play("ui", 0.4f);
            }
        }

        private static KeyCode KeyOf(KeyMap km, int act)
        {
            switch (act)
            {
                case 0: return km.up;
                case 1: return km.down;
                case 2: return km.left;
                case 3: return km.right;
                case 4: return km.shoot;
                case 5: return km.shortPass;
                case 6: return km.longPass;
                case 7: return km.cross;
                case 8: return km.sprint;
                default: return km.switchKey;
            }
        }

        // ------------------------------------------------------------
        //  AYUDA
        // ------------------------------------------------------------
        private void DrawHelp()
        {
            GUI.DrawTexture(new Rect(0, 0, 1920, 1080), Tex(new Color(0.015f, 0.025f, 0.055f, 0.9f)));
            Rect r = new Rect(130, 70, 1660, 940);
            Panel(r, new Color(0.04f, 0.07f, 0.13f, 0.98f));
            GUI.DrawTexture(new Rect(r.x, r.y, r.width, 6), Tex(Cyan));
            Label(new Rect(r.x, r.y + 18, r.width, 56), "COMO SE JUEGA AL TOLO CALLEJERO", 42, Gold, true);
            Label(new Rect(r.x, r.y + 76, r.width, 30), "5 vs 5 sin reglas. Se vale todo en este sandwich de salchicha. Hasta 4 jugadores locales en la misma pantalla.", 20, TextCol, false);

            // columnas de controles (textos cacheados una sola vez)
            if (helpSlotLines == null)
            {
                helpSlotLines = new string[4 * 7];
                for (int sl = 0; sl < 4; sl++)
                {
                    KeyMap km = ToloInput.ActiveMaps[Mathf.Clamp(sl, 0, ToloInput.ActiveMaps.Length - 1)];
                    int b = sl * 7;
                    helpSlotLines[b] = "JUGADOR " + (sl + 1) + "  ·  " + km.label;
                    helpSlotLines[b + 1] = "MOVER: " + KeyName(km.up) + " / " + KeyName(km.left) + " / " + KeyName(km.down) + " / " + KeyName(km.right);
                    helpSlotLines[b + 2] = "TIRO: " + KeyName(km.shoot) + " (mantener para cargar)   ·   CABEZAZO: " + KeyName(km.shoot) + " con la pelota en el aire";
                    helpSlotLines[b + 3] = "PASE: " + KeyName(km.shortPass) + "   ·   PASE LARGO: " + KeyName(km.longPass) + "   ·   CENTRO: " + KeyName(km.cross);
                    helpSlotLines[b + 4] = "OBJETO / PLANCHA: " + KeyName(km.cross) + " (sin pelota)   ·   SPRINT: " + KeyName(km.sprint);
                    helpSlotLines[b + 5] = "CAMBIAR DE JUGADOR: " + KeyName(km.switchKey) + "   ·   " + (sl == 0 ? "PEDO: G" : "PEDO: solo P1");
                    helpSlotLines[b + 6] = "Entra en el menu con tu tecla de TIRO o de CENTRO.";
                }
            }
            for (int slot = 0; slot < 4; slot++)
            {
                float x = r.x + 40 + (slot % 2) * 800;
                float y = r.y + 130 + (slot / 2) * 250;
                int b = slot * 7;
                Panel(new Rect(x, y, 770, 230), PanelLight);
                GUI.DrawTexture(new Rect(x, y, 6, 230), Tex(slot % 2 == 0 ? Cyan : Gold));
                Label(new Rect(x + 20, y + 10, 300, 34), helpSlotLines[b], 24, slot % 2 == 0 ? Cyan : Gold, true, TextAnchor.MiddleLeft);
                Label(new Rect(x + 20, y + 48, 730, 26), helpSlotLines[b + 1], 18, TextCol, false, TextAnchor.MiddleLeft);
                Label(new Rect(x + 20, y + 78, 730, 26), helpSlotLines[b + 2], 17, TextCol, false, TextAnchor.MiddleLeft);
                Label(new Rect(x + 20, y + 108, 730, 26), helpSlotLines[b + 3], 17, TextCol, false, TextAnchor.MiddleLeft);
                Label(new Rect(x + 20, y + 138, 730, 26), helpSlotLines[b + 4], 17, TextCol, false, TextAnchor.MiddleLeft);
                Label(new Rect(x + 20, y + 168, 730, 26), helpSlotLines[b + 5], 17, TextCol, false, TextAnchor.MiddleLeft);
                Label(new Rect(x + 20, y + 196, 730, 24), helpSlotLines[b + 6], 14, Muted, false, TextAnchor.MiddleLeft);
            }

            // reglas y objetos
            Panel(new Rect(r.x + 40, r.y + 640, 770, 230), PanelLight);
            Label(new Rect(r.x + 60, r.y + 652, 400, 30), "REGLAS DE LA CALLE", 22, Gold, true, TextAnchor.MiddleLeft);
            Label(new Rect(r.x + 60, r.y + 690, 730, 26), "· Gana el que mas goles meta cuando suena la chicharra. Si empatan, penales.", 17, TextCol, false, TextAnchor.MiddleLeft);
            Label(new Rect(r.x + 60, r.y + 720, 730, 26), "· Si te noquean quedas tirado. La enfermera llega a curarte; si la asustan, se va.", 17, TextCol, false, TextAnchor.MiddleLeft);
            Label(new Rect(r.x + 60, r.y + 750, 730, 26), "· Trosky el perro entra a robarse la pelota. Golpealo para que la suelte.", 17, TextCol, false, TextAnchor.MiddleLeft);
            Label(new Rect(r.x + 60, r.y + 780, 730, 26), "· El arquero ataja los misiles. Los objetos aparecen en la cancha y la tribuna regala.", 17, TextCol, false, TextAnchor.MiddleLeft);
            Label(new Rect(r.x + 60, r.y + 810, 730, 26), "· El pedo (P1, tecla G) aturde y frena a los rivales cerca de la zona apestosa.", 17, TextCol, false, TextAnchor.MiddleLeft);
            Label(new Rect(r.x + 60, r.y + 840, 730, 26), "· P1 puede pedo cargado manteniendo G. Atras: ESC pausa. Camara: C.", 17, TextCol, false, TextAnchor.MiddleLeft);

            Panel(new Rect(r.x + 850, r.y + 640, 770, 230), PanelLight);
            Label(new Rect(r.x + 870, r.y + 652, 500, 30), "21 OBJETOS CALLEJEROS", 22, Cyan, true, TextAnchor.MiddleLeft);
            if (helpItemsText == null)
            {
                System.Text.StringBuilder sbItems = new System.Text.StringBuilder(256);
                for (int i = 0; i < ToloData.Items.Length; i++)
                {
                    sbItems.Append(ToloData.Items[i].name);
                    if (i < ToloData.Items.Length - 1) sbItems.Append("  ·  ");
                }
                helpItemsText = sbItems.ToString();
            }
            Label(new Rect(r.x + 870, r.y + 690, 730, 140), helpItemsText, 16, TextCol, false, TextAnchor.UpperLeft, true);
            Label(new Rect(r.x + 870, r.y + 836, 730, 26), "Madera, cocina, barrio y hasta un pepino cohombro. Cada uno tiene su alcance y su mafia.", 14, Muted, false, TextAnchor.MiddleLeft);

            if (Btn(new Rect(r.x + r.width * 0.5f - 180, r.y + 886, 360, 44), "CERRAR (H)", Gold, Ink, 22))
                ToggleHelp();
        }
    }
}
