using UnityEngine;

namespace Tolo
{
    // IA de companeros y arqueros: percepcion -> decision -> steering.
    // Portada de src/ai.js con reacciones humanas, errores y algo de picardia callejera.
    public static class ToloAI
    {
        private static readonly float[] RoleOffsets = { 6.5f, 3.2f, 0f, -5.2f };
        private static readonly float[] ZBaseArr = { -4.3f, 3.8f, 0.2f, -1.5f };

        private static Vector2 Sep(ToloGame game, ToloPlayer p, float tx, float tz)
        {
            float sx = 0f, sz = 0f;
            for (int i = 0; i < game.players.Count; i++)
            {
                ToloPlayer o = game.players[i];
                if (o == p) continue;
                float dx = p.pos.x - o.pos.x;
                float dz = p.pos.z - o.pos.z;
                float d = Mathf.Sqrt(dx * dx + dz * dz);
                if (d < 3.2f && d > 0.01f)
                {
                    float w = (3.2f - d) / 3.2f;
                    float weight = o.dead ? 2.6f : (o.teamId == p.teamId ? 1.8f : 0.6f);
                    sx += dx / d * w * weight;
                    sz += dz / d * w * weight;
                }
            }
            return new Vector2(tx + sx, tz + sz);
        }

        private static ToloPickup NearestItem(ToloGame game, ToloPlayer p, float maxDist)
        {
            ToloPickup best = null;
            float bd = maxDist;
            for (int i = 0; i < game.pickups.Count; i++)
            {
                ToloPickup it = game.pickups[i];
                if (it == null || !it.active) continue;
                float d = ToloMath.Dist(p.pos, it.pos);
                if (d < bd) { bd = d; best = it; }
            }
            return best;
        }

        private static ToloPlayer NearestOpponent(ToloGame game, ToloPlayer p, float maxDist)
        {
            ToloPlayer best = null;
            float bd = maxDist;
            for (int i = 0; i < game.players.Count; i++)
            {
                ToloPlayer o = game.players[i];
                if (o.teamId == p.teamId || o.dead) continue;
                float d = ToloMath.Dist(p.pos, o.pos);
                if (d < bd) { bd = d; best = o; }
            }
            return best;
        }

        private static ToloPlayer TeammateOpen(ToloGame game, ToloPlayer p)
        {
            ToloPlayer best = null;
            float bs = -999f;
            for (int i = 0; i < game.players.Count; i++)
            {
                ToloPlayer o = game.players[i];
                if (o == p || o.teamId != p.teamId || o.IsGK || o.dead) continue;
                float forward = (o.pos.x - p.pos.x) * game.TeamAttack(p.teamId);
                float d = ToloMath.Dist(p.pos, o.pos);
                if (d < 2f || d > 22f) continue;
                float oppNear = 99f;
                for (int k = 0; k < game.players.Count; k++)
                {
                    ToloPlayer e = game.players[k];
                    if (e.teamId == p.teamId || e.dead) continue;
                    oppNear = Mathf.Min(oppNear, ToloMath.Dist(o.pos, e.pos));
                }
                float score = forward * 0.55f + oppNear * 0.9f - Mathf.Abs(o.pos.z) * 0.08f - d * 0.15f;
                if (score > bs) { bs = score; best = o; }
            }
            return best;
        }

        private static int AttackOf(ToloPlayer p, ToloGame game)
        {
            return game.TeamAttack(p.teamId);
        }

        private static float OwnGoalX(ToloPlayer p, ToloGame game)
        {
            return -game.TeamAttack(p.teamId) * ToloData.HalfL;
        }

        private static float AttackGoalX(ToloPlayer p, ToloGame game)
        {
            return game.TeamAttack(p.teamId) * ToloData.HalfL;
        }

        private static float CanShoot(ToloGame game, ToloPlayer p)
        {
            float gx = AttackGoalX(p, game);
            int attack = game.TeamAttack(p.teamId);
            float d = Mathf.Sqrt((gx - p.pos.x) * (gx - p.pos.x) + p.pos.z * p.pos.z * 0.49f);
            if (d > 13.5f) return 0f;
            float forward = (p.pos.x * attack) + 17f;
            if (forward < 2f) return 0f;
            ToloPlayer gk = game.GetTeamGK(1 - p.teamId);
            float bonus = 0f;
            if (gk == null || gk.dead) bonus = 0.3f;
            else if (Mathf.Abs(gk.pos.x) < ToloData.HalfL - 3f) bonus = 0.1f;
            float baseVal = 0.5f + Mathf.Clamp01((14f - d) / 14f) * 0.45f + bonus;
            return Mathf.Clamp(baseVal, 0.35f, 1f);
        }

