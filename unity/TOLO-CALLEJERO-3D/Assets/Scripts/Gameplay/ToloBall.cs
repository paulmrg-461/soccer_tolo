using UnityEngine;

namespace Tolo
{
    // Pelota de futbol callejero con rebotes en rejas, postes y arcos,
    // efecto de curva (Magnus) y sombra que sigue la altura.
    public class ToloBall
    {
        public GameObject go;
        public Transform t;
        public Vector3 pos;
        public Vector3 prev;
        public Vector3 vel;
        public float radius = ToloData.BallRadius;
        public float spin;
        public float curve;
        public float goalCooldown;
        public float looseTimer;
        public float lastKickTime = -10f;
        public ToloPlayer lastKicker;
        public ToloPlayer lastTouch;
        public bool inNet;
        public bool visible = true;
        private Transform shadowT;
        private Transform bodyT;

        public void Init(Transform parent)
        {
            go = new GameObject("Pelota");
            go.transform.SetParent(parent, false);
            t = go.transform;
            GameObject body = ToloVisuals.Prim(t, PrimitiveType.Sphere, "Cuerpo", Vector3.zero, Vector3.one * (radius * 2f), Color.white, 0.1f, 0.45f);
            bodyT = body.transform;
            Vector3[] patchPos =
            {
                new Vector3(0f, 0.9f, 0f), new Vector3(0.75f, 0.35f, 0.4f), new Vector3(-0.7f, 0.3f, -0.4f),
                new Vector3(0.25f, -0.25f, 0.85f), new Vector3(-0.3f, -0.3f, -0.8f), new Vector3(0.7f, 0.25f, -0.6f),
            };
            for (int i = 0; i < patchPos.Length; i++)
            {
                GameObject p = ToloVisuals.Prim(bodyT, PrimitiveType.Sphere, "Parche", patchPos[i] * 0.82f, Vector3.one * 0.34f, ToloData.C(0x161a22));
                p.transform.localScale = new Vector3(0.34f, 0.2f, 0.34f);
            }
            GameObject shadow = ToloVisuals.Prim(parent, PrimitiveType.Cylinder, "BallShadow", new Vector3(0f, 0.025f, 0f), new Vector3(1.2f, 0.01f, 1.2f), new Color(0f, 0f, 0f, 1f), 0f, 0.05f);
            Renderer sr = shadow.GetComponent<Renderer>();
            if (sr != null) sr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            shadowT = shadow.transform;
            shadowT.SetParent(parent, true);
        }

        public void Reset(Vector3 center)
        {
            pos = new Vector3(center.x, radius, center.z);
            prev = pos;
            vel = Vector3.zero;
            curve = 0f;
            spin = 0f;
            goalCooldown = 0f;
            looseTimer = 0f;
            inNet = false;
            lastKicker = null;
            lastTouch = null;
            visible = true;
            if (go != null) go.SetActive(true);
            if (shadowT != null) shadowT.gameObject.SetActive(true);
            Sync();
        }

        public void Hide()
        {
            visible = false;
            if (go != null) go.SetActive(false);
            if (shadowT != null) shadowT.gameObject.SetActive(false);
        }

