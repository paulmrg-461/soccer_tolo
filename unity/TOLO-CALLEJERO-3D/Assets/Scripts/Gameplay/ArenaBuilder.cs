using System.Collections.Generic;
using UnityEngine;

namespace Tolo
{
    // Construye la cancha, arcos, rejas, tribuna y skyline con primitivas
    // procedurales. Reemplaza el constructor WebGL de la version original.
    public static class ArenaBuilder
    {
        private static readonly Color LineWhite = new Color(0.93f, 0.95f, 0.98f, 1f);
        private static readonly Color Asphalt = new Color(0.17f, 0.19f, 0.23f, 1f);

        public static GameObject Build(VenueInfo venue)
        {
            GameObject root = new GameObject("Arena_" + venue.id);
            Transform t = root.transform;

            RenderSettings.ambientLight = Color.Lerp(venue.skyBottom, Color.white, 0.25f) * 0.82f;
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.ExponentialSquared;
            RenderSettings.fogColor = Color.Lerp(venue.skyBottom, venue.skyTop, 0.45f);
            RenderSettings.fogDensity = 0.0038f;

            // Suelo exterior y cancha
            ToloVisuals.Prim(t, PrimitiveType.Cube, "Terreno", new Vector3(0f, -0.16f, 0f), new Vector3(74f, 0.2f, 52f), venue.ground);
            ToloVisuals.Prim(t, PrimitiveType.Cube, "Cancha", new Vector3(0f, -0.06f, 0f), new Vector3(ToloData.HalfL * 2f, 0.12f, ToloData.HalfW * 2f), venue.court);

            BuildLines(t, venue);
            BuildGoal(t, -1, venue);
            BuildGoal(t, 1, venue);
            BuildPerimeter(t, venue);
            BuildStands(t, venue);
            BuildSkyline(t, venue);
            BuildLandmark(t, venue);
            BuildLights(t, venue);

            return root;
        }

        private static void Line(Transform t, string name, float x, float z, float sx, float sz)
        {
            ToloVisuals.Prim(t, PrimitiveType.Cube, name, new Vector3(x, 0.015f, z), new Vector3(sx, 0.025f, sz), LineWhite, 0f, 0.2f);
        }

        private static void BuildLines(Transform t, VenueInfo venue)
        {
            GameObject lines = new GameObject("Lineas");
            lines.transform.SetParent(t, false);
            Transform lt = lines.transform;
            float hl = ToloData.HalfL;
            float hw = ToloData.HalfW;
            Line(lt, "BandaN", 0f, hw, hl * 2f, 0.14f);
            Line(lt, "BandaS", 0f, -hw, hl * 2f, 0.14f);
            Line(lt, "FondoO", -hl, 0f, 0.14f, hw * 2f);
            Line(lt, "FondoE", hl, 0f, 0.14f, hw * 2f);
            Line(lt, "Medio", 0f, 0f, 0.14f, hw * 2f);
            // circulo central aproximado
            for (int i = 0; i < 16; i++)
            {
                float a0 = (i / 16f) * Mathf.PI * 2f;
                float a1 = ((i + 1) / 16f) * Mathf.PI * 2f;
                Vector3 p = new Vector3(Mathf.Cos((a0 + a1) * 0.5f) * 3f, 0.02f, Mathf.Sin((a0 + a1) * 0.5f) * 3f);
                GameObject seg = ToloVisuals.Prim(lt, PrimitiveType.Cube, "Circle", p, new Vector3(0.12f, 0.02f, 1.24f), LineWhite);
                seg.transform.localRotation = Quaternion.Euler(0f, -(a0 + a1) * 0.5f * Mathf.Rad2Deg + 90f, 0f);
            }
            // areas y puntos de penal
            for (int side = -1; side <= 1; side += 2)
            {
                float gx = side * hl;
                float bx = gx - side * 5.2f;
                Line(lt, "AreaFront", bx, 0f, 0.14f, 12.2f);
                Line(lt, "AreaTop", (gx + bx) * 0.5f, 6.1f, 5.2f, 0.14f);
                Line(lt, "AreaBottom", (gx + bx) * 0.5f, -6.1f, 5.2f, 0.14f);
                Line(lt, "AreaChica", gx - side * 2.2f, 0f, 0.12f, 5f);
                float spotX = gx - side * 7.4f;
                ToloVisuals.Prim(lt, PrimitiveType.Cylinder, "PenalSpot", new Vector3(spotX, 0.025f, 0f), new Vector3(0.34f, 0.02f, 0.34f), LineWhite);
            }
            // esquinas
            Color corner = venue.accent;
            for (int sx = -1; sx <= 1; sx += 2)
            {
                for (int sz = -1; sz <= 1; sz += 2)
                {
                    ToloVisuals.Prim(t, PrimitiveType.Cylinder, "CornerFlagPole", new Vector3(sx * hl, 0.75f, sz * hw), new Vector3(0.06f, 0.75f, 0.06f), Color.white);
                    ToloVisuals.Prim(t, PrimitiveType.Cube, "CornerFlag", new Vector3(sx * (hl - 0.28f), 1.38f, sz * hw), new Vector3(0.52f, 0.32f, 0.04f), corner);
                }
            }
        }

