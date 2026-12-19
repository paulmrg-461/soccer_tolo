using UnityEngine;

namespace Tolo
{
    // Cuadro del replay de gol (30 Hz, buffer circular de 120 cuadros = 4 s).
    public class ToloReplayFrame
    {
        public Vector3 ballPos;
        public Vector3 ballVel;
        public readonly Vector3[] playerPos = new Vector3[10];
        public readonly float[] playerFace = new float[10];
    }
}
