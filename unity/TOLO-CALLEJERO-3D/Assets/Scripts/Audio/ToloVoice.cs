using UnityEngine;

namespace Tolo
{
    // Cola liviana de comentarios y subtitulos. El texto se muestra en el HUD;
    // el puente de sintesis de voz nativo se enchufa en SayNative cuando este disponible.
    public class ToloVoice
    {
        private NativeTts tts;
        public bool voiceEnabled = true;
        public float volume = 0.9f;
        public string subtitle = "";
        public float subtitleTimer;
        public string banner = "";
        public string bannerSub = "";
        public float bannerTimer;
        public float bannerDuration = 2.2f;

        public void SetMuted(bool muted)
        {
            voiceEnabled = !muted;
            if (tts != null) tts.Enabled = voiceEnabled && volume > 0.01f;
        }

        public void SetVolume(float value)
        {
            volume = Mathf.Clamp01(value);
            if (tts != null)
            {
                tts.SetVolume(volume);
                tts.Enabled = voiceEnabled && volume > 0.01f;
            }
        }

        private void SpeakNative(string text)
        {
            if (!voiceEnabled || volume <= 0.01f) return;
            if (tts == null) tts = new NativeTts();
            tts.SetVolume(volume);
            tts.Enabled = true;
            tts.Speak(text);
        }

        public void Shutdown()
        {
            if (tts != null) { tts.Shutdown(); tts = null; }
        }

        public void Clear()
        {
            subtitle = "";
            subtitleTimer = 0f;
            banner = "";
            bannerSub = "";
            bannerTimer = 0f;
        }

        public void Say(string text, float duration = 2.6f, bool alsoBanner = false, string bannerSecondary = "")
        {
            if (string.IsNullOrEmpty(text)) return;
            subtitle = text;
            subtitleTimer = Mathf.Max(subtitleTimer, duration);
            SpeakNative(text);
            if (alsoBanner)
            {
                Banner(text, bannerSecondary, Mathf.Min(duration, 2.2f));
            }
#if UNITY_EDITOR || DEVELOPMENT_BUILD
            Debug.Log("[VOZ] " + text);
#endif
        }

        public void Banner(string text, string sub, float duration = 2.1f)
        {
            if (string.IsNullOrEmpty(text)) return;
            banner = text;
            bannerSub = sub ?? "";
            bannerTimer = duration;
            bannerDuration = duration;
        }

        public void Update(float dt)
        {
            if (subtitleTimer > 0f)
            {
                subtitleTimer -= dt;
                if (subtitleTimer <= 0f) { subtitleTimer = 0f; subtitle = ""; }
            }
            if (bannerTimer > 0f)
            {
                bannerTimer -= dt;
                if (bannerTimer <= 0f) { bannerTimer = 0f; banner = ""; bannerSub = ""; }
            }
        }
    }
}
