using UnityEngine;

namespace Tolo
{
    // Objeto recogible en la cancha (uno de los 21 objetos del juego).
    public class ToloPickup
    {
        public string type;
        public ItemInfo def;
        public Vector3 pos;
        public GameObject go;
        public Transform t;
        public bool active = true;
        public float age;
        public float phase;
        private Transform itemT;

        public ToloPickup(string type, Vector3 pos, Transform parent)
        {
            this.type = type;
            def = ToloData.Item(type);
            this.pos = new Vector3(pos.x, 0f, pos.z);
            go = ToloVisuals.BuildPickupVisual(parent, def);
            go.transform.position = this.pos;
            t = go.transform;
            itemT = t.childCount > 2 ? t.GetChild(2) : null;
            if (type == "cruceta" && itemT != null)
            {
                itemT.localScale = Vector3.one;
                Renderer hr = itemT.GetComponent<Renderer>();
                if (hr != null) hr.enabled = false;
                Color steel = ToloData.C(0xb8c2d0);
                Color dark = ToloData.C(0x4d5663);
                Color accent = ToloData.C(0xffd23f);
                ToloVisuals.Prim(itemT, PrimitiveType.Sphere, "Cubo", Vector3.zero, new Vector3(0.18f, 0.18f, 0.18f), dark, 0.8f, 0.35f);
                GameObject vy = ToloVisuals.Prim(itemT, PrimitiveType.Cylinder, "BrazoY", Vector3.zero, new Vector3(0.075f, 0.44f, 0.075f), steel, 0.8f, 0.3f);
                GameObject vx = ToloVisuals.Prim(itemT, PrimitiveType.Cylinder, "BrazoX", Vector3.zero, new Vector3(0.075f, 0.44f, 0.075f), steel, 0.8f, 0.3f);
                vx.transform.localRotation = Quaternion.Euler(0f, 0f, 90f);
                for (int i = 0; i < 4; i++)
                {
                    Vector3 sp = i == 0 ? new Vector3(0f, 0.45f, 0f) : i == 1 ? new Vector3(0f, -0.45f, 0f) : i == 2 ? new Vector3(0.45f, 0f, 0f) : new Vector3(-0.45f, 0f, 0f);
                    GameObject soc = ToloVisuals.Prim(itemT, PrimitiveType.Cylinder, "Boca" + i, sp,
                        new Vector3(0.16f, 0.05f, 0.16f), dark, 0.7f, 0.35f);
                    if (i >= 2) soc.transform.localRotation = Quaternion.Euler(0f, 0f, 90f);
                }
                GameObject ring = ToloVisuals.Prim(itemT, PrimitiveType.Cylinder, "Aro", Vector3.zero,
                    new Vector3(0.17f, 0.02f, 0.17f), accent, 0.3f, 0.4f);
                ring.transform.localRotation = Quaternion.Euler(90f, 0f, 0f);
            }
            phase = ToloMath.Rand(0f, ToloMath.Tau);
            age = 0f;
            active = true;
        }

        public void Update(float dt)
        {
            if (!active || t == null) return;
            age += dt;
            phase += dt;
            t.position = new Vector3(pos.x, 0f, pos.z);
            t.Rotate(0f, dt * 42f, 0f, Space.World);
            if (itemT != null)
            {
                Vector3 lp = itemT.localPosition;
                lp.y = 0.62f + Mathf.Sin(phase * 2.1f) * 0.08f;
                itemT.localPosition = lp;
            }
        }

        public void Dispose()
        {
            if (go != null) Object.Destroy(go);
            go = null;
            t = null;
            itemT = null;
            active = false;
        }
    }

    // Cascara de platano tirada en el piso: hace resbalar al que la pise.
    public class ToloTripZone
    {
        public float x;
        public float z;
        public float time;
        public float arm;
        public float pulse;
        public ToloPlayer owner;
        public GameObject go;

        public ToloTripZone(float x, float z, float time, ToloPlayer owner, Transform parent, float arm = 0.55f)
        {
            this.x = x;
            this.z = z;
            this.time = time;
            this.owner = owner;
            this.arm = arm;
            pulse = ToloMath.Rand(0f, ToloMath.Tau);
            go = new GameObject("CascaraPlatano");
            go.transform.SetParent(parent, false);
            go.transform.position = new Vector3(x, 0.04f, z);
            ToloVisuals.Prim(go.transform, PrimitiveType.Cube, "Cascara", new Vector3(0f, 0.02f, 0f), new Vector3(0.55f, 0.08f, 0.2f), ToloData.C(0xffe14a), 0f, 0.4f);
            GameObject side = ToloVisuals.Prim(go.transform, PrimitiveType.Cube, "Cascara2", new Vector3(0.12f, 0.02f, 0.12f), new Vector3(0.3f, 0.07f, 0.18f), ToloData.C(0xf5cf3a), 0f, 0.4f);
            side.transform.localRotation = Quaternion.Euler(0f, 55f, 0f);
            ToloVisuals.Prim(go.transform, PrimitiveType.Cylinder, "Aviso", new Vector3(0f, 0.025f, 0f), new Vector3(0.95f, 0.012f, 0.95f), ToloData.C(0xffe14a), 0f, 0.5f);
        }

        public void Dispose()
        {
            if (go != null) Object.Destroy(go);
            go = null;
        }
    }

    // Zona apestosa que deja el pedo: frena y empuja a los rivales.
    public class ToloFartZone
    {
        public float x;
        public float z;
        public float time;
        public int teamId;
        public float total = 3.4f;
        public GameObject go;

        public ToloFartZone(float x, float z, int teamId, Transform parent)
        {
            this.x = x;
            this.z = z;
            this.teamId = teamId;
            time = 3.4f;
            go = new GameObject("ZonaPedo");
            go.transform.SetParent(parent, false);
            go.transform.position = new Vector3(x, 0.035f, z);
            ToloVisuals.Prim(go.transform, PrimitiveType.Cylinder, "Charco", Vector3.zero, new Vector3(5.2f, 0.015f, 5.2f), ToloData.C(0x9bff5a), 0f, 0.35f);
            ToloVisuals.Prim(go.transform, PrimitiveType.Cylinder, "Aro", new Vector3(0f, 0.008f, 0f), new Vector3(5.8f, 0.012f, 5.8f), ToloData.C(0xc4ff8a), 0f, 0.35f);
            ToloVisuals.Prim(go.transform, PrimitiveType.Sphere, "Nube", new Vector3(0f, 0.4f, 0f), new Vector3(3.2f, 0.5f, 3.2f), ToloData.C(0x9bff5a), 0f, 0.2f);
        }

        public void Dispose()
        {
            if (go != null) Object.Destroy(go);
            go = null;
        }
    }

    // Proyectil lanzado (mortadela) con arco paraboloide.
    public class ToloProjectile
    {
        public string type;
        public ToloPlayer owner;
        public Vector3 from;
        public Vector3 to;
        public float t;
        public float dur = 0.28f;
        public float mult = 1f;
        public float spin;
        public GameObject go;
        public ToloDog dogTarget;
        public ToloNurse nurseTarget;
    }
}