        private static void BuildGoal(Transform t, int side, VenueInfo venue)
        {
            GameObject goal = new GameObject(side < 0 ? "ArcoOeste" : "ArcoEste");
            goal.transform.SetParent(t, false);
            Transform g = goal.transform;
            float gx = side * ToloData.HalfL;
            float gw = ToloData.GoalW;
            float gh = ToloData.GoalH;
            Color post = new Color(0.96f, 0.97f, 0.99f, 1f);
            ToloVisuals.Prim(g, PrimitiveType.Cube, "PosteA", new Vector3(gx, gh * 0.5f, gw), new Vector3(0.16f, gh + 0.16f, 0.16f), post, 0.2f, 0.5f);
            ToloVisuals.Prim(g, PrimitiveType.Cube, "PosteB", new Vector3(gx, gh * 0.5f, -gw), new Vector3(0.16f, gh + 0.16f, 0.16f), post, 0.2f, 0.5f);
            ToloVisuals.Prim(g, PrimitiveType.Cube, "Travesano", new Vector3(gx, gh, 0f), new Vector3(0.16f, 0.16f, gw * 2f + 0.16f), post, 0.2f, 0.5f);
            // estructura trasera y red (varillas)
            float backX = gx + side * ToloData.GoalDepth;
            Color net = Color.Lerp(post, venue.wall, 0.35f);
            ToloVisuals.Prim(g, PrimitiveType.Cube, "NetTop", new Vector3((gx + backX) * 0.5f, gh * 0.58f, 0f), new Vector3(ToloData.GoalDepth, 0.05f, gw * 2f), net, 0f, 0.2f).transform.localRotation = Quaternion.Euler(0f, 0f, side * 24f);
            ToloVisuals.Prim(g, PrimitiveType.Cube, "NetBackPostL", new Vector3(backX, gh * 0.5f, gw), new Vector3(0.08f, gh, 0.08f), post);
            ToloVisuals.Prim(g, PrimitiveType.Cube, "NetBackPostR", new Vector3(backX, gh * 0.5f, -gw), new Vector3(0.08f, gh, 0.08f), post);
            ToloVisuals.Prim(g, PrimitiveType.Cube, "NetBackTop", new Vector3(backX, gh, 0f), new Vector3(0.08f, 0.08f, gw * 2f), post);
            for (int i = 1; i <= 5; i++)
            {
                float z = -gw + (gw * 2f) * (i / 6f);
                ToloVisuals.Prim(g, PrimitiveType.Cube, "NetV", new Vector3(backX, gh * 0.5f, z), new Vector3(0.035f, gh, 0.035f), net);
                ToloVisuals.Prim(g, PrimitiveType.Cube, "NetSideV", new Vector3((gx + backX) * 0.5f, gh * 0.42f, gw), new Vector3(0.035f, gh * 0.9f, 0.035f), net);
                ToloVisuals.Prim(g, PrimitiveType.Cube, "NetSideV2", new Vector3((gx + backX) * 0.5f, gh * 0.42f, -gw), new Vector3(0.035f, gh * 0.9f, 0.035f), net);
            }
            for (int i = 1; i <= 3; i++)
            {
                float y = gh * (i / 4f);
                ToloVisuals.Prim(g, PrimitiveType.Cube, "NetH", new Vector3(backX, y, 0f), new Vector3(0.035f, 0.035f, gw * 2f), net);
            }
            // banderines de esquina del arco
            ToloVisuals.Prim(g, PrimitiveType.Cube, "GoalAccent", new Vector3(gx - side * 0.1f, 0.28f, gw + 0.4f), new Vector3(0.06f, 1.1f, 0.06f), venue.accent);
        }

