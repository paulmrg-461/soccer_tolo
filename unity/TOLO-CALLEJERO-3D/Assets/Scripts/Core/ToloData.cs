// ============================================================
//  TOLO CALLEJERO 3D - datos del juego migrados a Unity/C#
//  Equipos, plantillas, objetos, estadios, controles y frases.
// ============================================================
using System.Collections.Generic;
using UnityEngine;

namespace Tolo
{
    [System.Serializable]
    public class PlayerInfo
    {
        public string name;
        public string full;
        public string size;
        public string bodyType;
        public string hairStyle;
        public string acc;
        public float build = 1f;
        public int number;
        public bool gk;
        public bool female;
        public bool beard;
        public bool mustache;
        public bool glasses;
        public string tag;
        public Color skin;
        public Color hair;
        public Color shirt;
        public Color shorts;
        public Color shoe;
    }

    [System.Serializable]
    public class TeamInfo
    {
        public int id;
        public string name;
        public string shortName;
        public Color color;
        public Color dark;
        public Color light;
        public Color accent;
        public PlayerInfo[] roster;
    }

    [System.Serializable]
    public class ItemInfo
    {
        public string id;
        public string name;
        public string upperName;
        public string emoji;
        public string desc;
        public string anim;
        public int uses;
        public float cooldown;
        public float range;
        public float arc;
        public float knock;
        public float stun;
        public float damage;
        public float slow;
        public float ballPower;
        public bool projectile;
        public bool equip;
        public bool breakable;
        public bool zap;
        public bool smoke;
        public Color color;
    }

    [System.Serializable]
    public class VenueInfo
    {
        public string id;
        public string name;
        public string full;
        public string sub;
        public Color skyTop;
        public Color skyBottom;
        public Color ground;
        public Color court;
        public Color wall;
        public Color skyline;
        public Color accent;
    }

    [System.Serializable]
    public class KeyMap
    {
        public KeyCode up, down, left, right;
        public KeyCode shoot, shortPass, longPass, cross, sprint, switchKey;
        public string label;
    }

    [System.Serializable]
    public class SizeProfile
    {
        public string id;
        public string label;
        public float scale;
        public float hp;
        public float damage;
        public float damageTaken;
        public float knockResist;
        public float stunResist;
        public float baseSpeed;
        public float sprintSpeed;
        public float accel;
        public float turn;
        public float staminaDrain;
        public float staminaRegen;
        public float shotPower;
        public float tackleCd;
    }

    public static class ToloData
    {
        public const float HalfL = 17f;
        public const float HalfW = 11.5f;
        public const float GoalW = 2.75f;
        public const float GoalH = 2.35f;
        public const float GoalDepth = 1.55f;
        public const float WallX = 18.9f;
        public const float WallZ = 12.25f;
        public const int MaxHumans = 4;
        public const float BallRadius = 0.225f;
        public const float PlayerRadius = 0.48f;
        public const string RulesText = "SE VALE TODO EN ESTE SANDWICH DE SALCHICHA";

        public static Color C(int hex)
        {
            return new Color(((hex >> 16) & 255) / 255f, ((hex >> 8) & 255) / 255f, (hex & 255) / 255f, 1f);
        }

        private static PlayerInfo P(string name, string size, string bodyType, int skin, int hair,
            int shirt, int shorts, int shoe, int number, bool gk = false, bool female = false,
            float build = 1f, string acc = "ninguno", bool beard = false, bool mustache = false,
            bool glasses = false, string hairStyle = "short")
        {
            PlayerInfo info = new PlayerInfo
            {
                name = name, full = name, size = size, bodyType = bodyType, build = build,
                number = number, gk = gk, female = female, acc = acc, beard = beard,
                mustache = mustache, glasses = glasses, hairStyle = hairStyle,
                skin = C(skin), hair = C(hair), shirt = C(shirt), shorts = C(shorts), shoe = C(shoe),
            };
            string tag = gk ? "ARQUERO" : (size == "big" ? "GRANDE" : (size == "small" ? "HABIL" : "NORMAL"));
            if (female) tag += " · ELLA";
            info.tag = tag;
            return info;
        }

        private static TeamInfo Team(int id, string name, string shortName, int color, int dark, int light, int accent, PlayerInfo[] roster)
        {
            return new TeamInfo
            {
                id = id, name = name, shortName = shortName, color = C(color), dark = C(dark),
                light = C(light), accent = C(accent), roster = roster,
            };
        }

