using UnityEngine;
using UnityEngine.Rendering;

namespace Tolo
{
    // Personaje invasor (El Pelado / La Abuela) que cruza la cancha en partidos
    // amistosos/copa; se puede taclear para sacarlo con un golpe y aviso.
    public class ToloStreaker
    {
        public bool active;
        public bool dead;
        public string kind;
        public string label;
        public Vector3 pos;
        public float dir;
        public float speed = 8.2f;
        public float life = 8f;
        public float hp = 32f;
        public float hitTimer;
        public float phase;
        public GameObject root;
        public Transform model;

        public void Spawn(Transform parent, bool abuela, float direction)
        {
            kind = abuela ? "abuela" : "pelado";
            label = abuela ? "ABUELA" : "PELADO";
            dir = direction >= 0f ? 1f : -1f;
            speed = abuela ? 7.4f : 8.4f;
            life = 9f;
            hp = 32f;
            dead = false;
            hitTimer = 0f;
            phase = ToloMath.Rand(0f, 6f);
            float z = ToloMath.Rand(-5.5f, 5.5f);
            pos = new Vector3(dir * (ToloData.WallX + 1.6f), 0f, z);
            active = true;
            root = new GameObject("Invasor_" + label);
            if (parent != null) root.transform.SetParent(parent, false);
            model = new GameObject("Modelo").transform;
            model.SetParent(root.transform, false);
            Color skin = abuela ? ToloData.C(0xe8c3a2) : ToloData.C(0xe0b088);
            Color cloth = abuela ? ToloData.C(0x7d5ba6) : ToloData.C(0x232733);
            Color hair = abuela ? ToloData.C(0xdfe4ea) : skin;
            float scale = abuela ? 0.86f : 1f;
            ToloVisuals.Prim(model, PrimitiveType.Cube, "Torso", new Vector3(0f, 1.12f * scale, 0f),
                new Vector3(0.56f * scale, 0.76f * scale, 0.36f * scale), abuela ? cloth : skin, 0f, 0.3f);
            if (!abuela)
                ToloVisuals.Prim(model, PrimitiveType.Cube, "Pantalon", new Vector3(0f, 0.68f * scale, 0f),
                    new Vector3(0.58f * scale, 0.34f * scale, 0.38f * scale), cloth, 0f, 0.25f);
            ToloVisuals.Prim(model, PrimitiveType.Sphere, "Cabeza", new Vector3(0f, 1.7f * scale, 0f),
                new Vector3(0.38f * scale, 0.4f * scale, 0.38f * scale), skin, 0f, 0.35f);
            if (abuela)
                ToloVisuals.Prim(model, PrimitiveType.Sphere, "Pelo", new Vector3(0f, 1.85f * scale, -0.04f),
                    new Vector3(0.44f * scale, 0.28f * scale, 0.42f * scale), hair, 0f, 0.3f);
            ToloVisuals.Prim(model, PrimitiveType.Capsule, "PiernaL", new Vector3(-0.16f * scale, 0.34f * scale, 0f),
                new Vector3(0.16f * scale, 0.28f * scale, 0.16f * scale), skin, 0f, 0.3f);
            ToloVisuals.Prim(model, PrimitiveType.Capsule, "PiernaR", new Vector3(0.16f * scale, 0.34f * scale, 0f),
                new Vector3(0.16f * scale, 0.28f * scale, 0.16f * scale), skin, 0f, 0.3f);
            ToloVisuals.Prim(model, PrimitiveType.Capsule, "BrazoL", new Vector3(-0.4f * scale, 1.16f * scale, 0f),
                new Vector3(0.13f * scale, 0.3f * scale, 0.13f * scale), skin, 0f, 0.3f);
            ToloVisuals.Prim(model, PrimitiveType.Capsule, "BrazoR", new Vector3(0.4f * scale, 1.16f * scale, 0f),
                new Vector3(0.13f * scale, 0.3f * scale, 0.13f * scale), skin, 0f, 0.3f);
            if (abuela)
                ToloVisuals.Prim(model, PrimitiveType.Cube, "Chancla", new Vector3(0.48f * scale, 1.02f * scale, 0.12f),
                    new Vector3(0.16f, 0.34f * scale, 0.1f), ToloData.C(0x38e8ff), 0f, 0.4f);
            UpdateVisual(0f);
        }

        public void Update(float dt, ToloGame game)
        {
            if (!active) return;
            phase += dt * 8f;
            if (dead)
            {
                life -= dt;
                if (life <= 0f) Dispose();
                return;
            }
            life -= dt;
            pos.x += dir * speed * dt;
            if (Mathf.Abs(pos.x) > ToloData.WallX + 3.2f || life <= 0f)
            {
                Dispose();
                return;
            }
            if (game != null)
            {
                for (int i = 0; i < game.players.Count; i++)
                {
                    ToloPlayer p = game.players[i];
                    if (p == null || p.dead || p.humanSlot < 0) continue;
                    float dx = p.pos.x - pos.x;
                    float dz = p.pos.z - pos.z;
                    if (dx * dx + dz * dz > 1.25f * 1.25f) continue;
                    if (p.tackleTimer > 0f || p.kickAnim > 0f || p.charging)
                    {
                        Hit(p, game);
                        break;
                    }
                }
            }
        }

        private void Hit(ToloPlayer p, ToloGame game)
        {
            if (dead || hitTimer > 0f) return;
            hitTimer = 0.4f;
            hp -= 18f;
            if (game.fx != null) game.fx.Hit(new Vector3(pos.x, 1.1f, pos.z), 0xffe08a, false);
            if (hp <= 0f)
            {
                dead = true;
                life = 2.6f;
                game.audioMgr.Play("crash", 0.6f);
                game.audioMgr.Play("crowd", 0.75f);
                game.voiceMgr.Banner("¡AGARRARON AL " + label + "!", p.name + " lo sacó de la cancha", 2f);
                game.Say("¡SE ACABÓ EL SHOW!", p.name + " sacó al " + label, "hit");
            }
            else
            {
                game.audioMgr.Play("slap", 0.5f);
            }
        }

        public void UpdateVisual(float dt)
        {
            if (root == null) return;
            hitTimer = Mathf.Max(0f, hitTimer - dt);
            float bob = dead ? 0f : Mathf.Abs(Mathf.Sin(phase)) * 0.08f;
            root.transform.position = new Vector3(pos.x, bob, pos.z);
            root.transform.rotation = Quaternion.Euler(0f, dir > 0f ? 90f : -90f, 0f);
            if (model != null)
                model.localRotation = dead ? Quaternion.Euler(0f, 0f, 82f) : Quaternion.Euler(0f, 0f, Mathf.Sin(phase) * 7f);
        }

        public void Dispose()
        {
            active = false;
            if (root != null) Object.Destroy(root);
            root = null;
            model = null;
        }
    }
}
