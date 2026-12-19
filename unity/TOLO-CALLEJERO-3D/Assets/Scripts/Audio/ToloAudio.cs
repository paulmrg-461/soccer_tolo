using System;
using System.Collections.Generic;
using UnityEngine;

namespace Tolo
{
    // Audio y voz procedural: no requiere assets externos.
    // Los gritos del comentarista se muestran como subtitulos/avisos mediante ToloVoice;
    // el puente de voz nativo (SAPI/Android TTS) queda aislado para una etapa posterior.
    public class ToloAudio
    {
        private readonly Dictionary<string, AudioClip> clips = new Dictionary<string, AudioClip>();
        private AudioSource sfx;
        private AudioSource crowd;
        private AudioSource music;
        private float sfxVol = 0.85f;
        private float musicVol = 0.55f;
        private const int Rate = 22050;

        public void Init(GameObject host)
        {
            sfx = host.AddComponent<AudioSource>();
            sfx.playOnAwake = false;
            sfx.spatialBlend = 0f;
            crowd = host.AddComponent<AudioSource>();
            crowd.playOnAwake = false;
            crowd.loop = true;
            crowd.spatialBlend = 0f;
            music = host.AddComponent<AudioSource>();
            music.playOnAwake = false;
            music.loop = true;
            music.spatialBlend = 0f;

            clips["kick"] = MakeTone("kick", 150f, 58f, 0.14f, 0.55f, false, 0.25f);
            clips["kick2"] = MakeTone("kick2", 190f, 70f, 0.11f, 0.42f, false, 0.2f);
            clips["hit"] = MakeNoise("hit", 0.2f, 0.55f, 900f);
            clips["clash"] = MakeNoise("clash", 0.28f, 0.5f, 420f);
            clips["whistle"] = MakeTone("whistle", 2300f, 2450f, 0.32f, 0.28f, false, 0f, 0.08f);
            clips["horn"] = MakeChord("horn", 0.75f, 196f, 247f, 294f, 0.26f);
            clips["ui"] = MakeTone("ui", 760f, 880f, 0.06f, 0.25f, false, 0f);
            clips["bounce"] = MakeTone("bounce", 240f, 170f, 0.06f, 0.22f, false, 0.1f);
            clips["zap"] = MakeNoise("zap", 0.22f, 0.36f, 3200f);
            clips["crash"] = MakeNoise("crash", 0.55f, 0.62f, 300f);
            clips["tick"] = MakeTone("tick", 1000f, 1000f, 0.055f, 0.26f, false, 0f);
            clips["goal"] = MakeChord("goal", 1.5f, 261.6f, 329.6f, 392f, 0.3f);
            clips["post"] = MakeTone("post", 420f, 360f, 0.2f, 0.5f, false, 0.12f);
            clips["bark"] = MakeTone("bark", 520f, 180f, 0.17f, 0.55f, true, 0.08f);
            clips["heal"] = MakeChord("heal", 0.5f, 523.2f, 659.2f, 783.9f, 0.25f);
            clips["pickup"] = MakeTone("pickup", 620f, 1240f, 0.13f, 0.35f, false, 0f);
            clips["pass"] = MakeTone("pass", 240f, 180f, 0.08f, 0.3f, false, 0.1f);
            clips["save"] = MakeNoise("save", 0.18f, 0.5f, 1200f);
            clips["whoosh"] = MakeNoise("whoosh", 0.16f, 0.35f, 2400f);
            clips["fart"] = MakeTone("fart", 150f, 62f, 0.34f, 0.45f, true, 0.22f, 0.15f);
            clips["jingle"] = MakeChord("jingle", 0.45f, 392f, 493.9f, 587.3f, 0.24f);
            clips["end"] = MakeChord("end", 1.2f, 261.6f, 311.1f, 392f, 0.28f);
            clips["thunder"] = MakeNoise("thunder", 0.95f, 0.55f, 170f);

            AudioClip crowdClip = MakeNoise("crowd", 2.2f, 0.26f, 480f);
            clips["crowd"] = crowdClip;
            crowd.clip = crowdClip;
            AudioClip musicClip = MakeMusic("music", 4.0f);
            music.clip = musicClip;
        }

        public void StartAmbient()
        {
            if (crowd != null && crowd.clip != null && !crowd.isPlaying) crowd.Play();
            if (music != null && music.clip != null && !music.isPlaying) music.Play();
        }

