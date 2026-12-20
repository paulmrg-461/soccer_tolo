using System;
using System.Collections.Generic;
using System.Globalization;
using System.Net;
using System.Net.Sockets;
using System.Text;
using UnityEngine;

namespace Tolo
{
    public class ToloNetPeer
    {
        public int id;
        public int slot;
        public string name = "INVITADO";
        public EndPoint endPoint;
        public float lastSeen;
    }

    // Multijugador LAN/WiFi por UDP para TOLO CALLEJERO 3D Unity.
    // El anfitrion simula el partido y manda snapshots a 20 Hz; el invitado
    // manda su entrada y dibuja el estado recibido. Puerto 45874.
    public class ToloNet
    {
        public const int Port = 45874;

        private readonly ToloGame game;
        private Socket sock;
        private EndPoint hostEnd;
        private readonly byte[] rxBuf = new byte[8192];
        private readonly StringBuilder sb = new StringBuilder(2048);
        private float snapAccum;
        private float menuAccum;
        private readonly ToloControl clientCtrl = new ToloControl();

        public string mode = "";
        public string status = "Sin conexion";
        public string localIp = "127.0.0.1";
        public bool connected;
        public int mySlot = -1;
        public readonly List<ToloNetPeer> peers = new List<ToloNetPeer>();

        // Datos del mensaje G (inicio de partida) para el invitado.
        public int pendingSlot;
        public int pendingJoinedMask;
        public int pendingTeamA, pendingTeamB;
        public int pendingColorA, pendingAccentA, pendingColorB, pendingAccentB;
        public int pendingCrestA, pendingCrestB;
        public int pendingDuration, pendingVenue, pendingWeather, pendingDifficulty, pendingMode;

        public ToloNet(ToloGame g)
        {
            game = g;
        }

        public void Dispose()
        {
            CloseSocket();
        }

        private void CloseSocket()
        {
            if (sock != null)
            {
                try { sock.Close(); } catch (Exception) { }
                sock = null;
            }
            hostEnd = null;
        }

        public void Leave()
        {
            if (sock != null && mode == "client" && mySlot > 0) SendRaw("Q;" + mySlot);
            if (sock != null && mode == "host")
            {
                for (int i = 0; i < peers.Count; i++) SendToPeer(peers[i], "X;Anfitrion cerro la sala");
            }
            CloseSocket();
            if (mode == "host")
            {
                for (int s = 0; s < game.netRemoteSlot.Length; s++)
                {
                    if (!game.netRemoteSlot[s]) continue;
                    game.netRemoteSlot[s] = false;
                    if (s > 0) game.input.joined[s] = false;
                }
                game.AssignHumansInitial();
            }
            mode = "";
            connected = false;
            status = "Sin conexion";
            mySlot = -1;
            peers.Clear();
        }

        private void OpenSocket(int port)
        {
            CloseSocket();
            sock = new Socket(AddressFamily.InterNetwork, SocketType.Dgram, ProtocolType.Udp);
            sock.Blocking = false;
            sock.EnableBroadcast = true;
            sock.Bind(new IPEndPoint(IPAddress.Any, port));
        }

        public void StartHost()
        {
            Leave();
            try
            {
                OpenSocket(Port);
                mode = "host";
                connected = true;
                localIp = LocalIp();
                status = "Sala creada en " + localIp + ":" + Port;
            }
            catch (Exception e)
            {
                status = "No se pudo crear la sala: " + e.Message;
                CloseSocket();
                mode = "";
            }
        }

        public void Join(string ip)
        {
            Leave();
            try
            {
                OpenSocket(0);
                IPAddress addr;
                if (string.IsNullOrEmpty(ip) || !IPAddress.TryParse(ip.Trim(), out addr)) addr = IPAddress.Loopback;
                hostEnd = new IPEndPoint(addr, Port);
                mode = "client";
                connected = true;
                mySlot = -1;
                status = "Conectando a " + addr + "...";
                string guest = "INVITADO";
                try { guest = ToloData.Teams[Mathf.Clamp(game.settings.teamA, 0, ToloData.Teams.Length - 1)].name; } catch (Exception) { }
                SendRaw("J;" + guest);
            }
            catch (Exception e)
            {
                status = "No se pudo conectar: " + e.Message;
                CloseSocket();
                mode = "";
                connected = false;
            }
        }

        public static string LocalIp()
        {
            try
            {
                IPAddress[] addrs = Dns.GetHostAddresses(Dns.GetHostName());
                for (int i = 0; i < addrs.Length; i++)
                    if (addrs[i].AddressFamily == AddressFamily.InterNetwork && !IPAddress.IsLoopback(addrs[i]))
                        return addrs[i].ToString();
            }
            catch (Exception) { }
            return "127.0.0.1";
        }

