using UnityEngine;

namespace Tolo
{
    public static class ToloMath
    {
        public const float Tau = Mathf.PI * 2f;

        public static float Clamp(float v, float a, float b)
        {
            return v < a ? a : (v > b ? b : v);
        }

        public static float Damp(float current, float target, float rate, float dt)
        {
            return Mathf.Lerp(current, target, 1f - Mathf.Exp(-rate * dt));
        }

        public static Vector2 Damp2(Vector2 current, Vector2 target, float rate, float dt)
        {
            float k = 1f - Mathf.Exp(-rate * dt);
            return new Vector2(Mathf.Lerp(current.x, target.x, k), Mathf.Lerp(current.y, target.y, k));
        }

        public static float DampAngle(float current, float target, float rate, float dt)
        {
            float d = Mathf.Repeat(target - current + Mathf.PI, Tau) - Mathf.PI;
            return current + d * (1f - Mathf.Exp(-rate * dt));
        }

        public static Vector2 Flat(Vector3 v)
        {
            return new Vector2(v.x, v.z);
        }

        public static Vector3 To3(Vector2 p, float y = 0f)
        {
            return new Vector3(p.x, y, p.y);
        }

        public static float Dist(Vector3 a, Vector3 b)
        {
            float dx = a.x - b.x;
            float dz = a.z - b.z;
            return Mathf.Sqrt(dx * dx + dz * dz);
        }

        public static float Dist2(Vector2 a, Vector2 b)
        {
            float dx = a.x - b.x;
            float dz = a.y - b.y;
            return Mathf.Sqrt(dx * dx + dz * dz);
        }

        public static Vector2 Norm(Vector2 v, Vector2 fallback)
        {
            float m = v.magnitude;
            if (m < 0.0001f) return fallback;
            return v / m;
        }

        public static Vector2 DirFromTo(Vector3 from, Vector3 to)
        {
            return Norm(new Vector2(to.x - from.x, to.z - from.z), Vector2.right);
        }

        public static float Rand(float a, float b)
        {
            return Random.Range(a, b);
        }

        public static int RandInt(int a, int bExclusive)
        {
            return Random.Range(a, bExclusive);
        }

        public static bool Chance(float p)
        {
            return Random.value < p;
        }

        public static string T(string s)
        {
            return s ?? "";
        }
    }
}
