using UnityEngine;

namespace Tolo
{
    // Trosky, el perro del barrio: entra a la cancha, roba la pelota y se la lleva.
    // Si lo golpean suelta la pelota; si le bajan la vida, queda fuera un rato.
    public class ToloDog
    {
        public bool active;
        public bool dead;
        public bool carrying;
        public float x;
        public float z;
        public Vector3 pos;
        public float dir = 1f;
        public float fx = 0f;
        public float fz = 0f;
        public float hp = 45f;
        public float maxHp = 45f;
        public float stunTimer;
        public float deadTimer;
        public float carryTime;
        public float exitX;
        public float exitZ;
        public float speed = 5.2f;
        public float lineCd;
        public float attackCd;
        public float t;
        public float spawnTimer = 24f;
        public float legPhase;
        public GameObject go;
        public Transform tRoot;
        public Transform body;
        public Transform head;
        public Transform legFL, legFR, legBL, legBR;
        public Transform tail;
        private float yOffset;
        private GlbModel glb;
        private float glbAnimTime;
        private bool glbDeadStarted;

        public void Build(Transform parent)
        {
            go = new GameObject("Trosky");
            go.transform.SetParent(parent, false);
            tRoot = go.transform;

            // Modelo GLB original con skin + animaciones Gallop/Idle/Death.
            glb = GlbLoader.Spawn("Models/dog_shiba", "Tolo/Lit");
            if (glb != null)
            {
                glb.root.transform.SetParent(tRoot, false);
                glb.root.transform.localPosition = Vector3.zero;
                glb.root.transform.localRotation = Quaternion.identity;
                glb.FitAnimal(1.55f);
                glb.ApplyClipContains("Idle", 0f, true);
                ToloVisuals.Prim(tRoot, PrimitiveType.Cylinder, "Sombra", new Vector3(0f, 0.035f, 0f), new Vector3(0.9f, 0.012f, 1.2f), new Color(0f, 0f, 0f, 1f), 0f, 0.05f);
                go.SetActive(false);
                return;
            }

            Color brown = ToloData.C(0xc98b4b);
            Color light = ToloData.C(0xf0d3a8);
            Color dark = ToloData.C(0x3a2416);

            body = ToloVisuals.Prim(tRoot, PrimitiveType.Capsule, "Cuerpo", new Vector3(0f, 0.62f, 0f), new Vector3(0.42f, 0.55f, 0.46f), brown).transform;
            body.localRotation = Quaternion.Euler(90f, 0f, 0f);
            head = ToloVisuals.Prim(tRoot, PrimitiveType.Sphere, "Cabeza", new Vector3(0f, 0.98f, 0.52f), new Vector3(0.42f, 0.42f, 0.42f), brown).transform;
            ToloVisuals.Prim(head, PrimitiveType.Cube, "Hocico", new Vector3(0f, -0.12f, 0.45f), new Vector3(0.62f, 0.5f, 0.62f), light);
            ToloVisuals.Prim(head, PrimitiveType.Sphere, "Nariz", new Vector3(0f, -0.1f, 0.8f), new Vector3(0.24f, 0.22f, 0.24f), dark);
            GameObject earL = ToloVisuals.Prim(head, PrimitiveType.Cube, "OrejaL", new Vector3(-0.32f, 0.42f, -0.05f), new Vector3(0.3f, 0.5f, 0.16f), dark);
            earL.transform.localRotation = Quaternion.Euler(0f, 0f, -22f);
            GameObject earR = ToloVisuals.Prim(head, PrimitiveType.Cube, "OrejaR", new Vector3(0.32f, 0.42f, -0.05f), new Vector3(0.3f, 0.5f, 0.16f), dark);
            earR.transform.localRotation = Quaternion.Euler(0f, 0f, 22f);
            ToloVisuals.Prim(head, PrimitiveType.Sphere, "OjoL", new Vector3(-0.2f, 0.14f, 0.4f), new Vector3(0.11f, 0.11f, 0.11f), dark);
            ToloVisuals.Prim(head, PrimitiveType.Sphere, "OjoR", new Vector3(0.2f, 0.14f, 0.4f), new Vector3(0.11f, 0.11f, 0.11f), dark);
            ToloVisuals.Prim(tRoot, PrimitiveType.Cylinder, "Collar", new Vector3(0f, 0.86f, 0.34f), new Vector3(0.46f, 0.06f, 0.46f), ToloData.C(0xff4b42));

            legFL = ToloVisuals.Prim(tRoot, PrimitiveType.Capsule, "PataFL", new Vector3(-0.2f, 0.26f, 0.3f), new Vector3(0.13f, 0.3f, 0.13f), brown).transform;
            legFR = ToloVisuals.Prim(tRoot, PrimitiveType.Capsule, "PataFR", new Vector3(0.2f, 0.26f, 0.3f), new Vector3(0.13f, 0.3f, 0.13f), brown).transform;
            legBL = ToloVisuals.Prim(tRoot, PrimitiveType.Capsule, "PataBL", new Vector3(-0.2f, 0.26f, -0.3f), new Vector3(0.13f, 0.3f, 0.13f), brown).transform;
            legBR = ToloVisuals.Prim(tRoot, PrimitiveType.Capsule, "PataBR", new Vector3(0.2f, 0.26f, -0.3f), new Vector3(0.13f, 0.3f, 0.13f), brown).transform;
            tail = ToloVisuals.Prim(tRoot, PrimitiveType.Capsule, "Cola", new Vector3(0f, 0.85f, -0.48f), new Vector3(0.11f, 0.34f, 0.11f), brown).transform;
            tail.localRotation = Quaternion.Euler(-38f, 0f, 0f);
            ToloVisuals.Prim(tRoot, PrimitiveType.Cylinder, "Sombra", new Vector3(0f, 0.035f, 0f), new Vector3(0.9f, 0.012f, 1.2f), new Color(0f, 0f, 0f, 1f), 0f, 0.05f);
            go.SetActive(false);
        }