        private static void DecideGK(ToloPlayer p, ToloGame game, ToloControl c)
        {
            c.Clear();
            ToloBall ball = game.ball;
            float ogx = OwnGoalX(p, game);
            float sign = Mathf.Sign(ogx);
            float lineX = ogx + Mathf.Sign(-ogx) * 1.15f;
            bool onMySide = ball.pos.x * Mathf.Sign(ogx) > -2f;
            float bdx = ball.pos.x - p.pos.x;
            float bdz = ball.pos.z - p.pos.z;
            float ballDist = Mathf.Sqrt(bdx * bdx + bdz * bdz);

            float incoming = Mathf.Sqrt(ball.vel.x * ball.vel.x + ball.vel.z * ball.vel.z);
            float reaction = incoming > 14f ? Mathf.Clamp(1.16f - incoming * 0.012f, 0.55f, 1.05f) : 1f;
            float skill = Mathf.Clamp(game.gkSkill * reaction, 0.35f, 1.15f);
            float targetZ = Mathf.Clamp(ball.pos.z * (0.6f + skill * 0.18f), -2.15f, 2.15f);
            if (Mathf.Abs(ball.vel.x) > 2f && Mathf.Sign(ball.vel.x) == Mathf.Sign(ogx))
            {
                float tt = (lineX - ball.pos.x) / ball.vel.x;
                if (tt > 0f && tt < 1.5f)
                {
                    float pred = Mathf.Clamp(ball.pos.z + ball.vel.z * tt, -2.25f, 2.25f);
                    targetZ = Mathf.Clamp(targetZ * (1f - skill) + pred * skill, -2.25f, 2.25f);
                }
            }
            float targetX = lineX;
            if (ballDist < 8f && onMySide) targetX = ogx + Mathf.Sign(-ogx) * Mathf.Clamp(1.15f + (8f - ballDist) * 0.22f, 1.15f, 2.8f);

            c.mx = Mathf.Clamp((targetX - p.pos.x) * 1.4f, -1f, 1f);
            c.mz = Mathf.Clamp((targetZ - p.pos.z) * 1.9f, -1f, 1f);
            c.sprint = ballDist > 4f || Mathf.Abs(ball.vel.x) > 9f;

            if (ballDist < 1.45f && ball.pos.y < 1.2f && p.aiShootCd <= 0f)
            {
                ToloPlayer pressure = NearestOpponent(game, p, 2.7f);
                ToloPlayer mate = TeammateOpen(game, p);
                if (pressure == null && mate != null && ToloMath.Chance(0.72f))
                {
                    c.shortPressed = true;
                    c.faceX = mate.pos.x - p.pos.x;
                    c.faceZ = mate.pos.z - p.pos.z;
                    p.aiShootCd = ToloMath.Rand(0.9f, 1.6f);
                }
                else if (ToloMath.Chance(0.55f))
                {
                    c.forceClear = true;
                    p.aiShootCd = ToloMath.Rand(0.7f, 1.2f);
                }
            }
            else if (ballDist < 2.4f && ball.pos.y < 2.1f && p.aiShootCd <= 0f)
            {
                if (ToloMath.Chance(0.55f)) c.forceClear = true;
            }
            if (ballDist < 1.5f && onMySide) c.itemPressed = true;
        }

