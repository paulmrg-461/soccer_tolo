using System.Collections.Generic;
using UnityEngine;

namespace Tolo
{
    // Jugador de cancha (humano o IA). La fisica y decisiones viven en ToloGame/ToloAI;
    // esta clase guarda estado, estadisticas y la representacion visual procedural.
    public class ToloPlayer
    {
        public int teamId;
        public int teamPreset;
        public int index;
        public int humanSlot = -1;
        public bool active;
        public string name;
        public PlayerInfo info;
        public TeamInfo team;
        public SizeProfile size;
        public GameObject rootGo;

        public bool IsGK { get; private set; }
        public bool IsHuman { get { return humanSlot >= 0; } }
        public bool IsDown { get { return dead; } }
        public bool CanAct { get { return !dead && stunTimer <= 0f; } }

        public float maxHp;
        public float hp;
        public float stamina = 100f;
        public float baseSpeed;
        public float sprintSpeed;
        public float accel;
        public float turn;
        public float damage = 1f;
        public float damageTaken = 1f;
        public float shotPower = 1f;
        public float tackleCdMult = 1f;
        public float control = 1f;

        public Vector3 pos;
        public Vector2 vel;
        public Vector2 facing = Vector2.right;
        public float speed;
        public float faceAngle;

        public bool dead;
        public float stunTimer;
        public float slowTimer;
        public float invuln;
        public float tackleCd;
        public float tackleTimer;
        public float tacklePower = 1f;
        public bool tackleBrutal;
        public Vector2 tackleDir = Vector2.right;
        public bool tackleBallHit;
        public List<object> tackleHit = new List<object>();
        public float itemCooldown;
        public float headerCd;
        public float kickAnim;
        public float deadTime;
        public float reviveIn;
        public float chargingTime;
        public bool charging;
        public float charge;
        public float actionCharge;
        public float fartCd;
        public float fartCharge;
        public float dashTimer;
        public Vector2 dashDir = Vector2.right;
        public bool cover;
        public bool staminaBlocked;
        public float celebrateTimer;
        public float hitFlash;
        public float stepTimer;
        public float aiShootCd;
        public float aiThinkTimer;
        public float aiMood;
        public float reviveTimer;
        public float buffSpeed;
        public float buffSpeedTimer;
        public float lastKickAt = -10f;
        public string itemId;
        public int itemUses;
        public int helmet;
        public float helmetTimer;
        public float lastSaveAt = -10f;
        public bool prevItem;
        public bool prevCross;
        public bool prevShoot;
        public bool prevShort;
        public bool prevLong;
        public bool lowHealthSaid;
        public string crossMode;
        public ToloPlayer oneTwoWith;
        public float oneTwoTimer;

        // Estadisticas del partido
        public int goals;
        public int kills;
        public int assists;
        public int tackles;
        public int passes;
        public int hits;
        public int itemsPicked;
        public int shots;
        public int saves;
        public int deaths;

        private static readonly Color[] SlotMarkerCols =
        {
            ToloData.C(0x4b8cff), ToloData.C(0xffd23f), ToloData.C(0xff5b8d), ToloData.C(0x9bff5a),
        };
        public ToloControl ctrl = new ToloControl();
        public readonly ToloControl aiCtrl = new ToloControl();
        public ToloCharacterVisual vis;
        public Transform parent;

