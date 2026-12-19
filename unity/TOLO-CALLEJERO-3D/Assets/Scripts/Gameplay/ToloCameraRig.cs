using UnityEngine;

namespace Tolo
{
    public class ToloCameraRig
    {
        public Camera cam;
        public Transform t;
        public int mode;
        public bool shakeEnabled = true;
        public float zoom = 1f;
        private Vector3 pos = new Vector3(0f, 8f, 20f);
        private Vector3 target = new Vector3(0f, 1f, 0f);
        private float trauma;
        private float fovKick;
        private float orbitTime;
        private float fov = 58f;
        private bool initialized;

        public void Init(Camera camera)
        {
            cam = camera;
            t = camera.transform;
            cam.fieldOfView = 58f;
            cam.nearClipPlane = 0.1f;
            cam.farClipPlane = 260f;
            cam.backgroundColor = ToloData.C(0x0b1222);
            cam.clearFlags = CameraClearFlags.SolidColor;
            initialized = false;
        }

        public void CycleMode()
        {
            mode = (mode + 1) % 4;
        }

        public void SetMode(int m)
        {
            mode = Mathf.Clamp(m, 0, 3);
        }

        public void AddTrauma(float amount)
        {
            if (!shakeEnabled) return;
            trauma = Mathf.Clamp01(trauma + amount);
        }

        public void PunchFov(float amount)
        {
            if (!shakeEnabled) return;
            fovKick = Mathf.Clamp(fovKick + amount, -6f, 9f);
        }

        public void Snap(Vector3 p, Vector3 look)
        {
            pos = p;
            target = look;
            initialized = true;
            if (t != null)
            {
                t.position = pos;
                t.LookAt(target);
            }
        }

        public void Update(float dt, string phase, Vector3 ballPos, Vector3 ballVel, Vector3 focus)
        {
            if (cam == null || t == null) return;
            orbitTime += dt;
            trauma = Mathf.Max(0f, trauma - dt * 1.35f);
            fovKick = ToloMath.Damp(fovKick, 0f, 5f, dt);

            Vector3 wantPos;
            Vector3 wantLook;
            float wantFov = 59f;

            if (phase == "menu")
            {
                float a = orbitTime * 0.12f;
                wantPos = new Vector3(Mathf.Cos(a) * 22.5f, 7.6f + Mathf.Sin(a * 0.7f) * 0.7f, Mathf.Sin(a) * 22.5f);
                wantLook = new Vector3(0f, 1.1f, 0f);
                wantFov = 50f;
            }
            else if (phase == "goal")
            {
                float a = orbitTime * 1.15f;
                wantPos = new Vector3(ballPos.x + Mathf.Cos(a) * 8.5f, 4.3f + Mathf.Sin(a * 0.8f) * 0.9f, ballPos.z + Mathf.Sin(a) * 8.5f);
                wantLook = new Vector3(ballPos.x, 0.9f, ballPos.z);
                wantFov = 52f;
            }
            else if (phase == "penalties" || phase == "penalty")
            {
                wantPos = new Vector3(ballPos.x * 0.4f, 3.2f, 10.5f);
                wantLook = new Vector3(ballPos.x, 1.1f, ballPos.z);
                wantFov = 55f;
            }
            else
            {
                float bx = Mathf.Clamp(ballPos.x, -18f, 18f);
                float bz = Mathf.Clamp(ballPos.z, -12f, 12f);
                float speed = new Vector2(ballVel.x, ballVel.z).magnitude;
                if (mode == 0)
                {
                    float closeness = 1f - Mathf.Min(1f, Mathf.Abs(bx) / 20f) * 0.16f;
                    wantPos = new Vector3(bx * 0.45f - 1.6f + Mathf.Sin(orbitTime * 0.2f) * 0.45f,
                        (9.8f + Mathf.Abs(bx) * 0.03f + ballPos.y * 0.4f) * closeness,
                        15.8f + bz * 0.05f);
                    wantLook = new Vector3(bx + ballVel.x * 0.1f, 0.8f + ballPos.y * 0.5f, bz + ballVel.z * 0.06f);
                    wantFov = 60f + Mathf.Min(7f, speed * 0.35f);
                }
                else if (mode == 1)
                {
                    wantPos = new Vector3(bx * 0.56f, 5.0f + ballPos.y * 0.3f, 14.1f + bz * 0.12f);
                    wantLook = new Vector3(bx, 0.8f + ballPos.y * 0.45f, bz * 0.6f);
                    wantFov = 57f + Mathf.Min(6f, speed * 0.28f);
                }
                else if (mode == 2)
                {
                    wantPos = new Vector3(bx * 0.16f, 20.5f, 9.2f);
                    wantLook = new Vector3(bx * 0.25f, 0f, bz * 0.35f);
                    wantFov = 51f;
                }
                else
                {
                    wantPos = new Vector3(bx * 0.86f + 1.2f, 6.2f + ballPos.y * 0.28f, 20.4f);
                    wantLook = new Vector3(bx, 0.9f + ballPos.y * 0.4f, bz * 0.7f);
                    wantFov = 54f + Mathf.Min(5f, speed * 0.22f);
                }
                // aleja un poco con zoom
                Vector3 pivot = new Vector3(0f, 1f, 0f);
                wantPos = pivot + (wantPos - pivot) * Mathf.Clamp(zoom, 0.78f, 1.35f);
            }

            if (!initialized)
            {
                pos = wantPos;
                target = wantLook;
                fov = wantFov;
                initialized = true;
            }
            else
            {
                float kPos = 1f - Mathf.Exp(-3.8f * dt);
                float kLook = 1f - Mathf.Exp(-5.0f * dt);
                pos = Vector3.Lerp(pos, wantPos, kPos);
                target = Vector3.Lerp(target, wantLook, kLook);
                fov = ToloMath.Damp(fov, wantFov, 4.5f, dt);
            }

            Vector3 finalPos = pos;
            Vector3 finalTarget = target;
            if (trauma > 0.001f)
            {
                float sh = trauma * trauma;
                float nx = (Mathf.PerlinNoise(UnityEngine.Time.time * 34f, 1.3f) * 2f - 1f) * sh * 0.48f;
                float ny = (Mathf.PerlinNoise(2.1f, UnityEngine.Time.time * 33f) * 2f - 1f) * sh * 0.35f;
                finalPos += new Vector3(nx, ny, 0f);
                finalTarget += new Vector3(nx * 0.35f, ny * 0.35f, 0f);
            }
            t.position = finalPos;
            t.LookAt(finalTarget);
            float roll = Mathf.Sin(UnityEngine.Time.time * 37f) * trauma * 2.4f;
            t.Rotate(0f, 0f, roll, Space.Self);
            cam.fieldOfView = Mathf.Clamp(fov + fovKick, 35f, 78f);
        }
    }
}