        private static void BuildPerimeter(Transform t, VenueInfo venue)
        {
            GameObject per = new GameObject("Cerramiento");
            per.transform.SetParent(t, false);
            Transform p = per.transform;
            float wallX = ToloData.WallX;
            float wallZ = ToloData.WallZ;
            Color wall = venue.wall;
            Color top = Color.Lerp(wall, venue.accent, 0.25f);

            // laterales
            for (int sz = -1; sz <= 1; sz += 2)
            {
                ToloVisuals.Prim(p, PrimitiveType.Cube, "MuroLateral", new Vector3(0f, 0.72f, sz * wallZ), new Vector3(wallX * 2f + 1.4f, 1.44f, 0.34f), wall);
                ToloVisuals.Prim(p, PrimitiveType.Cube, "RemateLateral", new Vector3(0f, 1.48f, sz * wallZ), new Vector3(wallX * 2f + 1.4f, 0.1f, 0.46f), top);
                // reja superior (postes + barrote)
                for (int i = -7; i <= 7; i++)
                {
                    ToloVisuals.Prim(p, PrimitiveType.Cube, "RejaPoste", new Vector3(i * 2.65f, 2.25f, sz * wallZ), new Vector3(0.08f, 1.5f, 0.08f), top);
                }
                ToloVisuals.Prim(p, PrimitiveType.Cube, "RejaBarrote", new Vector3(0f, 3f, sz * wallZ), new Vector3(wallX * 2f, 0.1f, 0.1f), top);
                // paneles de patrocinadores
                string[] brands = { "SML", "SE VALE TODO", "DEVPAUL", "TOLO CALLEJERO", "BARRIO" };
                Color[] panelCols = { venue.accent, ToloData.C(0xe8352f), ToloData.C(0x2f6df6), ToloData.C(0xffd23f), ToloData.C(0x2fa84f) };
                for (int i = 0; i < 5; i++)
                {
                    float px = -14f + i * 7f;
                    ToloVisuals.Prim(p, PrimitiveType.Cube, "Panel", new Vector3(px, 1.12f, sz * (wallZ - 0.22f)), new Vector3(4.6f, 0.72f, 0.08f), panelCols[i]);
                    ToloVisuals.Prim(p, PrimitiveType.Cube, "PanelBorde", new Vector3(px, 1.12f, sz * (wallZ - 0.26f)), new Vector3(4.15f, 0.42f, 0.03f), Color.Lerp(panelCols[i], Color.black, 0.55f));
                }
            }
            // fondos
            for (int sx = -1; sx <= 1; sx += 2)
            {
                ToloVisuals.Prim(p, PrimitiveType.Cube, "MuroFondo", new Vector3(sx * wallX, 0.86f, 0f), new Vector3(0.34f, 1.72f, wallZ * 2f + 0.6f), wall);
                ToloVisuals.Prim(p, PrimitiveType.Cube, "RemateFondo", new Vector3(sx * wallX, 1.78f, 0f), new Vector3(0.46f, 0.1f, wallZ * 2f + 0.6f), top);
                for (int i = -4; i <= 4; i++)
                {
                    ToloVisuals.Prim(p, PrimitiveType.Cube, "RejaFondo", new Vector3(sx * wallX, 2.55f, i * 2.65f), new Vector3(0.08f, 1.4f, 0.08f), top);
                }
                ToloVisuals.Prim(p, PrimitiveType.Cube, "RejaFondoTop", new Vector3(sx * wallX, 3.28f, 0f), new Vector3(0.1f, 0.1f, wallZ * 2f + 0.6f), top);
                // cartel principal del estadio
                ToloVisuals.Prim(p, PrimitiveType.Cube, "CartelEstadio", new Vector3(sx * (wallX + 0.24f), 1.25f, 0f), new Vector3(0.1f, 0.82f, 8.8f), venue.accent);
                ToloVisuals.Prim(p, PrimitiveType.Cube, "CartelEstadio2", new Vector3(sx * (wallX + 0.3f), 1.25f, 0f), new Vector3(0.06f, 0.54f, 8.1f), Color.Lerp(venue.accent, Color.black, 0.6f));
            }
        }

