using UnityEngine;

namespace Tolo
{
    public class ToloControl
    {
        public float mx;
        public float mz;
        public bool shootHeld;
        public bool shootPressed;
        public bool shortPressed;
        public bool longPressed;
        public bool longHeld;
        public bool crossPressed;
        public bool crossHeld;
        public bool itemPressed;
        public bool sprint;
        public bool switchPressed;
        public bool switchHeld;
        public bool fartHeld;
        public bool fartPressed;
        public float faceX;
        public float faceZ;
        public float forceShot;
        public bool forceClear;
        public bool aimGoal;

        public void Clear()
        {
            mx = 0f;
            mz = 0f;
            shootHeld = false;
            shootPressed = false;
            shortPressed = false;
            longPressed = false;
            longHeld = false;
            crossPressed = false;
            crossHeld = false;
            itemPressed = false;
            sprint = false;
            switchPressed = false;
            switchHeld = false;
            fartHeld = false;
            fartPressed = false;
            faceX = 0f;
            faceZ = 0f;
            forceShot = 0f;
            forceClear = false;
            aimGoal = false;
        }
    }

    // Entrada de teclado para P1-P4, con hot-join igual que la version web.
    // El mando/tactil se integra en la siguiente etapa sobre esta misma intencion.
    public class ToloInput
    {
        public readonly bool[] joined = new bool[ToloData.MaxHumans];
        private readonly ToloControl[] pool = new ToloControl[ToloData.MaxHumans];

        public ToloInput()
        {
            for (int i = 0; i < pool.Length; i++) pool[i] = new ToloControl();
        }

        public int JoinedCount
        {
            get
            {
                int n = 0;
                for (int i = 0; i < joined.Length; i++) if (joined[i]) n++;
                return n;
            }
        }

        public void Reset()
        {
            for (int i = 0; i < joined.Length; i++) joined[i] = false;
        }

        public void PollHotJoin()
        {
            for (int i = 0; i < ToloData.KeyMaps.Length; i++)
            {
                if (joined[i]) continue;
                KeyMap km = ToloData.KeyMaps[i];
                if (Input.GetKeyDown(km.shoot) || Input.GetKeyDown(km.cross))
                {
                    joined[i] = true;
                }
            }
        }

        public ToloControl Get(int slot)
        {
            ToloControl c = pool[Mathf.Clamp(slot, 0, pool.Length - 1)];
            c.Clear();
            if (!joined[slot]) return c;
            KeyMap km = ToloData.KeyMaps[slot];
            float x = 0f;
            float z = 0f;
            if (Input.GetKey(km.left)) x -= 1f;
            if (Input.GetKey(km.right)) x += 1f;
            if (Input.GetKey(km.up)) z -= 1f;
            if (Input.GetKey(km.down)) z += 1f;
            float len = Mathf.Sqrt(x * x + z * z);
            if (len > 1f)
            {
                x /= len;
                z /= len;
            }
            c.mx = x;
            c.mz = z;
            c.shootHeld = Input.GetKey(km.shoot);
            c.shootPressed = Input.GetKeyDown(km.shoot);
            c.shortPressed = Input.GetKeyDown(km.shortPass);
            c.longPressed = Input.GetKeyDown(km.longPass);
            c.longHeld = Input.GetKey(km.longPass);
            c.crossPressed = Input.GetKeyDown(km.cross);
            c.crossHeld = Input.GetKey(km.cross);
            c.sprint = Input.GetKey(km.sprint);
            c.switchPressed = Input.GetKeyDown(km.switchKey);
            c.switchHeld = Input.GetKey(km.switchKey);
            c.fartPressed = slot == 0 && Input.GetKeyDown(KeyCode.G);
            c.fartHeld = slot == 0 && Input.GetKey(KeyCode.G);
            return c;
        }
    }
}
