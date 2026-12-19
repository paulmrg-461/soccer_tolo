using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace Tolo
{
    public class ToloCharacterVisual
    {
        public Transform root;
        public Transform model;
        public Transform torso;
        public Transform head;
        public Transform legL;
        public Transform legR;
        public Transform armL;
        public Transform armR;
        public Transform marker;
        public Transform heldItem;
        public Color jerseyColor;
        public float baseScale;
    }

    public static class ToloVisuals
    {
        private static readonly Dictionary<string, Material> cache = new Dictionary<string, Material>();
        private static Shader standardShader;

        public static Material Mat(Color color, float metallic = 0f, float smoothness = 0.32f)
        {
            string key = ColorUtility.ToHtmlStringRGBA(color) + "_" + metallic.ToString("F2") + "_" + smoothness.ToString("F2");
            Material m;
            if (cache.TryGetValue(key, out m) && m != null) return m;

            if (standardShader == null)
            {
                standardShader = Shader.Find("Tolo/Lit");
                if (standardShader == null) standardShader = Shader.Find("Standard");
                if (standardShader == null) standardShader = Shader.Find("Universal Render Pipeline/Lit");
                if (standardShader == null) standardShader = Shader.Find("Legacy Shaders/Diffuse");
                if (standardShader == null) standardShader = Shader.Find("Unlit/Color");
                if (standardShader == null) standardShader = Shader.Find("Sprites/Default");
            }
            if (standardShader == null) standardShader = Shader.Find("Sprites/Default");
            m = new Material(standardShader);
            m.name = "Tolo_" + key;
            if (m.HasProperty("_Color")) m.SetColor("_Color", color);
            if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", color);
            if (m.HasProperty("_Metallic")) m.SetFloat("_Metallic", metallic);
            if (m.HasProperty("_Glossiness")) m.SetFloat("_Glossiness", smoothness);
            if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", smoothness);
            cache[key] = m;
            return m;
        }

        public static GameObject Prim(Transform parent, PrimitiveType type, string name, Vector3 pos, Vector3 scale, Color color, float metallic = 0f, float smoothness = 0.32f)
        {
            GameObject go = GameObject.CreatePrimitive(type);
            go.name = name;
            Collider col = go.GetComponent<Collider>();
            if (col != null) Object.Destroy(col);
            if (parent != null) go.transform.SetParent(parent, false);
            go.transform.localPosition = pos;
            go.transform.localScale = scale;
            Renderer rend = go.GetComponent<Renderer>();
            if (rend != null)
            {
                rend.material = Mat(color, metallic, smoothness);
                rend.shadowCastingMode = ShadowCastingMode.On;
                rend.receiveShadows = true;
            }
            return go;
        }

        public static ToloCharacterVisual BuildCharacter(Transform parent, PlayerInfo info, TeamInfo team, SizeProfile sp, bool gk)
        {
            ToloCharacterVisual v = new ToloCharacterVisual();
            float fat = info.bodyType == "fat" ? 1.12f : info.bodyType == "thin" ? 0.9f : 1f;
            v.baseScale = sp.scale;
            v.jerseyColor = gk ? Color.Lerp(team.accent, Color.white, 0.22f) : team.color;

            GameObject root = new GameObject("PlayerVisual");
            root.transform.SetParent(parent, false);
            v.root = root.transform;
            GameObject model = new GameObject("Model");
            model.transform.SetParent(root.transform, false);
            model.transform.localScale = Vector3.one * sp.scale;
            v.model = model.transform;

            Color skin = info.skin;
            Color hair = info.hair;
            Color shorts = info.shorts;
            Color shoe = info.shoe;

            // piernas y botines
            v.legL = Prim(v.model, PrimitiveType.Capsule, "LegL", new Vector3(-0.16f * fat, 0.42f, 0f), new Vector3(0.17f, 0.45f, 0.18f), Color.Lerp(shorts, Color.black, 0.15f)).transform;
            v.legR = Prim(v.model, PrimitiveType.Capsule, "LegR", new Vector3(0.16f * fat, 0.42f, 0f), new Vector3(0.17f, 0.45f, 0.18f), Color.Lerp(shorts, Color.black, 0.15f)).transform;
            Prim(v.legL, PrimitiveType.Cube, "ShoeL", new Vector3(0f, -0.45f, 0.12f), new Vector3(0.95f, 0.35f, 1.45f), shoe);
            Prim(v.legR, PrimitiveType.Cube, "ShoeR", new Vector3(0f, -0.45f, 0.12f), new Vector3(0.95f, 0.35f, 1.45f), shoe);

            // pantaloneta
            Prim(v.model, PrimitiveType.Cube, "Shorts", new Vector3(0f, 0.82f, 0f), new Vector3(0.52f * fat, 0.28f, 0.34f * fat), shorts);

            // torso / camiseta
            v.torso = Prim(v.model, PrimitiveType.Capsule, "Torso", new Vector3(0f, 1.17f, 0f), new Vector3(0.56f * fat, 0.42f, 0.34f * fat), v.jerseyColor).transform;
            Prim(v.model, PrimitiveType.Cube, "Stripe", new Vector3(0f, 1.19f, 0.165f * fat), new Vector3(0.14f * fat, 0.62f, 0.03f), team.accent);

            // brazos
            v.armL = Prim(v.model, PrimitiveType.Capsule, "ArmL", new Vector3(-0.38f * fat, 1.12f, 0.02f), new Vector3(0.145f, 0.38f, 0.15f), v.jerseyColor).transform;
            v.armR = Prim(v.model, PrimitiveType.Capsule, "ArmR", new Vector3(0.38f * fat, 1.12f, 0.02f), new Vector3(0.145f, 0.38f, 0.15f), v.jerseyColor).transform;
            Prim(v.armL, PrimitiveType.Sphere, "HandL", new Vector3(0f, -1.1f, 0f), new Vector3(1.15f, 0.74f, 1.15f), skin);
            Prim(v.armR, PrimitiveType.Sphere, "HandR", new Vector3(0f, -1.1f, 0f), new Vector3(1.15f, 0.74f, 1.15f), skin);

            // cuello, cabeza, pelo
            Prim(v.model, PrimitiveType.Cylinder, "Neck", new Vector3(0f, 1.5f, 0f), new Vector3(0.16f, 0.08f, 0.16f), skin);
            v.head = Prim(v.model, PrimitiveType.Sphere, "Head", new Vector3(0f, 1.72f, 0f), new Vector3(0.38f, 0.4f, 0.38f * fat), skin).transform;
            if (info.hairStyle != "bald")
            {
                Prim(v.head, PrimitiveType.Sphere, "Hair", new Vector3(0f, 0.22f, -0.04f), new Vector3(0.98f, 0.7f, 0.98f), hair);
            }
            if (info.glasses)
            {
                Prim(v.head, PrimitiveType.Cube, "Glasses", new Vector3(0f, 0.06f, 0.46f), new Vector3(0.72f, 0.22f, 0.08f), Color.black);
            }
            if (info.beard || info.mustache)
            {
                Prim(v.head, PrimitiveType.Cube, "Beard", new Vector3(0f, -0.26f, 0.38f), new Vector3(0.62f, 0.24f, 0.28f), hair);
            }
            // cinta / accesorio de cabeza
            if (info.acc == "gorra")
            {
                Prim(v.head, PrimitiveType.Cube, "Cap", new Vector3(0f, 0.36f, 0.1f), new Vector3(1.05f, 0.28f, 1.15f), team.accent);
            }
            else if (info.acc == "visor" || info.acc == "auriculares" || info.acc == "ruleros" || info.acc == "orejas" || info.acc == "rodete")
            {
                Prim(v.head, PrimitiveType.Cylinder, "HeadGear", new Vector3(0f, 0.24f, 0f), new Vector3(1.06f, 0.06f, 1.06f), team.accent);
            }
            // dorsal simple en la espalda (numero de camiseta)
            if (info.number > 0)
            {
                // No usamos TextMesh 3D para no depender de fuentes dinamicas en el build.
            }

            // sombra circular barata
            GameObject shadow = Prim(root.transform, PrimitiveType.Cylinder, "Shadow", new Vector3(0f, 0.025f, 0f), new Vector3(1.15f, 0.012f, 1.15f), new Color(0f, 0f, 0f, 1f), 0f, 0.05f);
            Renderer sr = shadow.GetComponent<Renderer>();
            if (sr != null) sr.shadowCastingMode = ShadowCastingMode.Off;

            // anillo de control humano
            v.marker = Prim(root.transform, PrimitiveType.Cylinder, "ControlRing", new Vector3(0f, 0.05f, 0f), new Vector3(1.35f, 0.018f, 1.35f), team.accent, 0f, 0.2f).transform;
            v.marker.gameObject.SetActive(false);

            // objeto en la mano
            v.heldItem = Prim(v.model, PrimitiveType.Cube, "HeldItem", new Vector3(0.52f, 1.45f, 0.22f), new Vector3(0.28f, 0.72f, 0.28f), ToloData.C(0xffd23f)).transform;
            v.heldItem.gameObject.SetActive(false);
            return v;
        }

        public static void SetHeldItem(ToloCharacterVisual v, ItemInfo item)
        {
            if (v == null || v.heldItem == null) return;
            if (item == null)
            {
                v.heldItem.gameObject.SetActive(false);
                return;
            }
            v.heldItem.gameObject.SetActive(true);
            Renderer r = v.heldItem.GetComponent<Renderer>();
            if (r != null) r.material = Mat(item.color, 0.25f, 0.45f);
            Vector3 scale = new Vector3(0.26f, 0.72f, 0.26f);
            if (item.id == "chancla" || item.id == "silla" || item.id == "sarten") scale = new Vector3(0.42f, 0.75f, 0.34f);
            else if (item.id == "pepino" || item.id == "palo" || item.id == "bolillo") scale = new Vector3(0.26f, 0.95f, 0.26f);
            else if (item.id == "casco") scale = new Vector3(0.4f, 0.4f, 0.4f);
            v.heldItem.localScale = scale;
            v.heldItem.localRotation = Quaternion.Euler(15f, 0f, -20f);
        }

        public static GameObject BuildPickupVisual(Transform parent, ItemInfo item)
        {
            GameObject root = new GameObject("Pickup_" + item.id);
            root.transform.SetParent(parent, false);
            Prim(root.transform, PrimitiveType.Cylinder, "Glow", new Vector3(0f, 0.04f, 0f), new Vector3(1.25f, 0.025f, 1.25f), item.color, 0f, 0.5f);
            Prim(root.transform, PrimitiveType.Cylinder, "Halo", new Vector3(0f, 0.06f, 0f), new Vector3(1.8f, 0.015f, 1.8f), Color.Lerp(item.color, Color.white, 0.25f), 0f, 0.4f);
            GameObject body = Prim(root.transform, PrimitiveType.Cube, "Item", new Vector3(0f, 0.62f, 0f), new Vector3(0.48f, 0.72f, 0.48f), item.color, 0.15f, 0.5f);
            body.transform.localRotation = Quaternion.Euler(20f, 35f, 15f);
            Prim(body.transform, PrimitiveType.Sphere, "Top", new Vector3(0f, 0.62f, 0f), new Vector3(0.72f, 0.72f, 0.72f), Color.Lerp(item.color, Color.white, 0.35f), 0.1f, 0.5f);
            return root;
        }
    }
}
