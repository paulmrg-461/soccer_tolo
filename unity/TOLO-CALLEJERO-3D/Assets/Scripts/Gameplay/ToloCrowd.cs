using UnityEngine;
using UnityEngine.Rendering;

namespace Tolo
{
    // Hinchada 3D animada: cubos de colores de los dos equipos alrededor de la
    // cancha que saltan/rebotan segun la emocion del partido (18 Hz en accion,
    // 8 Hz en calma) sin allocations por frame.
    public class ToloCrowd : MonoBehaviour
    {
        private Transform[] parts;
        private Vector3[] basePos;
        private float[] phases;
        private float excitement;
        private float accum;

        public static ToloCrowd Build(Transform parent, Color colorA, Color colorB)
        {
            GameObject go = new GameObject("Hinchada3D");
            if (parent != null) go.transform.SetParent(parent, false);
            ToloCrowd crowd = go.AddComponent<ToloCrowd>();
            int perSide = 13;
            int total = perSide * 2 * 2 + 8 * 2 * 2; // laterales + arcos
            crowd.parts = new Transform[total];
            crowd.basePos = new Vector3[total];
            crowd.phases = new float[total];
            int idx = 0;
            Color[] cols = { colorA, colorB, Color.Lerp(colorA, Color.white, 0.28f), Color.Lerp(colorB, Color.white, 0.28f) };
            for (int row = 0; row < 2; row++)
            {
                float y = 1.15f + row * 1.05f;
                float offZ = ToloData.WallZ + 1.35f + row * 1.15f;
                for (int side = -1; side <= 1; side += 2)
                {
                    for (int i = 0; i < perSide; i++)
                    {
                        float x = -15f + i * 2.5f;
                        AddPart(crowd, ref idx, new Vector3(x + (row == 1 ? 0.6f : 0f), y, side * offZ), cols[(i + row + (side > 0 ? 1 : 0)) % cols.Length]);
                    }
                }
                float offX = ToloData.WallX + 1.35f + row * 1.15f;
                for (int side = -1; side <= 1; side += 2)
                {
                    for (int i = 0; i < 8; i++)
                    {
                        float z = -8.4f + i * 2.4f;
                        AddPart(crowd, ref idx, new Vector3(side * offX, y, z), cols[(i + row + (side > 0 ? 1 : 0)) % cols.Length]);
                    }
                }
            }
            return crowd;
        }

        private static void AddPart(ToloCrowd crowd, ref int idx, Vector3 pos, Color col)
        {
            GameObject go = ToloVisuals.Prim(crowd.transform, PrimitiveType.Cube, "Hincha", pos,
                new Vector3(0.72f, 0.92f, 0.62f), col, 0f, 0.25f);
            MeshRenderer mr = go.GetComponent<MeshRenderer>();
            if (mr != null)
            {
                mr.shadowCastingMode = ShadowCastingMode.Off;
                mr.receiveShadows = false;
            }
            crowd.parts[idx] = go.transform;
            crowd.basePos[idx] = pos;
            crowd.phases[idx] = (idx * 1.37f) % 6.28f;
            idx++;
        }

        public void SetExcitement(float value)
        {
            excitement = Mathf.Clamp01(value);
        }

        private void Update()
        {
            if (parts == null || parts.Length == 0) return;
            bool hot = excitement > 0.05f;
            float hz = hot ? 18f : 8f;
            accum += Time.deltaTime;
            float step = 1f / hz;
            if (accum < step) return;
            accum = 0f;
            float t = Time.time;
            float amp = 0.05f + excitement * 0.42f;
            float speed = 2.6f + excitement * 8.5f;
            for (int i = 0; i < parts.Length; i++)
            {
                Transform tr = parts[i];
                if (tr == null) continue;
                float bounce = Mathf.Abs(Mathf.Sin(t * speed + phases[i])) * amp;
                Vector3 p = basePos[i];
                p.y += bounce;
                p.x += Mathf.Sin(t * speed * 0.5f + phases[i] * 1.7f) * amp * 0.22f;
                tr.localPosition = p;
            }
        }
    }
}