        public void Init(Transform playersRoot, TeamInfo tm, PlayerInfo pi, int side, int idx, int preset)
        {
            teamId = side;
            teamPreset = preset;
            index = idx;
            team = tm;
            info = pi;
            name = pi.name;
            IsGK = pi.gk || idx == 4;
            parent = playersRoot;
            size = ToloData.Size(pi.size);
            float bodyHp = pi.bodyType == "fat" ? 1.08f : (pi.bodyType == "thin" ? 0.94f : 1f);
            maxHp = Mathf.Round(size.hp * bodyHp);
            hp = maxHp;
            baseSpeed = size.baseSpeed * (pi.bodyType == "fat" ? 0.96f : (pi.bodyType == "thin" ? 1.035f : 1f));
            sprintSpeed = size.sprintSpeed * (pi.bodyType == "thin" ? 1.03f : (pi.bodyType == "fat" ? 0.97f : 1f));
            accel = size.accel;
            turn = size.turn;
            damage = size.damage;
            damageTaken = size.damageTaken;
            shotPower = size.shotPower;
            tackleCdMult = size.tackleCd;
            control = 1f;

            rootGo = new GameObject("Player_" + side + "_" + idx + "_" + pi.name.Replace(" ", "_"));
            rootGo.transform.SetParent(playersRoot, false);
            vis = ToloVisuals.BuildCharacter(rootGo.transform, pi, tm, size, IsGK);
            if (rootGo.transform.parent == null) rootGo.transform.SetParent(playersRoot, false);
            rootGo.transform.localPosition = Vector3.zero;
            active = true;
            faceAngle = side == 0 ? Mathf.PI * 0.5f : -Mathf.PI * 0.5f;
        }

        public void Dispose()
        {
            if (rootGo != null) Object.Destroy(rootGo);
            else if (vis != null && vis.root != null) Object.Destroy(vis.root.gameObject);
            active = false;
        }

        public Vector2 Forward
        {
            get { return new Vector2(Mathf.Sin(faceAngle), Mathf.Cos(faceAngle)); }
        }

        public void Reset(Vector3 startPos, Vector2 faceDir, bool fullHeal = true)
        {
            pos = new Vector3(startPos.x, 0f, startPos.z);
            vel = Vector2.zero;
            Vector2 n = ToloMath.Norm(faceDir, Vector2.right);
            faceAngle = Mathf.Atan2(n.x, n.y);
            facing = n;
            speed = 0f;
            dead = false;
            stunTimer = 0f;
            slowTimer = 0f;
            invuln = fullHeal ? 0f : 1.2f;
            tackleCd = 0f;
            tackleTimer = 0f;
            tacklePower = 1f;
            tackleBrutal = false;
            tackleBallHit = false;
            tackleHit.Clear();
            itemCooldown = 0f;
            headerCd = 0f;
            kickAnim = 0f;
            deadTime = 0f;
            reviveTimer = 0f;
            reviveIn = 0f;
            chargingTime = 0f;
            charging = false;
            charge = 0f;
            actionCharge = 0f;
            fussReset();
            cover = false;
            staminaBlocked = false;
            celebrateTimer = 0f;
            hitFlash = 0f;
            cover = false;
            helmet = 0;
            helmetTimer = 0f;
            prevItem = false;
            prevCross = false;
            prevShoot = false;
            prevShort = false;
            prevLong = false;
            lowHealthSaid = false;
            lastSaveAt = -10f;
            if (fullHeal) ClearItem();
            aiShootCd = ToloMath.Rand(0.2f, 0.9f);
            aiThinkTimer = 0f;
            oneTwoWith = null;
            oneTwoTimer = 0f;
            ctrl.Clear();
            aiCtrl.Clear();
            if (fullHeal)
            {
                hp = maxHp;
                stamina = 100f;
                goals = 0;
                kills = 0;
                assists = 0;
                tackles = 0;
                passes = 0;
                hits = 0;
                itemsPicked = 0;
                shots = 0;
                saves = 0;
                deaths = 0;
                reviveIn = 0f;
            }
            if (vis != null && vis.root != null) vis.root.gameObject.SetActive(true);
        }

        private void fussReset()
        {
            fartCd = 0f;
            fartCharge = 0f;
            dashTimer = 0f;
            buffSpeed = 0f;
            buffSpeedTimer = 0f;
            lastKickAt = -10f;
        }

        public void Revive(Vector3 at, float hpRatio = 0.65f)
        {
            dead = false;
            hp = Mathf.Max(1f, maxHp * hpRatio);
            stunTimer = 0f;
            slowTimer = 0f;
            invuln = 2.2f;
            deadTime = 0f;
            reviveTimer = 0f;
            reviveIn = 0f;
            lowHealthSaid = false;
            stamina = Mathf.Max(stamina, 70f);
            pos = new Vector3(at.x, 0f, at.z);
            vel = Vector2.zero;
            if (vis != null && vis.root != null) vis.root.gameObject.SetActive(true);
        }