        private static void BuildStands(Transform t, VenueInfo venue)
        {
            GameObject stands = new GameObject("Tribuna");
            stands.transform.SetParent(t, false);
            Transform s = stands.transform;
            Color seat = Color.Lerp(venue.wall, venue.accent, 0.22f);
            Color dark = Color.Lerp(venue.skyline, Color.black, 0.22f);
            for (int sz = -1; sz <= 1; sz += 2)
            {
                float z0 = sz * 14.1f;
                for (int row = 0; row < 4; row++)
                {
                    float y = 0.8f + row * 0.62f;
                    float z = z0 + sz * row * 0.75f;
                    ToloVisuals.Prim(s, PrimitiveType.Cube, "Grada", new Vector3(0f, y, z), new Vector3(33f, 0.55f, 0.85f), Color.Lerp(dark, seat, row * 0.16f));
                }
                // cabecera de tribuna
                ToloVisuals.Prim(s, PrimitiveType.Cube, "TechoTribuna", new Vector3(0f, 4.15f, z0 + sz * 1.7f), new Vector3(35f, 0.18f, 3.4f), dark);
                for (int c = -6; c <= 6; c += 2)
                {
                    ToloVisuals.Prim(s, PrimitiveType.Cylinder, "Pilar", new Vector3(c * 2.7f, 2.5f, z0 + sz * 3f), new Vector3(0.16f, 2.5f, 0.16f), dark);
                }
                // hinchada: bloques de colores
                Color[] cols = { venue.accent, ToloData.C(0xe8352f), ToloData.C(0x2f6df6), ToloData.C(0xffd23f), ToloData.C(0x2fa84f), Color.white };
                for (int i = 0; i < 34; i++)
                {
                    float x = -16f + (i % 17) * 2f + ((i / 17) * 0.9f);
                    int row = i % 4;
                    float y = 1.25f + row * 0.62f;
                    float z = z0 + sz * (row * 0.75f + 0.05f);
                    Color c = cols[(i * 7 + (sz + 1) * 3) % cols.Length];
                    GameObject fan = ToloVisuals.Prim(s, PrimitiveType.Sphere, "Hincha", new Vector3(x, y + 0.18f, z), new Vector3(0.34f, 0.46f, 0.32f), c);
                    fan.transform.localRotation = Quaternion.Euler(0f, (i * 37) % 360, 0f);
                    ToloVisuals.Prim(fan.transform, PrimitiveType.Sphere, "Cabeza", new Vector3(0f, 0.92f, 0f), new Vector3(0.62f, 0.62f, 0.62f), Color.Lerp(c, venue.skyline, 0.45f));
                }
            }
        }