        public void Update(float dt, ToloGame game)
        {
            prev = pos;
            goalCooldown = Mathf.Max(0f, goalCooldown - dt);
            looseTimer = Mathf.Max(0f, looseTimer - dt);

            if (pos.y > radius + 0.001f || vel.y > 0.001f) vel.y -= 19.8f * dt;
            float airSp = Mathf.Sqrt(vel.x * vel.x + vel.z * vel.z);

            // Efecto Magnus: crece con la velocidad del disparo y el giro se
            // desgasta con el aire (más curva en bombazos).
            if (Mathf.Abs(curve) > 0.001f && pos.y > radius + 0.05f)
            {
                if (airSp > 1f)
                {
                    float nx = vel.x / airSp, nz = vel.z / airSp;
                    float magnus = curve * (0.85f * airSp + 0.014f * airSp * airSp);
                    vel.x += -nz * magnus * dt;
                    vel.z += nx * magnus * dt;
                    curve *= Mathf.Exp(-(0.18f + airSp * 0.006f) * dt);
                }
            }
            else if (Mathf.Abs(curve) > 0.0001f)
            {
                curve *= Mathf.Exp(-1.6f * dt);
            }

            pos += vel * dt;

            // piso
            if (pos.y < radius)
            {
                pos.y = radius;
                if (vel.y < -1.2f)
                {
                    vel.y = -vel.y * 0.58f;
                    vel.x *= 0.93f;
                    vel.z *= 0.93f;
                    curve *= 0.35f;
                    if (game != null)
                    {
                        game.audioMgr.Play("bounce", Mathf.Clamp(Mathf.Abs(vel.y) / 7f, 0f, 1f));
                        game.BallDust(pos, 0xd4cbb8);
                    }
                    if (Mathf.Abs(vel.y) < 1.5f) vel.y = 0f;
                }
                else
                {
                    vel.y = 0f;
                }
                float friction = Mathf.Exp(-1.18f * dt);
                vel.x *= friction;
                vel.z *= friction;
            }
            else
            {
                float air = Mathf.Exp(-(0.055f + Mathf.Min(0.16f, airSp * 0.002f)) * dt);
                vel.x *= air;
                vel.z *= air;
            }

            // rebotes en rejas / muros
            float bx = ToloData.HalfL - radius;
            float bz = ToloData.HalfW - radius;
            if (Mathf.Abs(pos.z) > bz)
            {
                pos.z = Mathf.Sign(pos.z) * bz;
                vel.z *= -0.72f;
                if (game != null) { game.audioMgr.Play("bounce", 0.5f); game.BallDust(pos, 0xd4cbb8); }
            }
            bool inGoalMouth = Mathf.Abs(pos.z) < ToloData.GoalW - 0.06f && pos.y < ToloData.GoalH - 0.02f;
            float limitX = inGoalMouth ? ToloData.WallX - 0.55f : bx;
            if (Mathf.Abs(pos.x) > limitX)
            {
                pos.x = Mathf.Sign(pos.x) * limitX;
                vel.x *= -0.6f;
                if (game != null) game.audioMgr.Play("bounce", 0.35f);
                inNet = inGoalMouth;
            }
            else if (!inGoalMouth)
            {
                inNet = false;
            }

            // postes y travesaño (rebote seco)
            float nearGoalX = Mathf.Abs(pos.x) - bx;
            bool nearPost = Mathf.Abs(nearGoalX) < 0.3f &&
                            Mathf.Abs(Mathf.Abs(pos.z) - ToloData.GoalW) < 0.22f && pos.y < ToloData.GoalH;
            bool nearBar = Mathf.Abs(nearGoalX) < 0.3f && Mathf.Abs(pos.z) < ToloData.GoalW - 0.04f &&
                           Mathf.Abs(pos.y - ToloData.GoalH) < 0.16f;
            if ((nearPost || nearBar) && vel.x * Mathf.Sign(pos.x) > 0.2f)
            {
                if (goalCooldown <= 0f && game != null)
                {
                    game.audioMgr.Play("post");
                    game.rig.AddTrauma(nearBar ? 0.42f : 0.35f);
                    game.goalCooldownFx();
                    goalCooldown = 0.4f;
                }
                if (nearBar)
                {
                    vel.x *= -0.6f;
                    vel.y = -Mathf.Abs(vel.y) * 0.5f - 0.4f;
                }
                else
                {
                    vel.x *= -0.75f;
                    vel.z *= -0.45f;
                }
            }

            // techo invisible de seguridad (la pelota jamas sale)
            if (pos.y > 9f) { pos.y = 9f; vel.y = Mathf.Min(0f, vel.y); }
            if (Mathf.Abs(pos.x) > 19.2f || Mathf.Abs(pos.z) > 12.6f)
            {
                pos = new Vector3(0f, radius, 0f);
                vel = Vector3.zero;
                prev = pos;
            }

            // rotacion visual
            float spd = Mathf.Sqrt(vel.x * vel.x + vel.z * vel.z);
            if (bodyT != null && spd > 0.05f)
            {
                spin += spd * dt * 1.4f;
                bodyT.localRotation = Quaternion.Euler(spin * 42f, spin * 17f, 0f);
            }
            // El transform se sincroniza una vez por frame en ToloGame.UpdateWorldVisuals.
        }

        public void Kick(Vector2 dir, float power, float lift, ToloPlayer kicker = null)
        {
            Vector2 d = ToloMath.Norm(dir, Vector2.right);
            vel.x = d.x * power + (kicker != null ? kicker.vel.x * 0.18f : 0f);
            vel.z = d.y * power + (kicker != null ? kicker.vel.y * 0.18f : 0f);
            vel.y = lift;
            lastKicker = kicker;
            lastTouch = kicker;
            lastKickTime = Time.time;
            curve = 0f;
            looseTimer = 0f;
        }

        public void Sync()
        {
            if (t == null) return;
            t.position = pos;
            if (shadowT != null)
            {
                shadowT.position = new Vector3(pos.x, 0.025f, pos.z);
                float k = Mathf.Clamp01(1f - (pos.y - radius) * 0.16f);
                shadowT.localScale = new Vector3(1.2f * k, 0.01f, 1.2f * k);
            }
        }
    }
}