        public bool AddItem(string id)
        {
            if (!string.IsNullOrEmpty(itemId) || dead) return false;
            ItemInfo def = ToloData.Item(id);
            itemId = id;
            itemUses = def.uses;
            itemCooldown = 0f;
            itemsPicked++;
            ToloVisuals.SetHeldItem(vis, def);
            return true;
        }

        public void ClearItem()
        {
            itemId = null;
            itemUses = 0;
            ToloVisuals.SetHeldItem(vis, null);
        }

        public void ConsumeItemUse(int amount = 1)
        {
            if (string.IsNullOrEmpty(itemId)) return;
            itemUses -= amount;
            if (itemUses <= 0) ClearItem();
        }

        public bool TakeDamage(float amount, ToloPlayer source, ToloGame game)
        {
            if (dead) return false;
            float dmg = amount * damageTaken;
            if (cover) dmg *= 0.35f;
            if (helmetTimer > 0f) dmg = 0f;
            hp = Mathf.Max(0f, hp - dmg);
            hitFlash = Mathf.Max(hitFlash, 0.18f);
            if (hp <= 0f)
            {
                Die(source, game);
                return true;
            }
            if (game != null) game.CheckLowHealth(this);
            return false;
        }

        public void Die(ToloPlayer source, ToloGame game)
        {
            if (dead) return;
            dead = true;
            hp = 0f;
            cover = false;
            helmet = 0;
            helmetTimer = 0f;
            stunTimer = 0f;
            charging = false;
            charge = 0f;
            actionCharge = 0f;
            tackleTimer = 0f;
            itemCooldown = 0f;
            dashTimer = 0f;
            vel = Vector2.zero;
            deaths++;
            deadTime = 0f;
            reviveIn = 0f;
            ClearItem();
            UpdateVisual(0f, false, Time.time);
        }

        public bool Stun(float dur, float kx, float kz, float force, ToloGame game)
        {
            if (dead) return false;
            if (stunTimer > 0f) return false;
            if (helmetTimer > 0f)
            {
                helmetTimer = 0f;
                hitFlash = 0.28f;
                return false;
            }
            float resist = size != null ? size.stunResist : 1f;
            float knockResist = size != null ? size.knockResist : 1f;
            if (cover)
            {
                dur *= 0.35f;
                force *= 0.4f;
            }
            stunTimer = Mathf.Max(stunTimer, dur * resist);
            vel = new Vector2(kx * force * knockResist, kz * force * knockResist);
            charging = false;
            charge = 0f;
            actionCharge = 0f;
            tackleTimer = 0f;
            hitFlash = Mathf.Max(hitFlash, 0.2f);
            return true;
        }

        public void TickTimers(float dt)
        {
            if (invuln > 0f) invuln = Mathf.Max(0f, invuln - dt);
            if (helmetTimer > 0f) helmetTimer = Mathf.Max(0f, helmetTimer - dt);
            if (dead)
            {
                deadTime += dt;
                if (reviveIn > 0f) reviveIn = Mathf.Max(0f, reviveIn - dt);
                return;
            }
            if (stunTimer > 0f) stunTimer = Mathf.Max(0f, stunTimer - dt);
            if (slowTimer > 0f) slowTimer = Mathf.Max(0f, slowTimer - dt);
            if (tackleCd > 0f) tackleCd = Mathf.Max(0f, tackleCd - dt);
            if (tackleTimer > 0f) tackleTimer = Mathf.Max(0f, tackleTimer - dt);
            if (itemCooldown > 0f) itemCooldown = Mathf.Max(0f, itemCooldown - dt);
            if (headerCd > 0f) headerCd = Mathf.Max(0f, headerCd - dt);
            if (kickAnim > 0f) kickAnim = Mathf.Max(0f, kickAnim - dt);
            if (fartCd > 0f) fartCd = Mathf.Max(0f, fartCd - dt);
            if (dashTimer > 0f) dashTimer = Mathf.Max(0f, dashTimer - dt);
            if (aiShootCd > 0f) aiShootCd = Mathf.Max(0f, aiShootCd - dt);
            if (celebrateTimer > 0f) celebrateTimer = Mathf.Max(0f, celebrateTimer - dt);
            if (hitFlash > 0f) hitFlash = Mathf.Max(0f, hitFlash - dt * 4f);
            if (oneTwoTimer > 0f)
            {
                oneTwoTimer -= dt;
                if (oneTwoTimer <= 0f) { oneTwoTimer = 0f; oneTwoWith = null; }
            }
            if (buffSpeedTimer > 0f)
            {
                buffSpeedTimer -= dt;
                if (buffSpeedTimer <= 0f) { buffSpeed = 0f; buffSpeedTimer = 0f; }
            }
        }