        public void StopAmbient()
        {
            if (crowd != null && crowd.isPlaying) crowd.Stop();
            if (music != null && music.isPlaying) music.Stop();
        }

        public void SetVolumes(float musicValue, float sfxValue)
        {
            musicVol = Mathf.Clamp01(musicValue);
            sfxVol = Mathf.Clamp01(sfxValue);
            if (sfx != null) sfx.volume = sfxVol;
            if (crowd != null) crowd.volume = 0.22f * sfxVol;
            if (music != null) music.volume = 0.15f * musicVol;
        }

        public void Play(string name, float volume = 1f)
        {
            if (sfx == null) return;
            AudioClip clip;
            if (!clips.TryGetValue(name, out clip) || clip == null) return;
            sfx.PlayOneShot(clip, Mathf.Clamp01(volume) * sfxVol);
        }

        private static AudioClip BuildClip(string name, float seconds, Func<float, int, float> sample)
        {
            int n = Mathf.Max(1, Mathf.RoundToInt(seconds * Rate));
            float[] data = new float[n];
            float peak = 0f;
            for (int i = 0; i < n; i++)
            {
                float s = sample((float)i / Rate, i);
                data[i] = s;
                if (Mathf.Abs(s) > peak) peak = Mathf.Abs(s);
            }
            if (peak > 0.98f)
            {
                float k = 0.98f / peak;
                for (int i = 0; i < n; i++) data[i] *= k;
            }
            AudioClip clip = AudioClip.Create(name, n, 1, Rate, false);
            clip.SetData(data, 0);
            return clip;
        }

        private static AudioClip MakeTone(string name, float f0, float f1, float dur, float vol, bool square, float noise, float vibrato = 0f)
        {
            float phase = 0f;
            System.Random rnd = new System.Random(name.GetHashCode() + 17);
            return BuildClip(name, dur, delegate(float t, int i)
            {
                float k = t / Mathf.Max(0.001f, dur);
                float f = Mathf.Lerp(f0, f1, k);
                if (vibrato > 0f) f *= 1f + Mathf.Sin(t * 60f) * vibrato;
                phase += f / Rate * Mathf.PI * 2f;
                float w = Mathf.Sin(phase);
                if (square) w = w > 0f ? 0.7f : -0.7f;
                float env = Mathf.Min(1f, t / 0.008f) * Mathf.Pow(1f - k, 1.5f);
                float nz = noise > 0f ? ((float)rnd.NextDouble() * 2f - 1f) * noise : 0f;
                return (w * (1f - noise * 0.5f) + nz) * vol * env;
            });
        }

        private static AudioClip MakeNoise(string name, float dur, float vol, float cutoff)
        {
            System.Random rnd = new System.Random(name.GetHashCode() + 31);
            float lp = 0f;
            float a = Mathf.Clamp01(cutoff / (Rate * 0.5f));
            return BuildClip(name, dur, delegate(float t, int idx)
            {
                float k = t / Mathf.Max(0.001f, dur);
                float nz = (float)rnd.NextDouble() * 2f - 1f;
                lp += (nz - lp) * a;
                float env = Mathf.Min(1f, t / 0.01f) * Mathf.Pow(1f - k, 1.3f);
                return lp * vol * env;
            });
        }

        private static AudioClip MakeChord(string name, float dur, float f1, float f2, float f3, float vol)
        {
            return BuildClip(name, dur, delegate(float t, int i)
            {
                float k = t / dur;
                float env = Mathf.Min(1f, t / 0.02f) * Mathf.Pow(1f - k, 0.8f);
                float s = Mathf.Sin(t * f1 * Mathf.PI * 2f) * 0.45f +
                          Mathf.Sin(t * f2 * Mathf.PI * 2f) * 0.32f +
                          Mathf.Sin(t * f3 * Mathf.PI * 2f) * 0.23f;
                return s * vol * env;
            });
        }

        private static AudioClip MakeMusic(string name, float dur)
        {
            return BuildClip(name, dur, delegate(float t, int i)
            {
                // ritmo muy suave de fondo, casi ambiente
                float beat = Mathf.Repeat(t, 0.5f);
                float kick = Mathf.Sin(beat * 90f * Mathf.PI * 2f) * Mathf.Exp(-beat * 22f) * 0.25f;
                float pad = (Mathf.Sin(t * 110f * Mathf.PI * 2f) + Mathf.Sin(t * 164.8f * Mathf.PI * 2f) * 0.5f) * 0.035f;
                return (kick + pad) * 0.8f;
            });
        }
    }
}