        private static void BuildSkyline(Transform t, VenueInfo venue)
        {
            GameObject sky = new GameObject("Skyline");
            sky.transform.SetParent(t, false);
            Transform s = sky.transform;
            Color baseCol = venue.skyline;
            Color winCol = venue.accent;
            Vector3[] spots =
            {
                new Vector3(-29f, 0f, -17f), new Vector3(-21f, 0f, -19f), new Vector3(-10f, 0f, -20f),
                new Vector3(1f, 0f, -21f), new Vector3(12f, 0f, -19.5f), new Vector3(23f, 0f, -18f),
                new Vector3(31f, 0f, -15f), new Vector3(-32f, 0f, 2f), new Vector3(32f, 0f, 5f),
                new Vector3(-31f, 0f, 17f), new Vector3(29f, 0f, 18f), new Vector3(-17f, 0f, 20f),
                new Vector3(0f, 0f, 22f), new Vector3(17f, 0f, 20f),
            };
            for (int i = 0; i < spots.Length; i++)
            {
                float h = 7f + ((i * 7 + 3) % 9) * 1.5f;
                float w = 5f + ((i * 5) % 4) * 1.2f;
                float d = 5f + ((i * 3) % 3) * 1.4f;
                Vector3 p = spots[i] + new Vector3(0f, h * 0.5f, 0f);
                Color c = Color.Lerp(baseCol, Color.black, 0.12f + (i % 3) * 0.09f);
                GameObject b = ToloVisuals.Prim(s, PrimitiveType.Cube, "Edificio", p, new Vector3(w, h, d), c);
                // fila de ventanas encendidas
                int cols = 3;
                int rows = Mathf.Max(2, (int)(h / 2.1f));
                for (int r = 0; r < rows; r++)
                {
                    for (int cidx = 0; cidx < cols; cidx++)
                    {
                        if (((r + cidx + i) % 3) == 1) continue;
                        float wy = -h * 0.5f + 0.9f + r * (h - 1.6f) / Mathf.Max(1, rows - 1);
                        float wx = -w * 0.32f + cidx * w * 0.32f;
                        ToloVisuals.Prim(b.transform, PrimitiveType.Cube, "Ventana", new Vector3(wx, wy, -d * 0.5f - 0.03f), new Vector3(0.62f, 0.72f, 0.06f), Color.Lerp(winCol, Color.white, 0.25f), 0f, 0.2f);
                    }
                }
            }
            // arboles/palmas alrededor
            for (int i = 0; i < 8; i++)
            {
                float a = i * Mathf.PI * 2f / 8f + 0.3f;
                float x = Mathf.Cos(a) * 24.5f;
                float z = Mathf.Sin(a) * 19.5f;
                if (Mathf.Abs(x) < 19f && Mathf.Abs(z) < 15f) continue;
                ToloVisuals.Prim(s, PrimitiveType.Cylinder, "Tronco", new Vector3(x, 1.5f, z), new Vector3(0.32f, 1.5f, 0.32f), ToloData.C(0x5a3d25));
                ToloVisuals.Prim(s, PrimitiveType.Sphere, "Copa", new Vector3(x, 3.6f, z), new Vector3(3.2f, 2.4f, 3.2f), ToloData.C(0x2f8f4e));
            }
        }

        private static void BuildLandmark(Transform t, VenueInfo venue)
        {
            string id = venue.id;
            if (id == "palogrande")
            {
                // El palo gigante del barrio
                ToloVisuals.Prim(t, PrimitiveType.Cylinder, "PaloGrande", new Vector3(-27f, 7f, 16f), new Vector3(2.4f, 7f, 2.4f), ToloData.C(0x6d4828));
                ToloVisuals.Prim(t, PrimitiveType.Sphere, "CopaPalo", new Vector3(-27f, 15f, 16f), new Vector3(13f, 8f, 13f), ToloData.C(0x3f9a4e));
                ToloVisuals.Prim(t, PrimitiveType.Sphere, "CopaPalo2", new Vector3(-22f, 13f, 18f), new Vector3(8f, 6f, 8f), ToloData.C(0x54b85e));
            }
            else if (id == "guatarilla")
            {
                // banderines de fiesta
                Color[] cols = { ToloData.C(0xff5b8d), ToloData.C(0xffd23f), ToloData.C(0x38e8ff), ToloData.C(0x2fa84f), ToloData.C(0xff8a2a) };
                for (int i = 0; i < 12; i++)
                {
                    Vector3 p = new Vector3(-15f + i * 2.7f, 5.8f + Mathf.Sin(i * 0.8f) * 0.6f, 15.8f);
                    GameObject flag = ToloVisuals.Prim(t, PrimitiveType.Cube, "Banderin", p, new Vector3(1.1f, 0.85f, 0.05f), cols[i % cols.Length]);
                    flag.transform.localRotation = Quaternion.Euler(0f, 0f, 22f);
                }
            }
            else if (id == "popayork")
            {
                // Iglesia blanca
                ToloVisuals.Prim(t, PrimitiveType.Cube, "Iglesia", new Vector3(25f, 3.4f, 16f), new Vector3(7f, 6.8f, 5f), Color.white);
                ToloVisuals.Prim(t, PrimitiveType.Cube, "TorreIglesia", new Vector3(25f, 5.2f, 17.4f), new Vector3(2.4f, 10.4f, 2.4f), Color.white);
                ToloVisuals.Prim(t, PrimitiveType.Cube, "TechoIglesia", new Vector3(25f, 10.6f, 17.4f), new Vector3(3f, 0.5f, 3f), venue.accent);
            }
            else if (id == "mercayork")
            {
                // letrero luminoso de la capital
                ToloVisuals.Prim(t, PrimitiveType.Cube, "LetreroNeon", new Vector3(25f, 6.2f, 15f), new Vector3(9f, 1.4f, 0.25f), ToloData.C(0xffd23f));
                ToloVisuals.Prim(t, PrimitiveType.Cylinder, "PosteNeonL", new Vector3(21f, 3.1f, 15f), new Vector3(0.2f, 3.1f, 0.2f), ToloData.C(0x1a2540));
                ToloVisuals.Prim(t, PrimitiveType.Cylinder, "PosteNeonR", new Vector3(29f, 3.1f, 15f), new Vector3(0.2f, 3.1f, 0.2f), ToloData.C(0x1a2540));
            }
            else if (id == "caucanistan" || id == "tuquerres")
            {
                // montanas de fondo
                for (int i = 0; i < 5; i++)
                {
                    Vector3 p = new Vector3(-30f + i * 15f, 3.2f, -28f);
                    ToloVisuals.Prim(t, PrimitiveType.Sphere, "Montana", p, new Vector3(24f, 12f + (i % 2) * 4f, 16f), Color.Lerp(venue.ground, Color.black, 0.3f));
                    if (id == "tuquerres")
                    {
                        ToloVisuals.Prim(t, PrimitiveType.Sphere, "Nieve", p + new Vector3(0f, 4.4f, 0f), new Vector3(8f, 3.2f, 5f), Color.white);
                    }
                }
            }
            else if (id == "elchochal" || id == "pichinguillo")
            {
                // finca / palmas
                for (int i = 0; i < 6; i++)
                {
                    float x = -28f + i * 11f;
                    float z = 20f;
                    ToloVisuals.Prim(t, PrimitiveType.Cylinder, "Palma", new Vector3(x, 3.3f, z), new Vector3(0.35f, 3.3f, 0.35f), ToloData.C(0x6b4a2b));
                    for (int k = 0; k < 5; k++)
                    {
                        GameObject hoja = ToloVisuals.Prim(t, PrimitiveType.Cube, "Hoja", new Vector3(x + (k - 2) * 0.6f, 6.8f, z + Mathf.Sin(k) * 0.3f), new Vector3(0.36f, 0.12f, 3.1f), ToloData.C(0x2f8f4e));
                        hoja.transform.localRotation = Quaternion.Euler(18f, k * 65f, 0f);
                    }
                }
            }
        }