        public void UpdateVisual(float dt, bool isControlled, float time)
        {
            if (vis == null || vis.root == null) return;
            float y = 0f;
            float sp = speed;
            if (!dead && sp > 0.15f)
            {
                float cadence = 7f + Mathf.Min(7f, sp * 1.1f);
                stepTimer += dt * cadence;
                y = Mathf.Abs(Mathf.Sin(stepTimer)) * 0.045f;
            }
            vis.root.position = new Vector3(pos.x, y, pos.z);
            float yaw = faceAngle * Mathf.Rad2Deg;
            float tilt = 0f;
            if (dead) tilt = 82f;
            else if (stunTimer > 0f) tilt = Mathf.Sin(time * 28f) * 7f;
            else if (celebrateTimer > 0f) { yaw += time * 620f; y += Mathf.Abs(Mathf.Sin(time * 9f)) * 0.35f; }
            vis.model.localRotation = Quaternion.Euler(0f, yaw, tilt);
            vis.model.localPosition = new Vector3(0f, dead ? 0.16f : 0f, 0f);

            float swing = 0f;
            if (!dead && sp > 0.2f) swing = Mathf.Sin(stepTimer) * Mathf.Min(0.85f, sp / 7f) * 36f;
            float kick = kickAnim > 0f ? Mathf.Sin(kickAnim * 20f) * 42f : 0f;
            if (vis.legL != null) vis.legL.localRotation = Quaternion.Euler(swing + kick, 0f, 0f);
            if (vis.legR != null) vis.legR.localRotation = Quaternion.Euler(-swing - kick * 0.6f, 0f, 0f);
            float armSwing = -swing * 0.75f;
            if (charging) armSwing = -55f - charge * 35f;
            else if (cover) armSwing = -72f;
            else if (dead) armSwing = 15f;
            else if (tackleTimer > 0f) armSwing = -25f;
            if (vis.armL != null) vis.armL.localRotation = Quaternion.Euler(armSwing, 0f, -6f);
            if (vis.armR != null) vis.armR.localRotation = Quaternion.Euler(-armSwing, 0f, 6f);
            if (vis.head != null) vis.head.localPosition = new Vector3(0f, 1.72f + (dead ? -0.05f : 0f), 0f);

            if (vis.marker != null)
            {
                bool showMarker = isControlled && !dead;
                if (vis.markerActive != showMarker)
                {
                    vis.markerActive = showMarker;
                    vis.marker.gameObject.SetActive(showMarker);
                }
                if (showMarker)
                {
                    float pulse = 1f + Mathf.Sin(time * 5f) * 0.07f;
                    float baseScale = 1.42f * pulse;
                    vis.marker.localScale = new Vector3(baseScale, 0.02f, baseScale);
                    int slot = humanSlot >= 0 ? humanSlot : 0;
                    if (vis.lastMarkerSlot != slot)
                    {
                        vis.lastMarkerSlot = slot;
                        Renderer mr = vis.marker.GetComponent<Renderer>();
                        if (mr != null) mr.sharedMaterial = ToloVisuals.Mat(SlotMarkerCols[Mathf.Clamp(slot, 0, 3)], 0f, 0.25f);
                    }
                }
            }
        }
    }
}
