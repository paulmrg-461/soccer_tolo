using UnityEngine;

namespace Tolo
{
    // Enfermera del barrio que llega a curar al caido. Si la asustan, sale corriendo.
    public class ToloNurse
    {
        public ToloPlayer target;
        public Vector3 pos;
        public float x;
        public float z;
        public float exitX;
        public float exitZ;
        public float side;
        public string phase = "walk";
        public float timer;
        public float speed = 5.4f;
        public bool scared;
        public bool removed;
        public float t;
        public GameObject go;
        public Transform tRoot;
        public Transform legL, legR, armL, armR, head;
        public float walkPhase;

        public void Build(Transform parent, float startX, float startZ, ToloPlayer target)
        {
            this.target = target;
            x = startX;
            z = startZ;
            side = target.pos.z >= 0f ? 1f : -1f;
            exitX = startX;
            exitZ = side * (ToloData.WallZ + 3.2f);
            pos = new Vector3(x, 0f, z);

            go = new GameObject("Enfermera");
            go.transform.SetParent(parent, false);
            tRoot = go.transform;
            Color uniform = ToloData.C(0xf7f9fc);
            Color apron = ToloData.C(0xff7fa8);
            Color skin = ToloData.C(0xf2c9a7);
            Color hair = ToloData.C(0x2a1a12);

            legL = ToloVisuals.Prim(tRoot, PrimitiveType.Capsule, "PiernaL", new Vector3(-0.14f, 0.4f, 0f), new Vector3(0.14f, 0.4f, 0.14f), skin).transform;
            legR = ToloVisuals.Prim(tRoot, PrimitiveType.Capsule, "PiernaR", new Vector3(0.14f, 0.4f, 0f), new Vector3(0.14f, 0.4f, 0.14f), skin).transform;
            ToloVisuals.Prim(tRoot, PrimitiveType.Cube, "Vestido", new Vector3(0f, 1.0f, 0f), new Vector3(0.52f, 0.72f, 0.34f), uniform);
            ToloVisuals.Prim(tRoot, PrimitiveType.Cube, "Delantal", new Vector3(0f, 1.0f, 0.18f), new Vector3(0.36f, 0.5f, 0.04f), apron);
            ToloVisuals.Prim(tRoot, PrimitiveType.Cube, "Cruz", new Vector3(0f, 1.08f, 0.21f), new Vector3(0.16f, 0.05f, 0.02f), ToloData.C(0xe8352f));
            ToloVisuals.Prim(tRoot, PrimitiveType.Cube, "Cruz2", new Vector3(0f, 1.08f, 0.215f), new Vector3(0.05f, 0.16f, 0.02f), ToloData.C(0xe8352f));
            armL = ToloVisuals.Prim(tRoot, PrimitiveType.Capsule, "BrazoL", new Vector3(-0.33f, 1.12f, 0f), new Vector3(0.13f, 0.34f, 0.13f), uniform).transform;
            armR = ToloVisuals.Prim(tRoot, PrimitiveType.Capsule, "BrazoR", new Vector3(0.33f, 1.12f, 0f), new Vector3(0.13f, 0.34f, 0.13f), uniform).transform;
            head = ToloVisuals.Prim(tRoot, PrimitiveType.Sphere, "Cabeza", new Vector3(0f, 1.58f, 0f), new Vector3(0.36f, 0.38f, 0.36f), skin).transform;
            ToloVisuals.Prim(head, PrimitiveType.Sphere, "Pelo", new Vector3(0f, 0.2f, -0.05f), new Vector3(1.0f, 0.72f, 1.0f), hair);
            ToloVisuals.Prim(head, PrimitiveType.Cube, "Cofia", new Vector3(0f, 0.46f, 0.05f), new Vector3(0.95f, 0.32f, 0.95f), uniform);
            ToloVisuals.Prim(head, PrimitiveType.Cube, "CofiaCruz", new Vector3(0f, 0.46f, 0.5f), new Vector3(0.08f, 0.2f, 0.04f), ToloData.C(0xe8352f));
            ToloVisuals.Prim(tRoot, PrimitiveType.Cube, "Botiquin", new Vector3(0.42f, 1.08f, 0.12f), new Vector3(0.26f, 0.22f, 0.14f), ToloData.C(0xff4b42));
            ToloVisuals.Prim(tRoot, PrimitiveType.Cylinder, "Sombra", new Vector3(0f, 0.03f, 0f), new Vector3(0.72f, 0.012f, 0.72f), new Color(0f, 0f, 0f, 1f), 0f, 0.05f);
            tRoot.position = pos;
        }