        private static void DecideField(ToloPlayer p, ToloGame game, ToloControl c)
        {
            c.Clear();
            ToloBall ball = game.ball;
            int attack = AttackOf(p, game);
            ToloPlayer chaser = null;
            float bestChase = 9999f;
            for (int i = 0; i < game.players.Count; i++)
            {
                ToloPlayer m = game.players[i];
                if (m.teamId != p.teamId || m.IsGK || m.dead) continue;
                float d = ToloMath.Dist(m.pos, ball.pos);
                if (d < bestChase) { bestChase = d; chaser = m; }
            }
            if (chaser == null) return;
            bool iAmChaser = chaser == p;
            float dBall = ToloMath.Dist(p.pos, ball.pos);
            bool weHave = game.possessionTeam == p.teamId;
            bool loose = game.possessionTeam == null;
            ToloPlayer opp = NearestOpponent(game, p, 3.2f);
            bool iHave = weHave && dBall < 1.35f;
            ToloPickup item = string.IsNullOrEmpty(p.itemId) ? NearestItem(game, p, 7.5f) : null;

            // ---------- CON PELOTA ----------
            if (iHave)
            {
                if (p.oneTwoWith != null && p.oneTwoTimer > 0f)
                {
                    ToloPlayer passer = p.oneTwoWith;
                    p.oneTwoWith = null;
                    p.oneTwoTimer = 0f;
                    if (passer != null && !passer.dead && passer.teamId == p.teamId && passer != p)
                    {
                        float d = ToloMath.Dist(p.pos, passer.pos);
                        if (d > 1.6f && d < 18f)
                        {
                            c.shortPressed = true;
                            c.faceX = passer.pos.x - p.pos.x + game.TeamAttack(p.teamId) * 0.8f;
                            c.faceZ = passer.pos.z - p.pos.z;
                            p.aiShootCd = 0.7f;
                            return;
                        }
                    }
                }
                p.oneTwoWith = null;
                p.oneTwoTimer = 0f;
                float gx = AttackGoalX(p, game);
                float distGoal = Mathf.Sqrt((gx - p.pos.x) * (gx - p.pos.x) + p.pos.z * p.pos.z);
                bool pressure = opp != null && ToloMath.Dist(p.pos, opp.pos) < 2.1f;
                ToloPlayer openMate = TeammateOpen(game, p);

                if (!string.IsNullOrEmpty(p.itemId) && pressure && p.itemCooldown <= 0f && ToloMath.Chance(0.4f)) c.itemPressed = true;

                if (pressure && openMate != null && ToloMath.Chance(0.55f))
                {
                    c.shortPressed = true;
                    c.faceX = openMate.pos.x - p.pos.x;
                    c.faceZ = openMate.pos.z - p.pos.z;
                }
                else if (pressure && openMate != null && ToloMath.Dist(p.pos, openMate.pos) > 10f && ToloMath.Chance(0.25f))
                {
                    c.longPressed = true;
                    c.faceX = openMate.pos.x - p.pos.x;
                    c.faceZ = openMate.pos.z - p.pos.z;
                }
                else if (!pressure && Mathf.Abs(p.pos.z) > 5.5f && p.pos.x * attack > 5f && ToloMath.Chance(0.16f))
                {
                    c.crossPressed = true;
                }
                else if (distGoal < 13.5f && p.aiShootCd <= 0f)
                {
                    float shot = CanShoot(game, p);
                    if (shot > 0f && (distGoal < 8.5f || ToloMath.Chance(0.12f)))
                    {
                        c.forceShot = shot;
                        c.faceX = gx - p.pos.x;
                        c.faceZ = -p.pos.z * 0.6f;
                        p.aiShootCd = ToloMath.Rand(1.0f, 2.0f);
                    }
                }

                if (c.forceShot <= 0f && !c.shortPressed && !c.longPressed && !c.crossPressed)
                {
                    float tx = gx;
                    float tz = Mathf.Clamp(-p.pos.z * 0.35f, -4f, 4f);
                    if (opp != null && Mathf.Abs(opp.pos.x - p.pos.x) < 2.5f)
                    {
                        tz += (p.pos.z - opp.pos.z > 0f ? 1f : -1f) * 3.2f;
                    }
                    Vector2 dir = ToloMath.Norm(new Vector2(tx - p.pos.x, tz - p.pos.z), p.Forward);
                    Vector2 sep = Sep(game, p, dir.x, dir.y);
                    c.mx = sep.x;
                    c.mz = sep.y;
                    c.faceX = dir.x;
                    c.faceZ = dir.y;
                    c.sprint = distGoal > 5f && pressure && p.stamina > 25f;
                }
                return;
            }

            // ---------- SIN PELOTA ----------
            if (item != null && (dBall > 6.5f || !weHave) && ToloMath.Chance(0.9f))
            {
                Vector2 n = ToloMath.Norm(new Vector2(item.pos.x - p.pos.x, item.pos.z - p.pos.z), Vector2.right);
                Vector2 sep = Sep(game, p, n.x, n.y);
                c.mx = sep.x;
                c.mz = sep.y;
                c.sprint = true;
                c.faceX = n.x;
                c.faceZ = n.y;
                return;
            }

            if (iAmChaser)
            {
                float tx = ball.pos.x;
                float tz = ball.pos.z;
                tx += Mathf.Clamp(ball.vel.x * 0.18f, -3f, 3f);
                tz += Mathf.Clamp(ball.vel.z * 0.18f, -3f, 3f);
                if (!loose && !weHave && opp != null)
                {
                    float own = OwnGoalX(p, game);
                    Vector2 n0 = ToloMath.Norm(new Vector2(own - ball.pos.x, -ball.pos.z), Vector2.right);
                    tx = ball.pos.x + n0.x * 0.55f;
                    tz = ball.pos.z + n0.y * 0.55f;
                }
                Vector2 n = ToloMath.Norm(new Vector2(tx - p.pos.x, tz - p.pos.z), Vector2.right);
                Vector2 sep = Sep(game, p, n.x, n.y);
                c.mx = sep.x;
                c.mz = sep.y;
                c.sprint = dBall > 2.4f && p.stamina > 18f;
                c.faceX = ball.pos.x - p.pos.x;
                c.faceZ = ball.pos.z - p.pos.z;

                if (!loose && !weHave)
                {
                    ToloPlayer carrier = game.CarrierOf(1 - p.teamId);
                    if (carrier != null && ToloMath.Dist(p.pos, carrier.pos) < 1.7f && p.tackleCd <= 0f && ToloMath.Chance(0.4f))
                        c.itemPressed = true;
                }
                if (!string.IsNullOrEmpty(p.itemId) && opp != null && ToloMath.Dist(p.pos, opp.pos) < 2.4f && p.itemCooldown <= 0f && ToloMath.Chance(0.35f))
                {
                    c.itemPressed = true;
                    c.faceX = opp.pos.x - p.pos.x;
                    c.faceZ = opp.pos.z - p.pos.z;
                }
                return;
            }

            // ---------- POSICION DE EQUIPO ----------
            float progress = Mathf.Clamp(ball.pos.x * attack, -15f, 15f);
            int role = Mathf.Clamp(p.index, 0, 3);
            float baseX = attack * (2f + progress * 0.52f + RoleOffsets[role]);
            float zBase = ZBaseArr[role];
            float txF = baseX;
            float tzF = zBase + ball.pos.z * 0.24f;

            if (!loose && !weHave)
            {
                txF -= attack * 4.2f;
                ToloPlayer carrier = game.CarrierOf(1 - p.teamId);
                ToloPlayer mark = null;
                float markScore = -9999f;
                for (int i = 0; i < game.players.Count; i++)
                {
                    ToloPlayer o = game.players[i];
                    if (o.teamId == p.teamId || o.IsGK || o.dead || o == carrier) continue;
                    float sc = -o.pos.x * attack;
                    if (sc > markScore) { markScore = sc; mark = o; }
                }
                if (mark != null)
                {
                    tzF = tzF * 0.52f + mark.pos.z * 0.48f;
                    txF = txF * 0.68f + (mark.pos.x - attack * 1.6f) * 0.32f;
                }
            }
            else if (weHave)
            {
                txF += attack * 1.4f;
                ToloPlayer carrier = game.CarrierOf(p.teamId);
                if (carrier != null && carrier != p)
                {
                    float ahead = (p.pos.x - carrier.pos.x) * attack;
                    float open = game.Openness(p);
                    if (ahead > -4f && ahead < 13f)
                    {
                        float run = Mathf.Clamp(5.5f - Mathf.Abs(ahead) * 0.18f, 1.5f, 5.5f);
                        txF += attack * run;
                        if (role == 0) tzF -= 1.6f;
                        else if (role == 1) tzF += 1.6f;
                        c.sprint = open > 3.2f && p.stamina > 28f;
                    }
                    if (ToloMath.Dist(p.pos, carrier.pos) < 3.2f)
                    {
                        tzF += (p.pos.z >= carrier.pos.z ? 1f : -1f) * 2.2f;
                        txF -= attack * 0.8f;
                    }
                    ToloPlayer nearOpp = NearestOpponent(game, p, 4.5f);
                    if (nearOpp != null && ToloMath.Dist(p.pos, nearOpp.pos) < 2.7f)
                    {
                        Vector2 away = ToloMath.Norm(new Vector2(p.pos.x - nearOpp.pos.x, p.pos.z - nearOpp.pos.z), Vector2.right);
                        txF += away.x * 3.0f;
                        tzF += away.y * 3.0f;
                        if (p.stamina > 28f) c.sprint = true;
                    }
                }
            }

            txF = Mathf.Clamp(txF, -ToloData.HalfL + 2f, ToloData.HalfL - 2f);
            tzF = Mathf.Clamp(tzF, -ToloData.HalfW + 2f, ToloData.HalfW - 2f);
            Vector2 nF = ToloMath.Norm(new Vector2(txF - p.pos.x, tzF - p.pos.z), Vector2.right);
            Vector2 sepF = Sep(game, p, nF.x, nF.y);
            c.mx = sepF.x;
            c.mz = sepF.y;
            float distTarget = Mathf.Sqrt((txF - p.pos.x) * (txF - p.pos.x) + (tzF - p.pos.z) * (tzF - p.pos.z));
            c.sprint = (c.sprint || distTarget > 7f) && p.stamina > 30f;
            c.faceX = attack;
            c.faceZ = 0f;

            if (!string.IsNullOrEmpty(p.itemId) && opp != null && ToloMath.Dist(p.pos, opp.pos) < 2.6f && p.itemCooldown <= 0f && ToloMath.Chance(0.25f))
                c.itemPressed = true;

            if (!weHave && !loose && p.tackleCd <= 0f)
            {
                ToloPlayer carrier = game.CarrierOf(1 - p.teamId);
                if (carrier != null && !carrier.dead && ToloMath.Dist(p.pos, carrier.pos) < 2.0f)
                {
                    float ch = game.settings.difficulty == 2 ? 0.45f : (game.settings.difficulty == 0 ? 0.12f : 0.28f);
                    if (ToloMath.Chance(ch))
                    {
                        c.itemPressed = true;
                        c.faceX = carrier.pos.x - p.pos.x;
                        c.faceZ = carrier.pos.z - p.pos.z;
                    }
                }
            }
            return;
        }

