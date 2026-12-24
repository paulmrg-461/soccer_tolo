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
        private string venueId = "mercayork";
        private float venueTimer = 1.2f;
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
            // Sonidos propios de los 21 objetos (paridad web)
            clips["slap"] = MakeNoise("slap", 0.1f, 0.55f, 2400f);
            clips["hammer"] = MakeTone("hammer", 170f, 55f, 0.22f, 0.62f, false, 0.25f);
            clips["chain"] = MakeNoise("chain", 0.24f, 0.52f, 1600f);
            clips["spray"] = MakeNoise("spray", 0.55f, 0.35f, 2200f);
            clips["chair"] = MakeNoise("chair", 0.32f, 0.55f, 520f);
            clips["helmet"] = MakeTone("helmet", 520f, 260f, 0.22f, 0.5f, true, 0.15f);
            clips["stick"] = MakeTone("stick", 240f, 110f, 0.14f, 0.5f, false, 0.2f);
            clips["baton"] = MakeTone("baton", 180f, 88f, 0.18f, 0.52f, false, 0.2f);
            clips["pepino"] = MakeNoise("pepino", 0.16f, 0.48f, 700f);
            clips["brick"] = MakeTone("brick", 72f, 38f, 0.35f, 0.6f, true, 0.2f);
            clips["fish"] = MakeNoise("fish", 0.18f, 0.45f, 900f);
            clips["pan"] = MakeChord("pan", 0.35f, 880f, 1320f, 1760f, 0.34f);
            clips["hose"] = MakeNoise("hose", 0.4f, 0.35f, 1800f);
            clips["rake"] = MakeNoise("rake", 0.3f, 0.42f, 2400f);
            clips["splash"] = MakeNoise("splash", 0.38f, 0.5f, 1200f);
            clips["smoke"] = MakeNoise("smoke", 0.55f, 0.42f, 380f);
            clips["wrench"] = MakeTone("wrench", 1320f, 540f, 0.24f, 0.52f, true, 0.12f);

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

        public void SetVenueAmbience(string id)
        {
            venueId = string.IsNullOrEmpty(id) ? "mercayork" : id;
            venueTimer = 0.8f;
        }

        public void UpdateVenueAmbience(float dt, bool active)
        {
            if (!active || sfx == null) return;
            venueTimer -= dt;
            if (venueTimer > 0f) return;
            venueTimer = UnityEngine.Random.Range(2.2f, 5f);
            string key = "venue_" + venueId;
            AudioClip clip;
            if (!clips.TryGetValue(key, out clip) || clip == null)
            {
                clip = MakeVenueClip(venueId);
                clips[key] = clip;
            }
            sfx.PlayOneShot(clip, Mathf.Clamp01(0.3f * sfxVol));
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

        private static AudioClip MakeVenueClip(string id)
        {
            float dur = 1.9f;
            return BuildClip("venue_" + id, dur, delegate(float t, int i)
            {
                float fade = Mathf.Min(1f, t / 0.04f) * Mathf.Clamp01((dur - t) / 0.12f);
                float s = 0f;
                const float TAU = Mathf.PI * 2f;
                switch (id)
                {
                    case "popayork":
                        s = Mathf.Sin(t * 660f * TAU) * Mathf.Exp(-t * 1.4f) * 0.5f +
                            Mathf.Sin(t * 1320f * TAU) * Mathf.Exp(-t * 2.1f) * 0.18f +
                            Mathf.Sin(t * 880f * TAU) * Mathf.Max(0f, Mathf.Sin((t - 0.25f) * 12f)) * 0.14f;
                        break;
                    case "caucanistan":
                    case "pichinguillo": {
                        float wind = Mathf.Sin(t * 470f * TAU + Mathf.Sin(t * 2.1f) * 2.2f) * 0.16f;
                        float chirp = (Mathf.Sin(t * 1800f * TAU) * 0.22f + Mathf.Sin(t * 2300f * TAU) * 0.12f) *
                                      Mathf.Max(0f, Mathf.Sin((t - 0.35f) * 26f)) * Mathf.Exp(-t * 1.1f);
                        s = wind + chirp;
                        break;
                    }
                    case "guatarilla": {
                        float pulse = Mathf.Pow(Mathf.Max(0f, Mathf.Sin(t * TAU * 3.3f)), 8f);
                        s = Mathf.Sin(t * 330f * TAU) * 0.22f + Mathf.Sin(t * 495f * TAU) * 0.15f + pulse * Mathf.Sin(t * 175f * TAU) * 0.2f;
                        break;
                    }
                    case "tuquerres":
                        s = Mathf.Sin(t * 720f * TAU + Mathf.Sin(t * 1.3f) * 3f) * 0.14f +
                            Mathf.Sin(t * 880f * TAU) * Mathf.Max(0f, Mathf.Sin((t - 0.3f) * 8f)) * 0.1f;
                        break;
                    case "elchochal": {
                        float cock = (Mathf.Sin(t * 700f * TAU) * 0.2f + Mathf.Sin(t * 920f * TAU) * 0.15f) *
                                     Mathf.Max(0f, Mathf.Sin((t - 0.2f) * 18f)) * Mathf.Exp(-t * 0.9f);
                        s = Mathf.Sin(t * 120f * TAU) * 0.2f * Mathf.Exp(-t * 1.2f) + cock;
                        break;
                    }
                    case "palogrande":
                        s = Mathf.Sin(t * 520f * TAU + Mathf.Sin(t * 1.7f) * 2f) * 0.11f + Mathf.Sin(t * 780f * TAU) * 0.05f;
                        break;
                    default: // mercayork: tráfico y bocinas lejanas
                        s = Mathf.Sin(t * 392f * TAU) * 0.16f * Mathf.Exp(-t * 2.2f) +
                            Mathf.Sin(t * 523f * TAU) * 0.12f * Mathf.Max(0f, Mathf.Sin((t - 0.12f) * 12f)) +
                            Mathf.Sin(t * 170f * TAU) * 0.1f;
                        break;
                }
                return s * fade * 0.5f;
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