        private void SendRaw(string msg)
        {
            if (sock == null || hostEnd == null) return;
            try
            {
                byte[] bytes = Encoding.UTF8.GetBytes(msg);
                sock.SendTo(bytes, hostEnd);
            }
            catch (Exception) { }
        }

        private void SendToPeer(ToloNetPeer peer, string msg)
        {
            if (sock == null || peer == null || peer.endPoint == null) return;
            try
            {
                byte[] bytes = Encoding.UTF8.GetBytes(msg);
                sock.SendTo(bytes, peer.endPoint);
            }
            catch (Exception) { }
        }

        private static string F(float v)
        {
            return v.ToString("0.###", CultureInfo.InvariantCulture);
        }

        private static float Pf(string s)
        {
            float v;
            return float.TryParse(s, NumberStyles.Float, CultureInfo.InvariantCulture, out v) ? v : 0f;
        }

        private static int Pi(string s)
        {
            int v;
            return int.TryParse(s, NumberStyles.Integer, CultureInfo.InvariantCulture, out v) ? v : 0;
        }

        public void Tick(float dt)
        {
            if (sock == null || string.IsNullOrEmpty(mode)) return;
            ReceiveAll();
            if (mode == "host")
            {
                float now = Time.unscaledTime;
                for (int i = peers.Count - 1; i >= 0; i--)
                {
                    ToloNetPeer peer = peers[i];
                    if (now - peer.lastSeen > 4f)
                    {
                        int s = peer.slot;
                        peers.RemoveAt(i);
                        if (s > 0 && s < game.netRemoteSlot.Length)
                        {
                            game.netRemoteSlot[s] = false;
                            game.input.joined[s] = false;
                            game.netRemoteCtrl[s].Clear();
                            game.AssignHumansInitial();
                        }
                    }
                }
                status = "Sala " + localIp + ":" + Port + " · " + peers.Count + " conectado" + (peers.Count == 1 ? "" : "s");
                snapAccum += dt;
                if (snapAccum >= 0.05f)
                {
                    snapAccum = 0f;
                    if (game.state == ToloGame.StateCountdown || game.state == ToloGame.StatePlay ||
                        game.state == ToloGame.StateGoal || game.state == ToloGame.StateReplay ||
                        game.state == ToloGame.StateEnded)
                        SendSnapshot();
                }
                menuAccum += dt;
                if (menuAccum >= 0.35f)
                {
                    menuAccum = 0f;
                    if (game.state == ToloGame.StateMenu && peers.Count > 0)
                    {
                        for (int i = 0; i < peers.Count; i++) SendToPeer(peers[i], "M");
                    }
                }
            }
            else if (mode == "client")
            {
                if (connected && mySlot >= 0 && game.state != ToloGame.StateMenu && game.state != ToloGame.StateEnded)
                {
                    ToloControl c = game.input.Get(mySlot);
                    clientCtrl.mx = c.mx;
                    clientCtrl.mz = c.mz;
                    clientCtrl.shootHeld = c.shootHeld;
                    clientCtrl.longHeld = c.longHeld;
                    clientCtrl.crossHeld = c.crossHeld;
                    clientCtrl.sprint = c.sprint;
                    clientCtrl.switchHeld = c.switchHeld;
                    clientCtrl.fartHeld = c.fartHeld;
                    if (c.shootPressed) clientCtrl.shootPressed = true;
                    if (c.shortPressed) clientCtrl.shortPressed = true;
                    if (c.longPressed) clientCtrl.longPressed = true;
                    if (c.crossPressed) clientCtrl.crossPressed = true;
                    if (c.switchPressed) clientCtrl.switchPressed = true;
                    if (c.fartPressed) clientCtrl.fartPressed = true;
                }
                snapAccum += dt;
                if (snapAccum >= 0.05f)
                {
                    snapAccum = 0f;
                    SendClientInput();
                }
            }
        }

        public void SendMenu()
        {
            if (mode != "host") return;
            for (int i = 0; i < peers.Count; i++) SendToPeer(peers[i], "M");
        }

