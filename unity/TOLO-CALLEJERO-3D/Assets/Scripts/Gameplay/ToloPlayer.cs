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
        public float skidTimer;
        public float touchTimer;
        public float accelKick;
        public float sprintRamp;
        public float pivotTimer;
        public float jostleTimer;
        public float jostleX;
        public float jostleZ;
        public float bodyRoll;
        public float bodyRollVel;
        public float bodyPitch;
        public float bodyPitchVel;
        public float stepFxTimer;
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
        // Caída física direccional (golpe -> vuelo/rebote -> levantarse)
        public bool knockActive;
        public bool knockInited;
        public float knockY;
        public float knockVy;
        public int knockBounces;
        public bool knockLanded = true;
        public float knockForce;
        public Vector2 knockDir;
        public Vector2 fallDir;
        public float fallYaw;
        public float knockTiltX;
        public float knockTiltZ;
        public float knockRecover;
        public float stunElapsed;
        public float deadSlideT;
        public bool knockLandEvent;
        public bool knockBounceEvent;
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
        public int tackleHits;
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
            float bodyAgility = pi.bodyType == "fat" ? 0.95f : (pi.bodyType == "thin" ? 1.04f : 1f);
            accel = size.accel * bodyAgility;
            turn = size.turn * bodyAgility;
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
            ResetKnock();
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
            tackleHits = 0;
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
            sprintRamp = 0f;
            pivotTimer = 0f;
            jostleTimer = 0f;
            jostleX = 0f;
            jostleZ = 0f;
            bodyRoll = 0f;
            bodyRollVel = 0f;
            bodyPitch = 0f;
            bodyPitchVel = 0f;
            stepFxTimer = 0f;
            skidTimer = 0f;
            accelKick = 0f;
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
            // como en web: cada saque arranca con las piernas descansadas
            stamina = 100f;
            if (fullHeal)
            {
                hp = maxHp;
                goals = 0;
                kills = 0;
                assists = 0;
                tackles = 0;
                tackleHits = 0;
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
            sprintRamp = 0f;
            pivotTimer = 0f;
            jostleTimer = 0f;
            jostleX = 0f;
            jostleZ = 0f;
            skidTimer = 0f;
            accelKick = 0f;
            pos = new Vector3(at.x, 0f, at.z);
            vel = Vector2.zero;
            ResetKnock();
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
            if (humanSlot >= 0 && game != null) game.Haptic();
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
            deaths++;
            deadTime = 0f;
            reviveIn = 0f;
            if (!knockInited)
            {
                InitKnock(-Mathf.Sin(faceAngle), -Mathf.Cos(faceAngle), 3.2f);
                vel = knockDir * 2.6f;
            }
            else
            {
                knockVy = Mathf.Max(knockVy, 2.3f);
                knockLanded = false;
                deadSlideT = 0f;
            }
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
            float mag = Mathf.Sqrt(kx * kx + kz * kz);
            float dx, dz;
            if (mag > 1e-4f) { dx = kx / mag; dz = kz / mag; }
            else { dx = -Mathf.Sin(faceAngle); dz = -Mathf.Cos(faceAngle); }
            vel = new Vector2(kx * force * knockResist, kz * force * knockResist);
            if (mag <= 1e-4f) vel = new Vector2(dx * force * 0.35f * knockResist, dz * force * 0.35f * knockResist);
            InitKnock(dx, dz, force);
            charging = false;
            charge = 0f;
            actionCharge = 0f;
            tackleTimer = 0f;
            hitFlash = Mathf.Max(hitFlash, 0.2f);
            if (humanSlot >= 0 && game != null) game.Haptic();
            return true;
        }

        // Resorte ligeramente subamortiguado para el balanceo del torso.
        public float IntegrateBodyRoll(float dt, float target)
        {
            int steps = Mathf.Max(1, Mathf.CeilToInt(dt / 0.016f));
            float h = dt / steps;
            float x = bodyRoll, v = bodyRollVel;
            for (int i = 0; i < steps; i++)
            {
                v += (-118f * (x - target) - 14.5f * v) * h;
                x = Mathf.Clamp(x + v * h, -22f, 22f);
            }
            bodyRoll = x; bodyRollVel = v;
            return x;
        }

        public float IntegrateBodyPitch(float dt, float target)
        {
            int steps = Mathf.Max(1, Mathf.CeilToInt(dt / 0.016f));
            float h = dt / steps;
            float x = bodyPitch, v = bodyPitchVel;
            for (int i = 0; i < steps; i++)
            {
                v += (-132f * (x - target) - 15f * v) * h;
                x = Mathf.Clamp(x + v * h, -28f, 28f);
            }
            bodyPitch = x; bodyPitchVel = v;
            return x;
        }

        public void ResetKnock()
        {
            knockActive = false;
            knockInited = false;
            knockY = 0f;
            knockVy = 0f;
            knockBounces = 0;
            knockLanded = true;
            knockForce = 0f;
            knockDir = Vector2.left;
            fallDir = Vector2.left;
            fallYaw = 0f;
            knockTiltX = 0f;
            knockTiltZ = 0f;
            knockRecover = 0f;
            stunElapsed = 0f;
            deadSlideT = 0f;
            knockLandEvent = false;
            knockBounceEvent = false;
        }

        private void InitKnock(float dx, float dz, float force)
        {
            float sf = Mathf.Sin(faceAngle), cf = Mathf.Cos(faceAngle);
            float lf = dx * sf + dz * cf;
            float lr = dx * cf - dz * sf;
            float yaw = Mathf.Atan2(-dx, -dz) - faceAngle;
            while (yaw > Mathf.PI) yaw -= Mathf.PI * 2f;
            while (yaw < -Mathf.PI) yaw += Mathf.PI * 2f;
            knockActive = true;
            knockInited = true;
            knockDir = new Vector2(dx, dz);
            knockForce = force;
            fallDir = new Vector2(lf, -lr);
            fallYaw = yaw;
            stunElapsed = 0f;
            deadSlideT = 0f;
            knockY = 0f;
            knockVy = force > 1.4f ? Mathf.Min(4.1f, 1.25f + force * 0.42f) : Mathf.Min(1.4f, force * 0.55f);
            knockBounces = 0;
            knockLanded = knockVy <= 0.05f;
            knockTiltX = 0f;
            knockTiltZ = 0f;
            knockLandEvent = false;
            knockBounceEvent = false;
        }

        public void UpdateKnockPhysics(float dt)
        {
            if (!knockActive || knockLanded) return;
            knockVy -= 17.5f * dt;
            knockY += knockVy * dt;
            if (knockY > 0f) return;
            knockY = 0f;
            if (knockVy < -1.6f && knockBounces < 1)
            {
                knockVy = -knockVy * 0.3f;
                knockBounces++;
                vel *= 0.72f;
                knockBounceEvent = true;
                return;
            }
            knockVy = 0f;
            knockLanded = true;
            knockLandEvent = true;
        }

        private void UpdateKnockPose(float dt, bool isDead)
        {
            if (!knockActive)
            {
                knockRecover = ToloMath.Damp(knockRecover, 0f, 14f, dt);
                knockTiltX = ToloMath.Damp(knockTiltX, 0f, 12f, dt);
                knockTiltZ = ToloMath.Damp(knockTiltZ, 0f, 12f, dt);
                return;
            }
            float recover = 1f;
            if (!isDead)
            {
                float t = Mathf.Clamp01(stunTimer / 0.24f);
                recover = t * t * (3f - 2f * t);
            }
            knockRecover = recover;
            knockTiltX = ToloMath.Damp(knockTiltX, fallDir.x * recover, 13f, dt);
            knockTiltZ = ToloMath.Damp(knockTiltZ, fallDir.y * recover, 13f, dt);
        }

        public void TickTimers(float dt)
        {
            if (invuln > 0f) invuln = Mathf.Max(0f, invuln - dt);
            if (helmetTimer > 0f) helmetTimer = Mathf.Max(0f, helmetTimer - dt);
            if (dead)
            {
                deadTime += dt;
                if (reviveIn > 0f) reviveIn = Mathf.Max(0f, reviveIn - dt);
                UpdateKnockPhysics(dt);
                return;
            }
            if (stunTimer > 0f)
            {
                stunTimer = Mathf.Max(0f, stunTimer - dt);
                UpdateKnockPhysics(dt);
                if (stunTimer <= 0f)
                {
                    knockActive = false;
                    vel = Vector2.zero;
                }
            }
            if (slowTimer > 0f) slowTimer = Mathf.Max(0f, slowTimer - dt);
            if (tackleCd > 0f) tackleCd = Mathf.Max(0f, tackleCd - dt);
            if (tackleTimer > 0f) tackleTimer = Mathf.Max(0f, tackleTimer - dt);
            if (itemCooldown > 0f) itemCooldown = Mathf.Max(0f, itemCooldown - dt);
            if (headerCd > 0f) headerCd = Mathf.Max(0f, headerCd - dt);
            if (kickAnim > 0f) kickAnim = Mathf.Max(0f, kickAnim - dt);
            if (skidTimer > 0f) skidTimer = Mathf.Max(0f, skidTimer - dt);
            if (pivotTimer > 0f) pivotTimer = Mathf.Max(0f, pivotTimer - dt);
            if (jostleTimer > 0f) jostleTimer = Mathf.Max(0f, jostleTimer - dt);
            if (touchTimer > 0f) touchTimer = Mathf.Max(0f, touchTimer - dt);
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
            UpdateKnockPose(dt, dead);
            float y = 0f;
            float sp = speed;
            float pivotAmt = Mathf.Clamp01(pivotTimer / 0.2f);
            float jostleAmt = Mathf.Clamp01(jostleTimer / 0.22f);
            float jostleLat = jostleX * Mathf.Cos(faceAngle) - jostleZ * Mathf.Sin(faceAngle);
            float jostleFwd = jostleX * Mathf.Sin(faceAngle) + jostleZ * Mathf.Cos(faceAngle);
            float limpAmt = (!dead && hp > 0f && hp <= maxHp * 0.3f) ? 1f : 0f;
            if (!dead && stunTimer <= 0f && sp > 0.15f)
            {
                float cadence = 7f + Mathf.Min(7f, sp * 1.1f);
                stepTimer += dt * cadence;
                y = Mathf.Abs(Mathf.Sin(stepTimer)) * 0.048f;
            }
            vis.root.position = new Vector3(pos.x, y, pos.z);
            float yaw = faceAngle * Mathf.Rad2Deg;
            if (dead)
            {
                vis.model.localRotation = Quaternion.Euler(knockTiltX * 82f, yaw, knockTiltZ * 82f);
                vis.model.localPosition = new Vector3(0f, 0.16f + knockY, 0f);
            }
            else if (stunTimer > 0f)
            {
                float fallAmt = Mathf.Min(1f, Mathf.Sqrt(knockTiltX * knockTiltX + knockTiltZ * knockTiltZ));
                vis.model.localRotation = Quaternion.Euler(knockTiltX * 80f, yaw, knockTiltZ * 74f);
                vis.model.localPosition = new Vector3(0f, 0.13f * fallAmt + knockY, 0f);
            }
            else
            {
                if (celebrateTimer > 0f) { yaw += time * 620f; y += Mathf.Abs(Mathf.Sin(time * 9f)) * 0.35f; }
                float lateral = vel.x * Mathf.Cos(faceAngle) - vel.y * Mathf.Sin(faceAngle);
                float targetRoll = Mathf.Clamp(-lateral * (1.8f + sp * 0.07f), -14f, 14f) + (tackleTimer > 0f ? -9f : 0f)
                    + pivotAmt * Mathf.Clamp(-lateral * 1.0f, -5f, 5f)
                    + Mathf.Clamp(-jostleLat * 0.12f * jostleAmt, -0.16f, 0.16f) * Mathf.Rad2Deg
                    + limpAmt * Mathf.Sin(stepTimer * 2f) * 3.2f * Mathf.Clamp01(sp / 5f);
                float roll = IntegrateBodyRoll(dt, targetRoll);
                float targetLean = (charging ? 7f + charge * 6f : (sp > 7f ? 6f : 0f)) + accelKick * 8f - pivotAmt * 3f
                    + jostleFwd * 0.05f * jostleAmt * Mathf.Rad2Deg;
                float forwardLean = IntegrateBodyPitch(dt, targetLean);
                vis.model.localRotation = Quaternion.Euler(forwardLean, yaw, roll);
                vis.model.localPosition = new Vector3(0f, -pivotAmt * 0.045f - jostleAmt * 0.025f, 0f);
            }

            float swing = 0f;
            if (!dead && stunTimer <= 0f && sp > 0.2f) swing = Mathf.Sin(stepTimer) * Mathf.Min(0.85f, sp / 7f) * 36f;
            float kick = kickAnim > 0f ? Mathf.Sin(kickAnim * 20f) * 42f : 0f;
            if (vis.legL != null) vis.legL.localRotation = Quaternion.Euler(swing + kick, 0f, 0f);
            if (vis.legR != null) vis.legR.localRotation = Quaternion.Euler(-swing - kick * 0.6f, 0f, 0f);
            float armSwing = -swing * 0.75f;
            if (charging) armSwing = -55f - charge * 35f;
            else if (cover) armSwing = -72f;
            else if (dead) armSwing = 15f;
            else if (stunTimer > 0f) armSwing = -38f;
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