        public void Reset()
        {
            active = false;
            dead = false;
            carrying = false;
            carryTime = 0f;
            hp = maxHp;
            stunTimer = 0f;
            deadTimer = 0f;
            lineCd = 0f;
            attackCd = 0f;
            spawnTimer = 24f;
            if (go != null) go.SetActive(false);
        }

        public void Spawn(ToloGame game)
        {
            int side = ToloMath.RandInt(0, 4);
            if (side == 0) { x = -ToloData.HalfL - 3f; z = ToloMath.Rand(-7f, 7f); }
            else if (side == 1) { x = ToloData.HalfL + 3f; z = ToloMath.Rand(-7f, 7f); }
            else if (side == 2) { x = ToloMath.Rand(-9f, 9f); z = -ToloData.HalfW - 3f; }
            else { x = ToloMath.Rand(-9f, 9f); z = ToloData.HalfW + 3f; }
            active = true;
            dead = false;
            hp = maxHp;
            stunTimer = 0f;
            carrying = false;
            carryTime = 0f;
            lineCd = 0f;
            deadTimer = 0f;
            speed = ToloMath.Rand(4.6f, 6.4f);
            fx = 0f;
            fz = 0f;
            t = 0f;
            pos = new Vector3(x, 0f, z);
            if (go != null) go.SetActive(true);
            if (tRoot != null)
            {
                tRoot.position = pos;
                tRoot.rotation = Quaternion.identity;
            }
            game.audioMgr.Play("bark", 0.9f);
            game.Say(ToloData.Pick(ToloGame.DogSpawn), "TROSKY", "info");
            game.audioMgr.Play("crowd", 0.25f);
        }

        public void Grab(ToloGame game)
        {
            if (carrying || dead) return;
            carrying = true;
            carryTime = 0f;
            if (ToloMath.Chance(0.5f))
            {
                exitX = (ToloMath.Chance(0.5f) ? 1f : -1f) * (ToloData.HalfL + 1.8f);
                exitZ = Mathf.Clamp(z + ToloMath.Rand(-5f, 5f), -ToloData.HalfW + 2f, ToloData.HalfW - 2f);
            }
            else
            {
                exitZ = (ToloMath.Chance(0.5f) ? 1f : -1f) * (ToloData.HalfW + 1.8f);
                exitX = Mathf.Clamp(x + ToloMath.Rand(-7f, 7f), -ToloData.HalfL + 2f, ToloData.HalfL - 2f);
            }
            game.ball.vel = Vector3.zero;
            game.ball.lastTouch = null;
            game.ball.looseTimer = 0.8f;
            game.ClearPossession();
            game.audioMgr.Play("bark", 0.8f);
            game.Say(ToloData.Pick(ToloGame.DogSteal), "TROSKY", "info");
        }

