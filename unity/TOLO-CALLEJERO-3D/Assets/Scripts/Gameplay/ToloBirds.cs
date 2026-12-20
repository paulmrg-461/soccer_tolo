using UnityEngine;

namespace Tolo
{
    // Bandadas ambientales de aves usando el GLB original bird_jay.glb
    // (cargador GlbModel propio). Vuelan cruzando el estadio y se reciclan.
    public class ToloBirds
    {
        private GlbModel[] birds;
        private bool[] active;
        private Vector3[] dirs;
        private float[] speeds;
        private float[] phases;
        private float[] baseY;
        private Transform root;

        public void Init(Transform parent)
        {
            root = parent;
            birds = new GlbModel[4];
            active = new bool[4];
            dirs = new Vector3[4];
            speeds = new float[4];
            phases = new float[4];
            baseY = new float[4];
            int created = 0;
            for (int i = 0; i < birds.Length; i++)
            {
                GlbModel m = GlbLoader.Spawn("Models/bird_jay", "Tolo/Lit");
                if (m == null) break;
                m.root.transform.SetParent(parent, false);
                m.FitUniform(0.62f, false);
                m.root.SetActive(false);
                birds[i] = m;
                created++;
            }
            if (created == 0) birds = null;
        }

        public void Spawn(int count)
        {
            if (birds == null) return;
            int n = Mathf.Clamp(count, 1, birds.Length);
            float dirSign = Random.value < 0.5f ? -1f : 1f;
            float baseZ = Random.Range(-8f, 8f);
            float y = Random.Range(7f, 11f);
            int spawned = 0;
            for (int i = 0; i < birds.Length && spawned < n; i++)
            {
                if (active[i] || birds[i] == null) continue;
                active[i] = true;
                spawned++;
                float bx = -dirSign * (ToloData.HalfL + 15f);
                float bz = Mathf.Clamp(baseZ + Random.Range(-4f, 4f), -ToloData.HalfW - 5f, ToloData.HalfW + 5f);
                Vector3 pos = new Vector3(bx, y + Random.Range(-1.2f, 2f), bz);
                Vector3 dir = new Vector3(dirSign, 0f, Random.Range(-0.15f, 0.15f)).normalized;
                dirs[i] = dir;
                speeds[i] = Random.Range(5.5f, 8.2f);
                phases[i] = Random.Range(0f, 6f);
                baseY[i] = pos.y;
                birds[i].root.transform.position = pos;
                birds[i].root.transform.rotation = Quaternion.LookRotation(dir);
                birds[i].root.SetActive(true);
            }
        }

        public void Update(float dt)
        {
            if (birds == null) return;
            float t = Time.time;
            for (int i = 0; i < birds.Length; i++)
            {
                if (!active[i]) continue;
                GlbModel m = birds[i];
                if (m == null || m.root == null) { active[i] = false; continue; }
                Transform tr = m.root.transform;
                Vector3 p = tr.position + dirs[i] * speeds[i] * dt;
                p.y = baseY[i] + Mathf.Sin(t * 2.4f + phases[i]) * 0.35f;
                tr.position = p;
                if (Mathf.Abs(p.x) > ToloData.HalfL + 18f)
                {
                    active[i] = false;
                    m.root.SetActive(false);
                }
            }
        }
    }
}