        public static readonly SizeProfile[] Sizes =
        {
            new SizeProfile { id = "big", label = "GRANDE", scale = 1.11f, hp = 145f, damage = 1.22f, damageTaken = 0.84f,
                knockResist = 0.72f, stunResist = 0.84f, baseSpeed = 5.85f, sprintSpeed = 8.10f, accel = 9.5f,
                turn = 11.5f, staminaDrain = 29f, staminaRegen = 17f, shotPower = 1.12f, tackleCd = 1.12f },
            new SizeProfile { id = "normal", label = "", scale = 1f, hp = 120f, damage = 1f, damageTaken = 1f,
                knockResist = 1f, stunResist = 1f, baseSpeed = 6.15f, sprintSpeed = 8.55f, accel = 11f,
                turn = 14f, staminaDrain = 25f, staminaRegen = 19f, shotPower = 1f, tackleCd = 1f },
            new SizeProfile { id = "small", label = "HABIL", scale = 0.89f, hp = 100f, damage = 0.90f, damageTaken = 1.08f,
                knockResist = 1.12f, stunResist = 1.08f, baseSpeed = 6.55f, sprintSpeed = 9.10f, accel = 13f,
                turn = 17f, staminaDrain = 21f, staminaRegen = 23f, shotPower = 0.92f, tackleCd = 0.88f },
        };

        public static SizeProfile Size(string id)
        {
            for (int i = 0; i < Sizes.Length; i++) if (Sizes[i].id == id) return Sizes[i];
            return Sizes[1];
        }

        public static readonly TeamInfo[] Teams = BuildTeams();
        public static readonly VenueInfo[] Venues = BuildVenues();
        public static readonly ItemInfo[] Items = BuildItems();
        public static readonly KeyMap[] KeyMaps = BuildKeyMaps();

        // Remapeo persistente: 4 jugadores x 10 acciones (KeyCode como int).
        public static int[] DefaultKeyRemap()
        {
            int[] r = new int[KeyMaps.Length * 10];
            for (int s = 0; s < KeyMaps.Length; s++)
            {
                KeyMap m = KeyMaps[s];
                int b = s * 10;
                r[b] = (int)m.up; r[b + 1] = (int)m.down; r[b + 2] = (int)m.left; r[b + 3] = (int)m.right;
                r[b + 4] = (int)m.shoot; r[b + 5] = (int)m.shortPass; r[b + 6] = (int)m.longPass;
                r[b + 7] = (int)m.cross; r[b + 8] = (int)m.sprint; r[b + 9] = (int)m.switchKey;
            }
            return r;
        }

        public static KeyMap[] BuildActiveKeyMaps(int[] remap)
        {
            int[] def = DefaultKeyRemap();
            int[] data = remap != null && remap.Length == def.Length ? remap : def;
            KeyMap[] outMaps = new KeyMap[KeyMaps.Length];
            for (int s = 0; s < KeyMaps.Length; s++)
            {
                KeyMap baseKm = KeyMaps[s];
                int b = s * 10;
                outMaps[s] = new KeyMap
                {
                    label = baseKm.label,
                    up = (KeyCode)data[b], down = (KeyCode)data[b + 1],
                    left = (KeyCode)data[b + 2], right = (KeyCode)data[b + 3],
                    shoot = (KeyCode)data[b + 4], shortPass = (KeyCode)data[b + 5],
                    longPass = (KeyCode)data[b + 6], cross = (KeyCode)data[b + 7],
                    sprint = (KeyCode)data[b + 8], switchKey = (KeyCode)data[b + 9],
                };
            }
            return outMaps;
        }
        public static readonly string[] ItemPool =
        {
            "martillo", "cadena", "extintor", "silla", "casco", "palo", "pavo", "taser",
            "mortadela", "chancla", "ladrillo", "pescado", "sarten", "manguera", "rastrillo",
            "bolillo", "pepino", "globo", "bomba", "banana", "bocina", "cruceta",
        };

        private static readonly Dictionary<string, ItemInfo> ItemMap = BuildItemMap();

        private static Dictionary<string, ItemInfo> BuildItemMap()
        {
            Dictionary<string, ItemInfo> map = new Dictionary<string, ItemInfo>(Items.Length + 1);
            for (int i = 0; i < Items.Length; i++)
            {
                if (Items[i] != null && !string.IsNullOrEmpty(Items[i].id)) map[Items[i].id] = Items[i];
            }
            return map;
        }