        public void DropBall(ToloGame game, float nx = 0f, float nz = 0f, bool inward = false)
        {
            if (!carrying) return;
            carrying = false;
            float bx = Mathf.Clamp(x + fx * 0.65f, -ToloData.HalfL + 0.7f, ToloData.HalfL - 0.7f);
            float bz = Mathf.Clamp(z + fz * 0.65f, -ToloData.HalfW + 0.7f, ToloData.HalfW - 0.7f);
            game.ball.pos = new Vector3(bx, 0.55f, bz);
            game.ball.prev = game.ball.pos;
            float px = inward ? -fx : nx;
            float pz = inward ? -fz : nz;
            game.ball.vel = new Vector3(px * 6f + ToloMath.Rand(-2f, 2f), 2.6f, pz * 6f + ToloMath.Rand(-2f, 2f));
            game.ball.lastTouch = null;
            game.ball.lastKicker = null;
            game.ball.looseTimer = 0.55f;
            game.ball.goalCooldown = Mathf.Max(game.ball.goalCooldown, 0.25f);
            game.ball.Sync();
        }

        public void Escape(ToloGame game)
        {
            DropBall(game, 0f, 0f, true);
            active = false;
            carrying = false;
            dead = false;
            if (go != null) go.SetActive(false);
            spawnTimer = ToloMath.Rand(22f, 38f);
        }