        private void SendClientInput()
        {
            if (!connected || mySlot < 0 || game.state == ToloGame.StateMenu || game.state == ToloGame.StateEnded) return;
            ToloControl c = clientCtrl;
            sb.Length = 0;
            sb.Append("I;").Append(mySlot).Append(';')
                .Append(F(c.mx)).Append(';').Append(F(c.mz)).Append(';')
                .Append(c.shootHeld ? '1' : '0').Append(';').Append(c.shootPressed ? '1' : '0').Append(';')
                .Append(c.shortPressed ? '1' : '0').Append(';').Append(c.longPressed ? '1' : '0').Append(';')
                .Append(c.longHeld ? '1' : '0').Append(';').Append(c.crossPressed ? '1' : '0').Append(';')
                .Append(c.crossHeld ? '1' : '0').Append(';').Append(c.sprint ? '1' : '0').Append(';')
                .Append(c.switchPressed ? '1' : '0').Append(';').Append(c.switchHeld ? '1' : '0').Append(';')
                .Append(c.fartHeld ? '1' : '0').Append(';').Append(c.fartPressed ? '1' : '0');
            SendRaw(sb.ToString());
            c.ClearEdges();
        }

        private void SendSnapshot()
        {
            if (peers.Count == 0) return;
            sb.Length = 0;
            sb.Append("S;").Append(game.state).Append(';')
                .Append(F(game.matchTime)).Append(';')
                .Append(F(game.countdown)).Append(';')
                .Append(game.score[0]).Append(';').Append(game.score[1]).Append(';')
                .Append(F(game.ball.pos.x)).Append(',').Append(F(game.ball.pos.y)).Append(',').Append(F(game.ball.pos.z)).Append(',')
                .Append(F(game.ball.vel.x)).Append(',').Append(F(game.ball.vel.y)).Append(',').Append(F(game.ball.vel.z)).Append(';')
                .Append(game.players.Count);
            for (int i = 0; i < game.players.Count; i++)
            {
                ToloPlayer p = game.players[i];
                sb.Append(';')
                    .Append(F(p.pos.x)).Append(',').Append(F(p.pos.z)).Append(',')
                    .Append(F(p.faceAngle)).Append(',').Append(F(p.speed)).Append(',')
                    .Append(p.dead ? '1' : '0').Append(',').Append(F(p.stunTimer)).Append(',')
                    .Append(F(p.hp)).Append(',').Append(F(p.stamina)).Append(',')
                    .Append(string.IsNullOrEmpty(p.itemId) ? "none" : p.itemId).Append(',')
                    .Append(p.itemUses).Append(',')
                    .Append(p.charging ? '1' : '0').Append(',').Append(F(p.charge)).Append(',')
                    .Append(F(p.tackleTimer)).Append(',').Append(F(p.celebrateTimer)).Append(',')
                    .Append(F(p.kickAnim)).Append(',')
                    .Append(p.cover ? '1' : '0').Append(',')
                    .Append(p.humanSlot);
            }
            string msg = sb.ToString();
            for (int i = 0; i < peers.Count; i++) SendToPeer(peers[i], msg);
        }

        public void SendStartRoster()
        {
            if (mode != "host" || peers.Count == 0) return;
            int joinedMask = 0;
            for (int s = 0; s < 4; s++) if (game.input.joined[s]) joinedMask |= 1 << s;
            ToloSettings st = game.settings;
            for (int i = 0; i < peers.Count; i++)
            {
                ToloNetPeer peer = peers[i];
                sb.Length = 0;
                sb.Append("G;").Append(peer.slot).Append(';').Append(joinedMask)
                    .Append(';').Append(st.teamA).Append(';').Append(st.teamAColor).Append(';').Append(st.teamAAccent)
                    .Append(';').Append(st.teamB).Append(';').Append(st.teamBColor).Append(';').Append(st.teamBAccent)
                    .Append(';').Append(st.teamACrest).Append(';').Append(st.teamBCrest)
                    .Append(';').Append(st.duration).Append(';').Append(st.venue).Append(';').Append(st.weather)
                    .Append(';').Append(st.difficulty).Append(';').Append(st.mode);
                SendToPeer(peer, sb.ToString());
            }
        }

        private void ReceiveAll()
        {
            for (int k = 0; k < 20; k++)
            {
                try
                {
                    EndPoint remote = new IPEndPoint(IPAddress.Any, 0);
                    int n = sock.ReceiveFrom(rxBuf, ref remote);
                    if (n <= 0) break;
                    string msg = Encoding.UTF8.GetString(rxBuf, 0, n);
                    if (string.IsNullOrEmpty(msg)) continue;
                    if (mode == "host") HandleHost(msg, remote);
                    else HandleClient(msg);
                }
                catch (SocketException)
                {
                    break;
                }
                catch (Exception)
                {
                    break;
                }
            }
        }

        private ToloNetPeer FindPeerById(int id)
        {
            for (int i = 0; i < peers.Count; i++) if (peers[i].id == id) return peers[i];
            return null;
        }

