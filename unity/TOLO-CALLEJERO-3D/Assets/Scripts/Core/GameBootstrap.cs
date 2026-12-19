using UnityEngine;

namespace Tolo
{
    // Arranque automatico: al cargar cualquier escena crea el juego completo
    // (mundo, jugadores, camara, audio y UI) sin depender de prefabs ni escenas armadas.
    public class GameBootstrap : MonoBehaviour
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        private static void Boot()
        {
            if (ToloGame.Instance != null) return;
            GameObject go = new GameObject("ToloCallejero3D");
            go.AddComponent<ToloGame>();
            go.AddComponent<ToloUI>();
        }
    }
}