        private static void BuildLights(Transform t, VenueInfo venue)
        {
            GameObject sunGo = new GameObject("LuzPrincipal");
            sunGo.transform.SetParent(t, false);
            sunGo.transform.localRotation = Quaternion.Euler(48f, -35f, 0f);
            Light sun = sunGo.AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.color = Color.Lerp(Color.white, venue.accent, 0.12f);
            sun.intensity = 1.15f;
            // Sin shadow maps: el estadio y los personajes usan sombras blob baratas.
            sun.shadows = LightShadows.None;
            sun.shadowStrength = 0f;

            // torres de luz en las esquinas
            for (int sx = -1; sx <= 1; sx += 2)
            {
                for (int sz = -1; sz <= 1; sz += 2)
                {
                    float x = sx * 21f;
                    float z = sz * 14.5f;
                    ToloVisuals.Prim(t, PrimitiveType.Cylinder, "TorreLuz", new Vector3(x, 4.5f, z), new Vector3(0.22f, 4.5f, 0.22f), ToloData.C(0x2a303c));
                    ToloVisuals.Prim(t, PrimitiveType.Cube, "PanelLuz", new Vector3(x, 9.2f, z), new Vector3(2.4f, 0.5f, 0.25f), Color.Lerp(Color.white, venue.accent, 0.25f));
                    GameObject lg = new GameObject("LuzCancha");
                    lg.transform.SetParent(t, false);
                    lg.transform.localPosition = new Vector3(x * 0.7f, 8f, z * 0.65f);
                    Light l = lg.AddComponent<Light>();
                    l.type = LightType.Point;
                    l.range = 34f;
                    l.intensity = 1.25f;
                    l.color = Color.Lerp(Color.white, venue.accent, 0.3f);
                    l.shadows = LightShadows.None;
                    l.renderMode = LightRenderMode.ForceVertex;
                }
            }
        }
    }
}