        private static TeamInfo[] BuildTeams()
        {
            // Orden de seleccion: 0 Azules SML, 1 Rojos Abericanos, 2 Verdes Panaderas,
            // 3 Amarillos Bucarachester, 4 Rosadas Paisa Fe, 5 Naranjas Callejeras,
            // 6 Morados del Barrio, 7 Dorados del Choco.
            PlayerInfo[] azules =
            {
                P("CILIA PRETEL GALLO", "small", "thin", 0xffe0c8, 0x8a2f3d, 0x2f6df6, 0x2b2b38, 0xff77c8, 8, false, true, 0.94f, "ruleros"),
                P("DAVINCHO CHITO", "normal", "normal", 0x392317, 0x0f0c0a, 0x2f6df6, 0x171d2b, 0xffd23f, 9, false, false, 1.01f, "gorra", true, false, true),
                P("ELSA POLINDO", "small", "thin", 0xffe6d0, 0xd8dce2, 0x2f6df6, 0x2b2b38, 0x8a5a2b, 10, false, true, 0.95f, "rodete", false, false, true, "long"),
                P("AQUILES CASTRO", "big", "fat", 0x4e2f20, 0x141414, 0x2f6df6, 0x101623, 0x38e8ff, 5, false, false, 1.05f, "mascara"),
                P("ROSA MESA", "big", "fat", 0x7a4a33, 0x1a120e, 0x2f6df6, 0x1b2440, 0x38e8ff, 1, true, true, 1.0f, "orejas", false, false, false, "afro"),
            };
            PlayerInfo[] rojos =
            {
                P("VITOR TOLO", "big", "normal", 0xe0b088, 0x24170f, 0xe8352f, 0x1b2436, 0xf5f5f5, 7, false, false, 1.07f, "gorra", false, true),
                P("JORGE NITALES", "small", "thin", 0x4b2d1d, 0x17110c, 0xe8352f, 0x3a4759, 0x5c6b7a, 3, false, false, 0.98f, "visor"),
                P("JUANCA CORRALES", "normal", "normal", 0xf2c9a7, 0x4a3524, 0xe8352f, 0x1f2a44, 0x2e8b57, 11, false, false, 0.98f, "auriculares"),
                P("ANDRES BRAVOLAS", "big", "fat", 0x7a4a33, 0x17110c, 0xe8352f, 0x1b2436, 0xf5f5f5, 14, false, false, 1.12f, "ninguno", true),
                P("LOLA MERA", "small", "normal", 0x3f2619, 0x141210, 0xe8352f, 0x2b1a4a, 0x38e8ff, 1, true, true, 1.0f, "dreads", false, false, false, "afro"),
            };
            PlayerInfo[] verdes =
            {
                P("HETOR TOLEADO RICO", "big", "fat", 0xd0a37c, 0x2a1a12, 0x2fa84f, 0x145c2a, 0xf5f5f5, 7, false, false, 1.04f, "ninguno", false, true, false, "receding"),
                P("JUAN EREXION", "small", "thin", 0x3f2519, 0x100c0a, 0x2fa84f, 0x145c2a, 0x2a2f38, 10, false, false, 1f, "ninguno", false, false, true, "afro"),
                P("LARRY CAPIJA", "normal", "normal", 0xf7d3b5, 0x4a2f1c, 0x2fa84f, 0x145c2a, 0x2a2f38, 5, false, false, 1f, "ninguno", true, false, false, "bald"),
                P("LARRY CANONGA", "big", "fat", 0x5c3622, 0x120e0c, 0x2fa84f, 0x145c2a, 0xf5f5f5, 9, false, false, 1.06f, "ninguno", false, false, false, "straight"),
                P("MARI CONAZO", "small", "normal", 0xffe3cc, 0x2a1a12, 0x2fa84f, 0x145c2a, 0x2a2f38, 1, true, true, 0.95f, "ninguno", false, false, false, "long"),
            };
            PlayerInfo[] amarillos =
            {
                P("ELVER GADURA", "big", "fat", 0x3a2318, 0x0d0b0a, 0xffd23f, 0x8a6a00, 0x2a2f38, 7, false, false, 1f, "ninguno", false, true, false, "afro"),
                P("STEVEN OSO", "big", "fat", 0xffe0c4, 0x6b4a2e, 0xffd23f, 0x8a6a00, 0x2a2f38, 3, false, false, 1f, "ninguno", false, false, true, "straight"),
                P("LUCHIN BOLANOS", "small", "thin", 0x2f1c14, 0x0b0a09, 0xffd23f, 0x8a6a00, 0x2a2f38, 11, false, false, 1.02f, "ninguno", false, false, false, "bald"),
                P("GABRIEL CHOLILLO", "normal", "normal", 0xb57a52, 0x24170f, 0xffd23f, 0x8a6a00, 0x2a2f38, 9, false, false, 1f, "ninguno", true, false, false, "receding"),
                P("YOLA RAYO", "small", "thin", 0x8a5738, 0x1a120e, 0xffd23f, 0x8a6a00, 0x2a2f38, 1, true, true, 0.96f, "ninguno", false, false, false, "bun"),
            };
            PlayerInfo[] rosas =
            {
                P("BENITO CAMELO", "small", "thin", 0xffead4, 0x3a2416, 0xff5b8d, 0x8f1d47, 0x2a2f38, 9, false, false, 1f, "ninguno", false, false, true, "straight"),
                P("ROBERT GALARGA", "big", "fat", 0x3c2318, 0x100c0a, 0xff5b8d, 0x8f1d47, 0x2a2f38, 10, false, false, 1f, "ninguno", false, true, false, "afro"),
                P("YOSITOKO TUKUKA", "normal", "normal", 0x3a2418, 0x0d0b0a, 0xff5b8d, 0x8f1d47, 0x2a2f38, 5, false, true, 1f, "ninguno", false, false, false, "bun"),
                P("AILEN TEJAS", "small", "thin", 0xffe4cf, 0x18110c, 0xff5b8d, 0x8f1d47, 0x2a2f38, 3, false, true, 1f, "ninguno", false, false, false, "straight"),
                P("ELSA CAPUNTA", "big", "fat", 0xd9a077, 0x1a120e, 0xff5b8d, 0x8f1d47, 0x2a2f38, 1, true, true, 0.95f, "ninguno", false, false, false, "long"),
            };
            PlayerInfo[] naranjas =
            {
                P("ALMA MARCELA GOZO", "normal", "normal", 0x5a3521, 0x0e0c0a, 0xff8a2a, 0x8a3d00, 0x2a2f38, 7, false, true, 1f, "ninguno", false, false, false, "bun"),
                P("EMA MARIA RICO", "small", "thin", 0x342017, 0x0c0a09, 0xff8a2a, 0x8a3d00, 0x2a2f38, 10, false, true, 1f, "ninguno", false, false, false, "long"),
                P("ANA LISA MELANO", "normal", "normal", 0xf7d2b2, 0x2a1a12, 0xff8a2a, 0x8a3d00, 0x2a2f38, 5, false, true, 1f, "ninguno", false, false, false, "straight"),
                P("CESAR NOSO", "big", "fat", 0x5a3521, 0x1a120e, 0xff8a2a, 0x8a3d00, 0x2a2f38, 9, false, false, 1f, "ninguno", false, true, false, "afro"),
                P("DEBORA MELO", "big", "fat", 0x5e3a24, 0x120e0c, 0xff8a2a, 0x8a3d00, 0x2a2f38, 1, true, true, 1f, "ninguno", false, false, false, "bun"),
            };
            PlayerInfo[] morados =
            {
                P("ELBA GINON", "small", "thin", 0x6b3f28, 0x14100c, 0x8b5cf6, 0x3b1d7a, 0x2a2f38, 7, false, true, 1f, "ninguno", false, false, false, "long"),
                P("ELVIO LAO", "normal", "normal", 0xc98d63, 0x1a120e, 0x8b5cf6, 0x3b1d7a, 0x2a2f38, 10, false, false, 1f, "ninguno", true, false, false, "receding"),
                P("KERRY COPITO", "small", "thin", 0xf7d2b2, 0x24170f, 0x8b5cf6, 0x3b1d7a, 0x2a2f38, 5, false, true, 1f, "ninguno", false, false, true, "straight"),
                P("ZOILA CERDA", "big", "fat", 0x3a2318, 0x0d0b0a, 0x8b5cf6, 0x3b1d7a, 0x2a2f38, 9, false, true, 1f, "ninguno", false, false, false, "afro"),
                P("MONICA GALINDO", "big", "fat", 0x5e3a24, 0x2a1a12, 0x8b5cf6, 0x3b1d7a, 0x2a2f38, 1, true, true, 1f, "ninguno", false, false, false, "bun"),
            };
            PlayerInfo[] dorados =
            {
                P("PACO GERTE", "big", "fat", 0x4b2d1d, 0x0e0c0a, 0xffb703, 0x8a5a00, 0x2a2f38, 7, false, false, 1f, "ninguno", false, true, false, "afro"),
                P("ROSA MELPITO", "small", "thin", 0xd9a077, 0x120e0c, 0xffb703, 0x8a5a00, 0x2a2f38, 10, false, true, 1f, "ninguno", false, false, false, "long"),
                P("SUSANA ORIA", "normal", "normal", 0x8a5738, 0x2a1a12, 0xffb703, 0x8a5a00, 0x2a2f38, 5, false, true, 1f, "ninguno", false, false, false, "straight"),
                P("TEODORO ELANO", "small", "thin", 0x3a2418, 0x0d0b0a, 0xffb703, 0x8a5a00, 0x2a2f38, 9, false, false, 1f, "ninguno", false, false, true, "bald"),
                P("ROSA MELCACHO", "big", "fat", 0xc98d63, 0x18110c, 0xffb703, 0x8a5a00, 0x2a2f38, 1, true, true, 1f, "ninguno", false, false, false, "bun"),
            };
            return new[]
            {
                Team(1, "AZULES SML", "AZULES", 0x2f6df6, 0x123a8f, 0x6fa2ff, 0x38e8ff, azules),
                Team(0, "ROJOS ABERICANOS", "ROJOS", 0xe8352f, 0x8f1512, 0xff6a5e, 0xffd23f, rojos),
                Team(2, "VERDES PANADERAS", "VERDES", 0x2fa84f, 0x145c2a, 0x7dff9a, 0xffd23f, verdes),
                Team(3, "AMARILLOS BUCARACHESTER", "AMARILLOS", 0xffd23f, 0x8a6a00, 0xffe98a, 0x2f6df6, amarillos),
                Team(4, "ROSADAS PAISA FE", "PAISA FE", 0xff5b8d, 0x8f1d47, 0xff9fbd, 0x38e8ff, rosas),
                Team(5, "NARANJAS CALLEJERAS", "NARANJAS", 0xff8a2a, 0x8a3d00, 0xffc46b, 0xffffff, naranjas),
                Team(6, "MORADOS DEL BARRIO", "MORADOS", 0x8b5cf6, 0x3b1d7a, 0xc4b5fd, 0x38e8ff, morados),
                Team(7, "DORADOS DEL CHOCO", "DORADOS", 0xffb703, 0x8a5a00, 0xffe08a, 0x1b2440, dorados),
            };
        }