        public void Update(float dt, ToloGame game)
        {
            if (!active)
            {
                spawnTimer -= dt;
                if (spawnTimer <= 0f && game.state == ToloGame.StatePlay) Spawn(game);
                return;
            }
            if (lineCd > 0f) lineCd = Mathf.Max(0f, lineCd - dt);
            if (attackCd > 0f) attackCd = Mathf.Max(0f, attackCd - dt);
            if (dead)
            {
                deadTimer -= dt;
                if (deadTimer <= 0f)
                {
                    active = false;
                    if (go != null) go.SetActive(false);
                    spawnTimer = ToloMath.Rand(22f, 38f);
                }
                return;
            }
            float startX = x;
            float startZ = z;
            t += dt;

            if (stunTimer > 0f)
            {
                stunTimer = Mathf.Max(0f, stunTimer - dt);
            }
            else
            {
                bool fled = false;
                if (game.fartZones != null)
                {
                    for (int i = 0; i < game.fartZones.Count; i++)
                    {
                        ToloFartZone z0 = game.fartZones[i];
                        float fdx = x - z0.x;
                        float fdz = z - z0.z;
                        float fd = Mathf.Sqrt(fdx * fdx + fdz * fdz);
                        if (fd >= 4.4f) continue;
                        fx = fd > 0.01f ? fdx / fd : 1f;
                        fz = fd > 0.01f ? fdz / fd : 0f;
                        x += fx * speed * 1.5f * dt;
                        z += fz * speed * 1.5f * dt;
                        if (carrying) DropBall(game, fx, fz);
                        fled = true;
                        break;
                    }
                }
                if (!fled)
                {
                    float tx = carrying ? exitX : game.ball.pos.x;
                    float tz = carrying ? exitZ : game.ball.pos.z;
                    float dx = tx - x;
                    float dz = tz - z;
                    float dist = Mathf.Sqrt(dx * dx + dz * dz);
                    if (dist > 0.01f)
                    {
                        fx = dx / dist;
                        fz = dz / dist;
                        dir = fx >= 0f ? 1f : -1f;
                        float sp = carrying ? speed * 1.15f : speed;
                        x += fx * sp * dt;
                        z += fz * sp * dt;
                    }
                    if (carrying)
                    {
                        carryTime += dt;
                        game.ball.pos = new Vector3(x + fx * 0.42f, 0.5f + Mathf.Sin(t * 14f) * 0.03f, z + fz * 0.42f);
                        game.ball.vel = Vector3.zero;
                        game.ball.lastTouch = null;
                        if (carryTime > 5f || Mathf.Abs(x) > ToloData.HalfL + 0.6f || Mathf.Abs(z) > ToloData.HalfW + 0.6f || dist < 0.45f)
                        {
                            Escape(game);
                            return;
                        }
                    }
                    else
                    {
                        float dbx = game.ball.pos.x - x;
                        float dbz = game.ball.pos.z - z;
                        float db = Mathf.Sqrt(dbx * dbx + dbz * dbz);
                        if (db < 1.0f && game.ball.pos.y < 1.2f && !game.ball.inNet) Grab(game);
                    }
                }
            }

            // mordiscos y planchas contra el perro
            for (int i = 0; i < game.players.Count; i++)
            {
                ToloPlayer p = game.players[i];
                if (p.dead) continue;
                float dx = p.pos.x - x;
                float dz = p.pos.z - z;
                float pd = Mathf.Sqrt(dx * dx + dz * dz);
                if (pd < 0.95f && p.stunTimer <= 0f && stunTimer <= 0f && p.tackleTimer <= 0f && attackCd <= 0f)
                {
                    p.Stun(0.3f, fx, fz, 3.2f, game);
                    attackCd = 1.2f;
                    if (lineCd <= 0f)
                    {
                        game.Say(ToloData.Fmt(ToloData.Pick(ToloGame.DogBite), p.name), "TROSKY", "hit");
                        lineCd = 2.4f;
                    }
                }
                if (p.tackleTimer > 0f && stunTimer <= 0f && pd < 1.1f)
                {
                    bool already = false;
                    for (int k = 0; k < p.tackleHit.Count; k++) if (object.ReferenceEquals(p.tackleHit[k], this)) { already = true; break; }
                    if (!already)
                    {
                        p.tackleHit.Add(this);
                        game.HitDog(this, p, "tackle", fx, fz, p.tacklePower);
                    }
                }
            }

            pos = new Vector3(x, 0f, z);
            if (tRoot != null)
            {
                float moved = Mathf.Sqrt((x - startX) * (x - startX) + (z - startZ) * (z - startZ)) / Mathf.Max(dt, 0.0001f);
                yOffset = stunTimer > 0f ? 0f : Mathf.Abs(Mathf.Sin(t * 13f)) * 0.05f * Mathf.Clamp01(moved / 3f);
                tRoot.position = new Vector3(x, yOffset, z);
                if (!dead) tRoot.rotation = Quaternion.Euler(0f, Mathf.Atan2(fx, fz) * Mathf.Rad2Deg, 0f);
                if (glb != null)
                {
                    glbAnimTime += dt;
                    if (dead)
                    {
                        if (!glbDeadStarted) { glbDeadStarted = true; glbAnimTime = 0f; }
                        if (!glb.ApplyClipContains("Death", glbAnimTime, false))
                            glb.ApplyClipContains("Idle", glbAnimTime, true);
                    }
                    else
                    {
                        glbDeadStarted = false;
                        if (stunTimer > 0f)
                        {
                            if (!glb.ApplyClipContains("HitReact", glbAnimTime, true))
                                glb.ApplyClipContains("Idle", glbAnimTime, true);
                        }
                        else if (moved > 0.3f)
                        {
                            glb.ApplyClipContains("Gallop", glbAnimTime * (0.75f + Mathf.Min(1.6f, moved * 0.14f)), true);
                        }
                        else
                        {
                            glb.ApplyClipContains("Idle", glbAnimTime, true);
                        }
                    }
                    return;
                }
                legPhase += dt * (6f + Mathf.Min(16f, moved * 2.4f));
                float sw = Mathf.Sin(legPhase) * (moved > 0.3f ? 32f : 0f);
                if (legFL != null) legFL.localRotation = Quaternion.Euler(sw, 0f, 0f);
                if (legBR != null) legBR.localRotation = Quaternion.Euler(sw, 0f, 0f);
                if (legFR != null) legFR.localRotation = Quaternion.Euler(-sw, 0f, 0f);
                if (legBL != null) legBL.localRotation = Quaternion.Euler(-sw, 0f, 0f);
                if (tail != null) tail.localRotation = Quaternion.Euler(-38f + Mathf.Sin(t * 11f) * 18f, Mathf.Sin(t * 7f) * 22f, 0f);
            }
        }
    }
}