        private ToloNetPeer FindPeerByEndPoint(EndPoint ep)
        {
            for (int i = 0; i < peers.Count; i++)
            {
                if (peers[i].endPoint != null && peers[i].endPoint.Equals(ep)) return peers[i];
                if (peers[i].endPoint != null && peers[i].endPoint.ToString() == ep.ToString()) return peers[i];
            }
            return null;
        }

        private void HandleHost(string msg, EndPoint remote)
        {
            string[] p = msg.Split(';');
            if (p.Length == 0) return;
            if (p[0] == "J")
            {
                ToloNetPeer existing = FindPeerByEndPoint(remote);
                if (existing != null)
                {
                    existing.lastSeen = Time.unscaledTime;
                    SendToPeer(existing, "W;" + existing.slot);
                    return;
                }
                if (game.state != ToloGame.StateMenu && game.state != ToloGame.StateEnded)
                {
                    ToloNetPeer temp = new ToloNetPeer();
                    temp.endPoint = remote;
                    SendToPeer(temp, "X;Partido en curso, espera al menu");
                    return;
                }
                int freeSlot = -1;
                for (int s = 1; s < 4; s++)
                {
                    if (game.input.joined[s] || game.netRemoteSlot[s]) continue;
                    freeSlot = s;
                    break;
                }
                if (freeSlot < 0)
                {
                    ToloNetPeer temp = new ToloNetPeer();
                    temp.endPoint = remote;
                    SendToPeer(temp, "X;Sala llena (max 4 jugadores)");
                    return;
                }
                ToloNetPeer peer = new ToloNetPeer();
                peer.id = freeSlot + 1;
                peer.slot = freeSlot;
                peer.name = p.Length > 1 && !string.IsNullOrEmpty(p[1]) ? p[1] : ("P" + (freeSlot + 1));
                peer.endPoint = remote;
                peer.lastSeen = Time.unscaledTime;
                peers.Add(peer);
                game.netRemoteSlot[freeSlot] = true;
                game.input.joined[freeSlot] = true;
                game.AssignHumansInitial();
                SendToPeer(peer, "W;" + freeSlot);
            }
            else if (p[0] == "I")
            {
                if (p.Length < 16) return;
                int slot = Pi(p[1]);
                ToloNetPeer peer = null;
                for (int i = 0; i < peers.Count; i++) if (peers[i].slot == slot) { peer = peers[i]; break; }
                if (peer == null || !peer.endPoint.Equals(remote)) return;
                peer.lastSeen = Time.unscaledTime;
                if (slot < 1 || slot >= 4) return;
                ToloControl rc = game.netRemoteCtrl[slot];
                rc.mx = Mathf.Clamp(Pf(p[2]), -1f, 1f);
                rc.mz = Mathf.Clamp(Pf(p[3]), -1f, 1f);
                rc.shootHeld = p[4] == "1";
                if (p[5] == "1") rc.shootPressed = true;
                if (p[6] == "1") rc.shortPressed = true;
                if (p[7] == "1") rc.longPressed = true;
                rc.longHeld = p[8] == "1";
                if (p[9] == "1") rc.crossPressed = true;
                rc.crossHeld = p[10] == "1";
                rc.sprint = p[11] == "1";
                if (p[12] == "1") rc.switchPressed = true;
                rc.switchHeld = p[13] == "1";
                rc.fartHeld = p[14] == "1";
                if (p[15] == "1") rc.fartPressed = true;
            }
            else if (p[0] == "Q")
            {
                if (p.Length < 2) return;
                int slot = Pi(p[1]);
                ToloNetPeer peer = null;
                for (int i = 0; i < peers.Count; i++) if (peers[i].slot == slot) { peer = peers[i]; break; }
                if (peer == null) return;
                peers.Remove(peer);
                if (slot > 0 && slot < 4)
                {
                    game.netRemoteSlot[slot] = false;
                    game.input.joined[slot] = false;
                    game.netRemoteCtrl[slot].Clear();
                    game.AssignHumansInitial();
                }
            }
        }