        private static VenueInfo V(string id, string name, string full, string sub, int top, int bottom,
            int ground, int court, int wall, int skyline, int accent)
        {
            return new VenueInfo
            {
                id = id, name = name, full = full, sub = sub, skyTop = C(top), skyBottom = C(bottom),
                ground = C(ground), court = C(court), wall = C(wall), skyline = C(skyline), accent = C(accent),
            };
        }

        private static VenueInfo[] BuildVenues()
        {
            return new[]
            {
                V("mercayork", "MercaYork", "MERCA YORK", "La capital del rebusque", 0x0b1830, 0x273c70, 0x263c2e, 0x30343d, 0x56607a, 0x1a2540, 0xffd23f),
                V("popayork", "PopaYork", "POPA YORK", "La ciudad blanca", 0x1e6fbd, 0xd7efff, 0x3d6a48, 0x40444c, 0xe8edf2, 0xcfd6df, 0xffd23f),
                V("caucanistan", "Caucanistan", "CAUCANISTAN", "Corazon de montana", 0x176bb0, 0xd4efff, 0x355f3d, 0x323740, 0x8e94a0, 0x3d6a5a, 0x7dff9a),
                V("guatarilla", "Guatarilla", "GUATARILLA", "Fiestas de mi pueblo", 0x263a72, 0xffad6b, 0x567238, 0x3b3d45, 0xb8a07c, 0x775e4a, 0xff5b8d),
                V("tuquerres", "Tuquerres", "TUQUERRES", "Tierra de volcanes", 0x236aa8, 0xe9f5ff, 0x455d47, 0x343941, 0xd9e4ee, 0x7a8798, 0x8fd4ff),
                V("pichinguillo", "Pichinguillo", "PICHINGUILLO", "Calor de pueblo", 0x27405c, 0x9ab4c4, 0x35584a, 0x2f333b, 0x8b7d68, 0x5d736b, 0x38e8ff),
                V("elchochal", "El Chochal", "EL CHOCHAL", "Finca, guadua y futbol", 0x0d1c14, 0x3f6849, 0x29452b, 0x2f3337, 0x6f6048, 0x274033, 0x9bff5a),
                V("palogrande", "Palo Grande", "PALO GRANDE", "La cancha del palo", 0x1877d2, 0xbfe8ff, 0x4e7a3a, 0x373a3e, 0xa18c63, 0x668a4d, 0xffd23f),
            };
        }