        public void Update(float dt, ToloGame game)
        {
            if (removed) return;
            t += dt;
            if (timer > 0f) timer -= dt;

            // si el objetivo se levanto solo, la enfermera se va
            if (phase == "walk" && (target == null || !target.dead))
            {
                phase = "leave";
                exitZ = side * (ToloData.WallZ + 3.2f);
            }
            if (phase == "leave" && timer <= 0f)
            {
                // marcamos para retirar
            }

            // asustada por una plancha o golpe cercano
            if (!scared && phase != "leave")
            {
                for (int i = 0; i < game.players.Count; i++)
                {
                    ToloPlayer p = game.players[i];
                    if (p.dead || p.tackleTimer <= 0f) continue;
                    float dx0 = p.pos.x - x;
                    float dz0 = p.pos.z - z;
                    if (dx0 * dx0 + dz0 * dz0 < 1.3f * 1.3f)
                    {
                        game.HitNurse(this, p, "tackle");
                        break;
                    }
                }
            }

            if (phase == "walk")
            {
                float dx = target.pos.x - x;
                float dz = target.pos.z - z;
                float d = Mathf.Sqrt(dx * dx + dz * dz);
                if (d < 1.3f)
                {
                    phase = "heal";
                    timer = 1.15f;
                    game.audioMgr.Play("heal", 0.9f);
                    game.Say("¡JERINGA Y BOTIQUIN!", (target != null ? target.name : "") + " vuelve a la cancha", "info");
                }
                else
                {
                    float step = Mathf.Min(d, speed * dt);
                    x += dx / d * step;
                    z += dz / d * step;
                    if (tRoot != null) tRoot.rotation = Quaternion.Euler(0f, Mathf.Atan2(dx, dz) * Mathf.Rad2Deg, 0f);
                }
            }
            else if (phase == "heal")
            {
                if (target != null)
                {
                    float dx = target.pos.x - x;
                    float dz = target.pos.z - z;
                    if (tRoot != null) tRoot.rotation = Quaternion.Euler(0f, Mathf.Atan2(dx, dz) * Mathf.Rad2Deg, 0f);
                }
                if (timer <= 0f)
                {
                    if (target != null && target.dead)
                    {
                        target.Revive(target.pos, 0.65f);
                        if (target.humanSlot >= 0) game.UnlockAchievement(6);
                        game.Say("¡CURADO!", target.name + " volvio a la cancha con el botiquin", "save");
                        game.audioMgr.Play("goal", 0.35f);
                    }
                    phase = "leave";
                    exitZ = side * (ToloData.WallZ + 3.2f);
                    exitX = x;
                }
            }
            else if (phase == "leave")
            {
                float dx = exitX - x;
                float dz = exitZ - z;
                float d = Mathf.Sqrt(dx * dx + dz * dz);
                if (d > 0.05f)
                {
                    float sp = speed * (scared ? 1.65f : 1.25f);
                    float step = Mathf.Min(d, sp * dt);
                    x += dx / d * step;
                    z += dz / d * step;
                    if (tRoot != null) tRoot.rotation = Quaternion.Euler(0f, Mathf.Atan2(dx, dz) * Mathf.Rad2Deg, 0f);
                }
                if (Mathf.Abs(z) > ToloData.WallZ + 2.4f || Mathf.Abs(x) > ToloData.WallX + 2f)
                {
                    removed = true;
                }
            }

            pos = new Vector3(x, 0f, z);
            if (tRoot != null)
            {
                float bobY = phase == "walk" || phase == "leave" ? Mathf.Abs(Mathf.Sin(t * 11f)) * 0.04f : 0f;
                tRoot.position = new Vector3(x, bobY, z);
                walkPhase += dt * 11f;
                float sw = (phase == "walk" || phase == "leave") ? Mathf.Sin(walkPhase) * 34f : 0f;
                if (legL != null) legL.localRotation = Quaternion.Euler(sw, 0f, 0f);
                if (legR != null) legR.localRotation = Quaternion.Euler(-sw, 0f, 0f);
                float arm = phase == "heal" ? -70f : -sw * 0.7f;
                if (armL != null) armL.localRotation = Quaternion.Euler(arm, 0f, -5f);
                if (armR != null) armR.localRotation = Quaternion.Euler(arm, 0f, 5f);
                if (head != null) head.localPosition = new Vector3(0f, 1.58f + Mathf.Sin(t * 5f) * 0.015f, 0f);
            }
        }

        public void Dispose()
        {
            if (go != null) Object.Destroy(go);
            go = null;
            removed = true;
        }
    }
}
