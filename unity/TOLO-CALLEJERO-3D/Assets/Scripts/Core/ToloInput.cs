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

        public void ClearEdges()
        {
            shootPressed = false;
            shortPressed = false;
            longPressed = false;
            crossPressed = false;
            itemPressed = false;
            switchPressed = false;
            fartPressed = false;
        }
    }

    // Entrada de teclado P1-P4 + mandos (Joy1X..Joy4Y de InputManager.asset)
    // + controles tactiles para Android. Mantiene hot-join por tecla/boton.
    public class ToloInput
    {
        public static KeyMap[] ActiveMaps = ToloData.BuildActiveKeyMaps(null);
        public static void ApplyRemap(int[] remap)
        {
            ActiveMaps = ToloData.BuildActiveKeyMaps(remap);
        }

        public readonly bool[] joined = new bool[ToloData.MaxHumans];
        public readonly bool[] aliasP1 = new bool[ToloData.MaxHumans];
        private readonly ToloControl[] pool = new ToloControl[ToloData.MaxHumans];

        private static readonly string[] JoyXNames = { "Joy1X", "Joy2X", "Joy3X", "Joy4X" };
        private static readonly string[] JoyYNames = { "Joy1Y", "Joy2Y", "Joy3Y", "Joy4Y" };
        private static readonly KeyCode[] JoyA = { KeyCode.Joystick1Button0, KeyCode.Joystick2Button0, KeyCode.Joystick3Button0, KeyCode.Joystick4Button0 };
        private static readonly KeyCode[] JoyB = { KeyCode.Joystick1Button1, KeyCode.Joystick2Button1, KeyCode.Joystick3Button1, KeyCode.Joystick4Button1 };
        private static readonly KeyCode[] JoyX = { KeyCode.Joystick1Button2, KeyCode.Joystick2Button2, KeyCode.Joystick3Button2, KeyCode.Joystick4Button2 };
        private static readonly KeyCode[] JoyY = { KeyCode.Joystick1Button3, KeyCode.Joystick2Button3, KeyCode.Joystick3Button3, KeyCode.Joystick4Button3 };
        private static readonly KeyCode[] JoyLB = { KeyCode.Joystick1Button4, KeyCode.Joystick2Button4, KeyCode.Joystick3Button4, KeyCode.Joystick4Button4 };
        private static readonly KeyCode[] JoyRB = { KeyCode.Joystick1Button5, KeyCode.Joystick2Button5, KeyCode.Joystick3Button5, KeyCode.Joystick4Button5 };
        private static readonly KeyCode[] JoyStart = { KeyCode.Joystick1Button7, KeyCode.Joystick2Button7, KeyCode.Joystick3Button7, KeyCode.Joystick4Button7 };
        private static bool joyAxesChecked;
        private static bool joyAxesOk = true;

        // Tactil Android (lo escribe ToloUI con los botones en pantalla).
        public bool TouchUp;
        public bool TouchDown;
        public bool TouchLeft;
        public bool TouchRight;
        public bool TouchShoot;
        public bool TouchShort;
        public bool TouchCross;
        public bool TouchLong;
        public bool TouchSprint;
        private bool prevTouchShoot;
        private bool prevTouchShort;
        private bool prevTouchCross;
        private bool prevTouchLong;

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

        private static float JoyAxis(string[] names, int slot)
        {
            if (!joyAxesChecked)
            {
                joyAxesChecked = true;
                try { Input.GetAxisRaw(JoyXNames[0]); }
                catch (System.Exception) { joyAxesOk = false; }
            }
            if (!joyAxesOk) return 0f;
            try { return Input.GetAxisRaw(names[Mathf.Clamp(slot, 0, 3)]); }
            catch (System.Exception) { return 0f; }
        }

        public static bool GamepadStartPressed()
        {
            for (int i = 0; i < JoyStart.Length; i++)
                if (Input.GetKeyDown(JoyStart[i])) return true;
            return false;
        }

        public void ClearTouch()
        {
            TouchUp = false; TouchDown = false; TouchLeft = false; TouchRight = false;
            TouchShoot = false; TouchShort = false; TouchCross = false; TouchLong = false; TouchSprint = false;
            prevTouchShoot = false; prevTouchShort = false; prevTouchCross = false; prevTouchLong = false;
        }

        public void Reset()
        {
            for (int i = 0; i < joined.Length; i++) { joined[i] = false; aliasP1[i] = false; }
            ClearTouch();
        }

        public void PollHotJoin()
        {
            for (int i = 0; i < ActiveMaps.Length; i++)
            {
                if (joined[i]) continue;
                if (i >= 4) continue;
                KeyMap km = ActiveMaps[i];
                bool key = Input.GetKeyDown(km.shoot) || Input.GetKeyDown(km.cross);
                bool pad = Input.GetKeyDown(JoyA[i]) || Input.GetKeyDown(JoyB[i]) ||
                           Input.GetKeyDown(JoyX[i]) || Input.GetKeyDown(JoyY[i]) ||
                           Input.GetKeyDown(JoyStart[i]);
                if (key || pad) joined[i] = true;
            }
        }

        public ToloControl Get(int slot)
        {
            slot = Mathf.Clamp(slot, 0, pool.Length - 1);
            ToloControl c = pool[slot];
            c.Clear();
            if (!joined[slot]) return c;
            bool useP0 = slot == 0 || aliasP1[slot];
            KeyMap km = ActiveMaps[Mathf.Clamp(useP0 ? 0 : slot, 0, ActiveMaps.Length - 1)];
            float x = 0f;
            float z = 0f;
            if (Input.GetKey(km.left)) x -= 1f;
            if (Input.GetKey(km.right)) x += 1f;
            if (Input.GetKey(km.up)) z -= 1f;
            if (Input.GetKey(km.down)) z += 1f;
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
            c.fartPressed = useP0 && Input.GetKeyDown(KeyCode.G);
            c.fartHeld = useP0 && Input.GetKey(KeyCode.G);

            // Mando del jugador (Joy{slot+1}X / Y + botones Xbox).
            int js = Mathf.Clamp(useP0 ? 0 : slot, 0, 3);
            float jx = JoyAxis(JoyXNames, js);
            float jy = JoyAxis(JoyYNames, js);
            if (Mathf.Abs(jx) > 0.19f) x += jx;
            if (Mathf.Abs(jy) > 0.19f) z -= jy;
            c.shootHeld |= Input.GetKey(JoyX[js]);
            c.shootPressed |= Input.GetKeyDown(JoyX[js]);
            c.shortPressed |= Input.GetKeyDown(JoyA[js]);
            c.longHeld |= Input.GetKey(JoyY[js]);
            c.longPressed |= Input.GetKeyDown(JoyY[js]);
            c.crossHeld |= Input.GetKey(JoyB[js]);
            c.crossPressed |= Input.GetKeyDown(JoyB[js]);
            c.sprint |= Input.GetKey(JoyRB[js]);
            c.switchHeld |= Input.GetKey(JoyLB[js]);
            c.switchPressed |= Input.GetKeyDown(JoyLB[js]);

            // Tactil solo para P1.
            if (useP0)
            {
                if (TouchLeft) x -= 1f;
                if (TouchRight) x += 1f;
                if (TouchUp) z -= 1f;
                if (TouchDown) z += 1f;
                c.shootHeld |= TouchShoot;
                c.shootPressed |= TouchShoot && !prevTouchShoot;
                c.shortPressed |= TouchShort && !prevTouchShort;
                c.longHeld |= TouchLong;
                c.longPressed |= TouchLong && !prevTouchLong;
                c.crossHeld |= TouchCross;
                c.crossPressed |= TouchCross && !prevTouchCross;
                c.sprint |= TouchSprint;
                prevTouchShoot = TouchShoot;
                prevTouchShort = TouchShort;
                prevTouchCross = TouchCross;
                prevTouchLong = TouchLong;
            }

            float len = Mathf.Sqrt(x * x + z * z);
            if (len > 1f)
            {
                x /= len;
                z /= len;
            }
            c.mx = x;
            c.mz = z;
            return c;
        }
    }
}