        private static ItemInfo I(string id, string name, string emoji, int color, int uses, float cooldown,
            float range, float arc, float knock, float stun, float damage, string anim, string desc,
            bool projectile = false, float slow = 0f, float ballPower = 0f, bool equip = false,
            bool breakable = false, bool zap = false, bool smoke = false)
        {
            return new ItemInfo
            {
                id = id, name = name, upperName = name.ToUpperInvariant(), emoji = emoji, color = C(color), uses = uses, cooldown = cooldown,
                range = range, arc = arc, knock = knock, stun = stun, damage = damage, slow = slow,
                ballPower = ballPower, projectile = projectile, equip = equip, breakable = breakable,
                zap = zap, smoke = smoke, anim = anim, desc = desc,
            };
        }

        private static ItemInfo[] BuildItems()
        {
            return new[]
            {
                I("martillo", "Martillo", "MARTILLO", 0xffb347, 2, 0.55f, 2.35f, 2.67f, 9.5f, 1.25f, 34f, "swing", "Mazazo con onda de choque. Tambien manda la pelota a la luna.", false, 0f, 18f),
                I("cadena", "Cadena", "CADENA", 0xb9c3d1, 3, 0.45f, 3.3f, 1.57f, 3.5f, 0.45f, 12f, "whip", "Latigo de eslabones: enreda y frena al rival por 2 segundos.", false, 2.3f, 8f),
                I("extintor", "Extintor", "EXTINTOR", 0xff5b4a, 2, 0.7f, 3.6f, 1.73f, 6.5f, 0.35f, 10f, "spray", "Nube de polvo: empuja a todos y deja humo en la cancha.", false, 0f, 9f, false, false, false, true),
                I("silla", "Silla", "SILLA", 0xff8a3d, 1, 0.8f, 2.05f, 2.98f, 13f, 1.9f, 48f, "smash", "Sillazo de barrio. Se rompe, pero vale cada astilla.", false, 0f, 12f, false, true),
                I("casco", "Casco", "CASCO", 0x9be564, 1, 0.4f, 1.7f, 2.5f, 5.5f, 0.7f, 0f, "headbutt", "Te lo pones: aguanta un golpe y despues sirve de cabezazo.", false, 0f, 0f, true),
                I("palo", "Palo Grueso", "PALO", 0xc98b4b, 3, 0.4f, 2.9f, 1.32f, 7f, 0.85f, 22f, "poke", "Alcance largo y castigo corto. El clasico palo grueso del patio.", false, 0f, 12f),
                I("pavo", "Presa de Pavo", "PAVO", 0xd4924a, 2, 0.55f, 2.5f, 2.36f, 7.5f, 1f, 26f, "swing", "Muslo de pavo bien cargado: pega como mazo y alimenta la fiesta.", false, 0f, 14f),
                I("bolillo", "Bolillo de Tombo", "BOLILLO", 0xd0a25a, 3, 0.45f, 2.7f, 1.41f, 8.5f, 1f, 32f, "swing", "Macana de tombo: madera dura, alcance medio y planazo con autoridad.", false, 0f, 18f),
                I("pepino", "Pepino Cohombro Grande", "PEPINO", 0x4caf50, 2, 0.55f, 2.7f, 2.5f, 8f, 1.1f, 28f, "swing", "Cohombro gigante: pega fuerte, incomoda y peligra el ortencio.", false, 0f, 14f),
                I("mortadela", "Mortadela", "MORTADELA", 0xff8fa3, 2, 0.65f, 10f, 1.57f, 5.5f, 1.1f, 20f, "throw", "Embutido volador: pega a distancia y rebota en las patas.", true, 0f, 6f),
                I("taser", "Taser", "TASER", 0xffe14a, 3, 0.55f, 2.7f, 2.2f, 2.2f, 1.8f, 20f, "zap", "Electrocuta al rival por un instante. Bueno, dos.", false, 0f, 4f, false, false, true),
                I("chancla", "Chancla", "CHANCLA", 0x38e8ff, 5, 0.28f, 2.2f, 2.2f, 4.2f, 0.55f, 14f, "slap", "El chancletazo clasico: rapidito, humillante y con poco dano.", false, 0f, 12f),
                I("ladrillo", "Ladrillo", "LADRILLO", 0xc0543a, 1, 0.85f, 2f, 2.67f, 12f, 1.5f, 42f, "smash", "Pesado y brutal. Un solo ladrillazo y se acabo la discusion.", false, 0f, 18f),
                I("pescado", "Pescado", "PESCADO", 0x8fb8d8, 3, 0.45f, 2.7f, 1.73f, 5.2f, 0.9f, 24f, "swing", "Pescado de la plaza: pega rico y deja al rival con olor y freno.", false, 1.1f, 13f),
                I("sarten", "Sarten", "SARTEN", 0xc9d1dc, 2, 0.65f, 2.4f, 2.5f, 9.5f, 1.25f, 36f, "swing", "Sartenazo de hierro. Hace ruido, deja marca y manda la pelota lejos.", false, 0f, 20f),
                I("manguera", "Manguera", "MANGUERA", 0x38d18a, 4, 0.45f, 3.8f, 1.41f, 8f, 0.3f, 8f, "whip", "Alcance largo y poco dano: empuja, moja y deja la cancha resbalosa.", false, 0.6f, 6f),
                I("rastrillo", "Rastrillo", "RASTRILLO", 0xb07a4a, 3, 0.5f, 3f, 1.57f, 6f, 0.9f, 18f, "poke", "Rastrillazo de jardin: peina al rival y le deja la pelota servida.", false, 0f, 9f),
                I("globo", "Globo de Agua", "GLOBO", 0x38bdf8, 2, 0.6f, 4.2f, 2.83f, 5.5f, 0.6f, 8f, "throw", "Globo de agua: moja, empuja y deja resbaladizo al rival.", true, 1.5f, 7f),
                I("bomba", "Bomba de Humo", "BOMBA", 0x9ca3af, 2, 0.7f, 4.4f, 6.28f, 3.5f, 1.1f, 4f, "throw", "Bomba de humo: nube espesa que aturde y desorienta.", true, 0.5f, 5f, false, false, false, true),
                I("bocina", "Bocina", "BOCINA", 0xffd23f, 2, 0.75f, 4.2f, 6.28f, 8.2f, 1.25f, 12f, "shout", "Bocinazo de barrio: aturde a todos los que esten cerca y empuja la pelota y a los rivales.", false, 0f, 18f),
                I("banana", "Cascara de Platano", "BANANA", 0xffe14a, 2, 0.55f, 4.6f, 2.67f, 1.5f, 1.25f, 0f, "throw", "La tiras al piso: queda ahi un rato y hace resbalar al que la pise.", true, 0f, 2f),
                I("cruceta", "Cruceta", "CRUCETA", 0xb8c2d0, 3, 0.62f, 2.85f, 1.73f, 11f, 1.35f, 38f, "swing", "Llave de cruz para desmontar llantas: pesada, metalica y con planazo que manda la pelota lejos.", false, 0f, 17f),
            };
        }

