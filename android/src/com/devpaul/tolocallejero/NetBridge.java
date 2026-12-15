package com.devpaul.tolocallejero;

import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothServerSocket;
import android.bluetooth.BluetoothSocket;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.Collections;
import java.util.Set;
import java.util.UUID;

/** Puente de red local para Android: WiFi/LAN por TCP y Bluetooth por RFCOMM. */
public class NetBridge {
    private static final UUID BT_UUID = UUID.fromString("8b9f4b3a-6f3e-4b7a-9f21-7a1f2c4d8e10");
    private final Activity activity;
    private final WebView webView;
    private volatile boolean running = false;
    private volatile ServerSocket serverSocket;
    private volatile Socket socket;
    private volatile BluetoothServerSocket btServer;
    private volatile BluetoothSocket btSocket;
    private volatile OutputStream out;

    public NetBridge(Activity activity, WebView webView) {
        this.activity = activity;
        this.webView = webView;
    }

    private void emit(final String event, final String data) {
        final String js = "(function(){try{window.__TOLO_NET_EMIT__&&window.__TOLO_NET_EMIT__("
            + JSONObject.quote(event) + "," + JSONObject.quote(data == null ? "" : data) + ");}catch(e){}})()";
        webView.post(new Runnable() {
            @Override public void run() {
                try { webView.evaluateJavascript(js, null); } catch (Exception e) { /* noop */ }
            }
        });
    }

    @JavascriptInterface
    public boolean isSupported() { return true; }