        public static void Compute(ToloPlayer p, ToloGame game)
        {
            ToloControl c = p.aiCtrl;
            p.ctrl = c;
            if (p.IsGK) DecideGK(p, game, c); else DecideField(p, game, c);

            // Evitar las zonas apestosas del pedo rival.
            for (int i = 0; i < game.fartZones.Count; i++)
            {
                ToloFartZone z = game.fartZones[i];
                if (z.teamId == p.teamId) continue;
                float dx = p.pos.x - z.x;
                float dz = p.pos.z - z.z;
                float d = Mathf.Sqrt(dx * dx + dz * dz);
                if (d >= 4.4f) continue;
                float f = (4.4f - d) / 4.4f;
                float inv = 1f / (d > 0.01f ? d : 1f);
                c.mx += dx * inv * f * 1.9f;
                c.mz += dz * inv * f * 1.9f;
                c.sprint = true;
                c.faceX = dx;
                c.faceZ = dz;
            }
            // Evitar cascaras de platano en el piso.
            for (int i = 0; i < game.tripZones.Count; i++)
            {
                ToloTripZone z = game.tripZones[i];
                float dx = p.pos.x - z.x;
                float dz = p.pos.z - z.z;
                float d = Mathf.Sqrt(dx * dx + dz * dz);
                if (d >= 2.4f) continue;
                float f = (2.4f - d) / 2.4f;
                float inv = 1f / (d > 0.01f ? d : 1f);
                c.mx += dx * inv * f * 2.1f;
                c.mz += dz * inv * f * 2.1f;
            }
            // Perro: si roba la pelota y tengo objeto, lo ataco; si no, me aparto.
            ToloDog dog = game.dog;
            if (dog != null && dog.active && !dog.dead)
            {
                float dx = dog.x - p.pos.x;
                float dz = dog.z - p.pos.z;
                float d = Mathf.Sqrt(dx * dx + dz * dz);
                if (!string.IsNullOrEmpty(p.itemId) && dog.carrying && d < 2.8f && p.itemCooldown <= 0f &&
                    ToloMath.Chance(game.settings.difficulty == 0 ? 0.18f : 0.6f))
                {
                    c.itemPressed = true;
                    c.faceX = dx;
                    c.faceZ = dz;
                    c.mx = 0f;
                    c.mz = 0f;
                    return;
                }
                if (d < 2.6f && d > 0.01f)
                {
                    float f = (2.6f - d) / 2.6f;
                    c.mx -= dx / d * f * 1.5f;
                    c.mz -= dz / d * f * 1.5f;
                    c.faceX = dx;
                    c.faceZ = dz;
                }
            }
            float len = Mathf.Sqrt(c.mx * c.mx + c.mz * c.mz);
            if (len > 1f) { c.mx /= len; c.mz /= len; }
            p.ctrl = c;
        }
    }
}