        public static ItemInfo Item(string id)
        {
            if (!string.IsNullOrEmpty(id))
            {
                ItemInfo def;
                if (ItemMap.TryGetValue(id, out def)) return def;
            }
            return Items[0];
        }

        public static string ItemSound(string id)
        {
            switch (id)
            {
                case "martillo": return "hammer";
                case "cadena": return "chain";
                case "extintor": return "spray";
                case "silla": return "chair";
                case "casco": return "helmet";
                case "palo": return "stick";
                case "bolillo": return "baton";
                case "pepino": return "pepino";
                case "taser": return "zap";
                case "chancla": return "slap";
                case "ladrillo": return "brick";
                case "pescado": return "fish";
                case "sarten": return "pan";
                case "manguera": return "hose";
                case "rastrillo": return "rake";
                case "globo": return "splash";
                case "bomba": return "smoke";
                case "bocina": return "horn";
                case "cruceta": return "wrench";
                default: return "hit";
            }
        }

        private static KeyMap K(string label, KeyCode up, KeyCode down, KeyCode left, KeyCode right,
            KeyCode shoot, KeyCode shortP, KeyCode longP, KeyCode cross, KeyCode sprint, KeyCode sw)
        {
            return new KeyMap
            {
                label = label, up = up, down = down, left = left, right = right, shoot = shoot,
                shortPass = shortP, longPass = longP, cross = cross, sprint = sprint, switchKey = sw,
            };
        }