        private void HandleClient(string msg)
        {
            string[] p = msg.Split(';');
            if (p.Length == 0) return;
            if (p[0] == "W")
            {
                if (p.Length < 2) return;
                mySlot = Pi(p[1]);
                status = "Conectado como P" + (mySlot + 1) + " · esperando inicio";
            }
            else if (p[0] == "X")
            {
                status = p.Length > 1 ? p[1] : "Conexion rechazada";
            }
            else if (p[0] == "M")
            {
                if (game.state != ToloGame.StateMenu) game.ReturnToMenuFromNet();
            }
            else if (p[0] == "G")
            {
                if (p.Length < 16) return;
                pendingSlot = Pi(p[1]);
                pendingJoinedMask = Pi(p[2]);
                pendingTeamA = Pi(p[3]); pendingColorA = Pi(p[4]); pendingAccentA = Pi(p[5]);
                pendingTeamB = Pi(p[6]); pendingColorB = Pi(p[7]); pendingAccentB = Pi(p[8]);
                pendingCrestA = Pi(p[9]); pendingCrestB = Pi(p[10]);
                pendingDuration = Pi(p[11]); pendingVenue = Pi(p[12]); pendingWeather = Pi(p[13]);
                pendingDifficulty = Pi(p[14]); pendingMode = Pi(p[15]);
                game.StartNetClientMatch();
            }
            else if (p[0] == "S")
            {
                ApplySnapshot(p);
            }
        }

        private void ApplySnapshot(string[] p)
        {
            if (p.Length < 9) return;
            string st = p[1];
            if (st == ToloGame.StateMenu)
            {
                if (game.state != ToloGame.StateMenu) game.ReturnToMenuFromNet();
                return;
            }
            if (game.state == ToloGame.StateMenu) return;
            game.matchTime = Pf(p[2]);
            game.countdown = Pf(p[3]);
            game.score[0] = Pi(p[4]);
            game.score[1] = Pi(p[5]);
            string[] ballF = p[6].Split(',');
            if (ballF.Length >= 6 && game.ball != null)
            {
                game.ball.pos = new Vector3(Pf(ballF[0]), Pf(ballF[1]), Pf(ballF[2]));
                game.ball.vel = new Vector3(Pf(ballF[3]), Pf(ballF[4]), Pf(ballF[5]));
                game.ball.visible = true;
                if (game.ball.go != null && !game.ball.go.activeSelf) game.ball.go.SetActive(true);
            }
            int n = Mathf.Min(game.players.Count, Pi(p[7]));
            for (int i = 0; i < 4; i++)
            {
                if (game.controlled[i] != null) game.controlled[i].humanSlot = -1;
                game.controlled[i] = null;
            }
            for (int i = 0; i < n && 8 + i < p.Length; i++)
            {
                string[] f = p[8 + i].Split(',');
                if (f.Length < 17) continue;
                ToloPlayer pl = game.players[i];
                pl.pos = new Vector3(Pf(f[0]), 0f, Pf(f[1]));
                pl.faceAngle = Pf(f[2]);
                pl.facing = new Vector2(Mathf.Sin(pl.faceAngle), Mathf.Cos(pl.faceAngle));
                pl.speed = Pf(f[3]);
                pl.dead = Pi(f[4]) != 0;
                pl.stunTimer = Pf(f[5]);
                pl.hp = Pf(f[6]);
                pl.stamina = Pf(f[7]);
                string item = f[8];
                string newItem = (item == "none" || string.IsNullOrEmpty(item)) ? null : item;
                if (pl.itemId != newItem)
                {
                    pl.itemId = newItem;
                    ToloVisuals.SetHeldItem(pl.vis, newItem != null ? ToloData.Item(newItem) : null);
                }
                pl.itemUses = Pi(f[9]);
                pl.charging = Pi(f[10]) != 0;
                pl.charge = Pf(f[11]);
                pl.tackleTimer = Pf(f[12]);
                pl.celebrateTimer = Pf(f[13]);
                pl.kickAnim = Pf(f[14]);
                pl.cover = Pi(f[15]) != 0;
                int humanSlot = Pi(f[16]);
                if (humanSlot >= 0 && humanSlot < game.controlled.Length)
                {
                    game.controlled[humanSlot] = pl;
                    pl.humanSlot = humanSlot;
                }
                else pl.humanSlot = -1;
            }
            string mapped = st;
            if (st == ToloGame.StateReplay) mapped = ToloGame.StateGoal;
            if (mapped == ToloGame.StateCountdown)
            {
                if (game.state != ToloGame.StateCountdown && game.state != ToloGame.StateMenu)
                    game.state = ToloGame.StateCountdown;
            }
            else if (mapped == ToloGame.StatePlay)
            {
                if (game.state == ToloGame.StateCountdown || game.state == ToloGame.StateGoal)
                    game.state = ToloGame.StatePlay;
            }
            else if (mapped == ToloGame.StateGoal)
            {
                if (game.state == ToloGame.StatePlay || game.state == ToloGame.StateCountdown)
                    game.state = ToloGame.StateGoal;
            }
            else if (st == ToloGame.StateEnded && game.state != ToloGame.StateEnded)
                game.FinishNetClient();
        }

        public void ClientFrame(float dt)
        {
            game.NetClientVisuals(dt);
        }
    }
}