    @JavascriptInterface
    public String getLocalIp() {
        try {
            for (NetworkInterface nif : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!nif.isUp() || nif.isLoopback()) continue;
                for (InetAddress addr : Collections.list(nif.getInetAddresses())) {
                    if (addr instanceof Inet4Address && !addr.isLoopbackAddress()) {
                        String ip = addr.getHostAddress();
                        if (ip != null && !ip.startsWith("127.")) return ip;
                    }
                }
            }
        } catch (Exception e) { /* fallback */ }
        return "127.0.0.1";
    }

    @JavascriptInterface
    public String listPairedBluetooth() {
        JSONArray arr = new JSONArray();
        try {
            BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
            if (adapter != null) {
                Set<BluetoothDevice> devices = adapter.getBondedDevices();
                for (BluetoothDevice d : devices) {
                    JSONObject o = new JSONObject();
                    String name = null;
                    try { name = d.getName(); } catch (Exception e) { /* permiso */ }
                    o.put("name", name == null || name.trim().isEmpty() ? "Dispositivo" : name);
                    o.put("address", d.getAddress());
                    arr.put(o);
                }
            }
        } catch (Exception e) {
            emit("error", "BLUETOOTH: " + (e.getMessage() != null ? e.getMessage() : "sin permiso"));
        }
        return arr.toString();
    }

    private synchronized void writeLine(String line) throws Exception {
        OutputStream o = out;
        if (o == null) throw new Exception("Sin conexión");
        o.write((line + "\n").getBytes("UTF-8"));
        o.flush();
    }

    @JavascriptInterface
    public void send(final String line) {
        if (line == null) return;
        try { writeLine(line); }
        catch (Exception e) { emit("error", "ENVÍO: " + (e.getMessage() != null ? e.getMessage() : "error")); }
    }

    private void startReader(final InputStream in) {
        Thread t = new Thread(new Runnable() {
            @Override public void run() {
                try {
                    BufferedReader reader = new BufferedReader(new InputStreamReader(in, "UTF-8"));
                    String line;
                    while (running && (line = reader.readLine()) != null) {
                        emit("line", line);
                    }
                } catch (Exception e) { /* cierre */ }
                finally {
                    if (running) {
                        running = false;
                        emit("closed", "");
                    }
                }
            }
        });
        t.setDaemon(true);
        t.start();
    }

    @JavascriptInterface
    public void startLanServer(final int port) {
        stop();
        running = true;
        emit("status", "ESCUCHANDO EN WIFI · PUERTO " + port);
        Thread t = new Thread(new Runnable() {
            @Override public void run() {
                try {
                    serverSocket = new ServerSocket(port);
                    while (running) {
                        Socket s = serverSocket.accept();
                        if (!running) { try { s.close(); } catch (Exception e) {} break; }
                        socket = s;
                        socket.setTcpNoDelay(true);
                        out = socket.getOutputStream();
                        emit("status", "RIVAL CONECTADO POR WIFI");
                        emit("open", "host");
                        try {
                            BufferedReader reader = new BufferedReader(new InputStreamReader(socket.getInputStream(), "UTF-8"));
                            String line;
                            while (running && (line = reader.readLine()) != null) emit("line", line);
                        } catch (Exception e) { /* peer closed */ }
                        try { if (out != null) out.close(); } catch (Exception e) {}
                        out = null;
                        try { if (socket != null) socket.close(); } catch (Exception e) {}
                        socket = null;
                        if (running) emit("closed", "peer");
                    }
                } catch (Exception e) {
                    if (running) {
                        running = false;
                        emit("error", "WIFI: " + (e.getMessage() != null ? e.getMessage() : "sin conexión"));
                        emit("closed", "");
                    }
                }
            }
        });
        t.setDaemon(true);
        t.start();
    }

    @JavascriptInterface
    public void connectLan(final String host, final int port) {
        stop();
        running = true;
        emit("status", "CONECTANDO A " + host + ":" + port + "...");
        Thread t = new Thread(new Runnable() {
            @Override public void run() {
                try {
                    Socket s = new Socket();
                    s.connect(new InetSocketAddress(host, port), 6000);
                    if (!running) { try { s.close(); } catch (Exception e) {} return; }
                    socket = s;
                    socket.setTcpNoDelay(true);
                    out = socket.getOutputStream();
                    emit("open", "join");
                    startReader(socket.getInputStream());
                } catch (Exception e) {
                    running = false;
                    emit("error", "WIFI: " + (e.getMessage() != null ? e.getMessage() : "no se pudo conectar"));
                    emit("closed", "");
                }
            }
        });
        t.setDaemon(true);
        t.start();
    }

    @JavascriptInterface
    public void startBluetoothServer() {
        stop();
        running = true;
        emit("status", "ESCUCHANDO BLUETOOTH...");
        Thread t = new Thread(new Runnable() {
            @Override public void run() {
                try {
                    BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
                    if (adapter == null) throw new Exception("Bluetooth no disponible");
                    if (!adapter.isEnabled()) throw new Exception("Activá Bluetooth en Android");
                    btServer = adapter.listenUsingRfcommWithServiceRecord("TOLO CALLEJERO 3D", BT_UUID);
                    while (running) {
                        BluetoothSocket s = btServer.accept();
                        if (s == null || !running) break;
                        btSocket = s;
                        out = btSocket.getOutputStream();
                        emit("status", "RIVAL CONECTADO POR BLUETOOTH");
                        emit("open", "host");
                        try {
                            BufferedReader reader = new BufferedReader(new InputStreamReader(btSocket.getInputStream(), "UTF-8"));
                            String line;
                            while (running && (line = reader.readLine()) != null) emit("line", line);
                        } catch (Exception e) { /* peer closed */ }
                        try { if (out != null) out.close(); } catch (Exception e) {}
                        out = null;
                        try { if (btSocket != null) btSocket.close(); } catch (Exception e) {}
                        btSocket = null;
                        if (running) emit("closed", "peer");
                    }
                } catch (Exception e) {
                    if (running) {
                        running = false;
                        emit("error", "BLUETOOTH: " + (e.getMessage() != null ? e.getMessage() : "error"));
                        emit("closed", "");
                    }
                }
            }
        });
        t.setDaemon(true);
        t.start();
    }

    @JavascriptInterface
    public void connectBluetooth(final String address) {
        stop();
        running = true;
        emit("status", "CONECTANDO POR BLUETOOTH...");
        Thread t = new Thread(new Runnable() {
            @Override public void run() {
                try {
                    BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
                    if (adapter == null) throw new Exception("Bluetooth no disponible");
                    if (!adapter.isEnabled()) throw new Exception("Activá Bluetooth en Android");
                    BluetoothDevice device = adapter.getRemoteDevice(address);
                    adapter.cancelDiscovery();
                    btSocket = device.createRfcommSocketToServiceRecord(BT_UUID);
                    btSocket.connect();
                    out = btSocket.getOutputStream();
                    emit("open", "join");
                    startReader(btSocket.getInputStream());
                } catch (Exception e) {
                    running = false;
                    emit("error", "BLUETOOTH: " + (e.getMessage() != null ? e.getMessage() : "registrá/emparejá el dispositivo"));
                    emit("closed", "");
                }
            }
        });
        t.setDaemon(true);
        t.start();
    }

    @JavascriptInterface
    public void stop() {
        running = false;
        try { if (out != null) out.close(); } catch (Exception e) {}
        out = null;
        try { if (socket != null) socket.close(); } catch (Exception e) {}
        socket = null;
        try { if (serverSocket != null) serverSocket.close(); } catch (Exception e) {}
        serverSocket = null;
        try { if (btSocket != null) btSocket.close(); } catch (Exception e) {}
        btSocket = null;
        try { if (btServer != null) btServer.close(); } catch (Exception e) {}
        btServer = null;
    }

    public void shutdown() { stop(); }
}