        private static KeyMap[] BuildKeyMaps()
        {
            return new[]
            {
                K("WASD", KeyCode.W, KeyCode.S, KeyCode.A, KeyCode.D, KeyCode.Space, KeyCode.E, KeyCode.R, KeyCode.Q, KeyCode.LeftShift, KeyCode.F),
                K("FLECHAS", KeyCode.UpArrow, KeyCode.DownArrow, KeyCode.LeftArrow, KeyCode.RightArrow, KeyCode.Period, KeyCode.Comma, KeyCode.RightShift, KeyCode.Slash, KeyCode.RightControl, KeyCode.Backslash),
                K("IJKL", KeyCode.I, KeyCode.K, KeyCode.J, KeyCode.L, KeyCode.U, KeyCode.O, KeyCode.Y, KeyCode.P, KeyCode.H, KeyCode.N),
                K("NUMPAD", KeyCode.Keypad8, KeyCode.Keypad5, KeyCode.Keypad4, KeyCode.Keypad6, KeyCode.Keypad0, KeyCode.Keypad1, KeyCode.Keypad2, KeyCode.Keypad3, KeyCode.Keypad7, KeyCode.KeypadPlus),
            };
        }

        public static readonly string[] GoalPhrases =
        {
            "Sacalo marrano", "Yo ya me chume", "Bienvenidos a la Patria Milagro",
            "Hoy me emborracho, picho y peleo", "Te comiste ese gol con papas a la francesa y salsa rosada",
            "Sacale la una", "Hetor Tolazo", "Tocamela a ver, Gabriel", "Sacamela a ver, Gabriel",
            "Ponemela a ver, Gabriel", "Mostramela a ver, Gabriel", "Metemela a ver, Gabriel",
            "Ven a Mbappe y se hacen popo", "Manos de mantequilla", "Se chumo hasta la pecueca",
            "Le rebota una mortadela en las patas", "Cristo Lolaver", "Verdad de Cristo",
            "Un diablo se cayo al agua", "Messi Medio sin Chumar", "Messi Medio sin Campurrear",
            "Boris el Animal", "Ese gol lo grito hasta el perro", "La clavo donde el arquero no madruga",
            "Eso fue un misil con arepa", "Le pego con ganas de cobrar quincena",
            "Hasta el palo se quedo mirando", "Gol de barrio, con polvo y todo",
            "Se metio como el bus en hora pico", "La puso en el unico hueco que habia",
        };

        public static readonly string[] KillPhrases =
        {
            "{k} mando a {p} al hospital", "{p} no se levanta mas",
            "{k} lo borro de la cancha", "{k} se chumo a {p}",
            "{k} le rompio el anuel doble a", "{k} le quebro el ortencio",
            "{k} le desfrangullo el sin esquinas",
        };

        public static readonly string[] CrucetaPickupLines =
        {
            "¿Quién sería el hijueputa para meterle esta cruceta por el culo?",
            "¡Cuidado, le meten esa cruceta en el Ortencio!",
            "¡Cuidado, le dañan el sin esquinas con esa cruceta!",
            "¡{p} te va a meter la cruceta por el Anastasio!",
        };

        public static readonly string[] HitPhrases =
        {
            "Ay bruta, me pegaste muy duro", "Bruusco animal", "Me asombra tu yeguismo",
            "A {p} le gusta que le desfrangullen el Anastasio", "Me descalabraste el cerebelo",
            "Le quebraron el tres narices", "A {p} se le entra el aguita por el patio",
            "{k} a {p} le resmello las natas", "Casi lo deshueva", "Le pegaron por atras",
            "Abelardo gonorrea", "Se chumo hasta la pecueca", "Sacalo, marrano",
            "Manos de mantequilla", "Le rebota una mortadela en las patas",
            "Me desfrangullaste el Anuel doble A", "Me mataste gonorrea",
            "No me vas a dejar tan desfrangullao", "Me florecieron el Anastasio",
            "Me dejaste desfrangullao", "Me desfrangullaste el sin esquinas",
            "La hermana Zulay se fue de culo padre",
        };

        public static readonly string[] CopDownPhrases =
        {
            "Pilas que nos cayeron los Tomson", "Duro con los aguacates",
            "Tombos desgraciados infelices", "Se cayo La Tomba, pilas que nos cayeron los Tomson",
        };

        public static readonly string[] FartPhrases =
        {
            "Salve el alma, porque el cuerpo ya esta podrido", "Cochino hijueputa",
            "Me hizo llorar ese pedo", "Sin cagarse, eso no es leal",
            "Se cagaron y no fue de la risa", "Hacete coger puntos",
            "Se derrando, mano", "Anda limpiate", "El joyeye esta llorando",
            "Si el gato ronrronea es porque quiere leche",
        };

        public static readonly string[] SponsorNames =
        {
            "MECHAS EL OTRO", "LACTEOS BARMELAS", "MASMELOS JALO", "AREPA NOCHAS", "PANADERIA LA OCHO",
        };

        public static readonly string[] ChallengeTitles =
        {
            "GOLES AL ARCO", "AMAGUE CALLEJERO", "GUERRA DE OBJETOS", "AHUYENTA A TROSKY",
            "PLANCHAS CALLEJERAS", "MATON DEL BARRIO", "PASE DE GOL",
        };

        public static readonly string[] AchievementNames =
        {
            "PRIMER GOL", "HAT-TRICK", "MATON", "CAMPEON", "PENALERO", "MURO",
            "RENACIDO", "VIAJERO", "RESBALON", "PLANCHERO", "ASISTIDOR",
        };

        public static readonly string[] AchievementDescs =
        {
            "Meté tu primer gol",
            "Meté 3 goles con un mismo jugador",
            "Hacé 3 bajas con un mismo jugador",
            "Ganá la Copa del Barrio",
            "Ganá una tanda de penales",
            "Ganá un partido con la valla invicta",
            "Que te reviva la enfermera",
            "Jugá en los 8 estadios",
            "Hacé resbalar a un rival con una cáscara de plátano",
            "Acertá 3 planchas en un partido",
            "Dá 3 asistencias en un partido",
        };

        public static string Pick(string[] list)
        {
            if (list == null || list.Length == 0) return "";
            return list[Random.Range(0, list.Length)];
        }

        public static string Fmt(string text, string p = null, string k = null, string i = null)
        {
            if (string.IsNullOrEmpty(text)) return "";
            if (p != null) text = text.Replace("{p}", p);
            if (k != null) text = text.Replace("{k}", k);
            if (i != null) text = text.Replace("{i}", i);
            return text;
        }
    }
}
