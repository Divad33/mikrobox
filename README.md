# MikroBox

APK Android (y PWA) para administrar un MikroTik desde tu teléfono — pensado como una alternativa moderna y portátil a Winbox.

> ⚠️ Estado: v0 funcional. Compatible con **RouterOS v6.x** (testeado contra v6.49) usando el protocolo nativo de la API. Solo conecta dentro de tu LAN local — el teléfono habla TCP directamente con el router, no hay servidor intermedio.

## Funciones

- Login con perfiles guardados (host, usuario, puerto, contraseña opcionalmente recordada).
- Dashboard: identidad, modelo, RouterOS, CPU, memoria, disco, uptime, reinicio.
- Interfaces: estado, RX/TX en bytes y bits/segundo en vivo, habilitar/deshabilitar.
- IPs y rutas: lectura completa de `/ip/address` y `/ip/route`.
- DHCP: clientes/leases con MAC, hostname y estado.
- Wireless: SSIDs, clientes registrados con señal y rate.
- Logs: streaming del `/log/print` con coloreado por topic.

## Arquitectura

| Capa            | Tecnología                                                            |
| --------------- | --------------------------------------------------------------------- |
| UI              | React 19 + TypeScript + Vite + Tailwind CSS                           |
| Empaquetado     | Capacitor 7 → APK Android nativa                                      |
| TCP socket      | [`capacitor-tcp-socket`](https://github.com/gee1k/capacitor-tcp-socket) (HEX encoding) |
| Protocolo       | RouterOS API binaria (puerto **8728**), sentence/word con prefijos varint |
| Persistencia    | `@capacitor/preferences` para perfiles guardados                       |

El cliente de RouterOS está en `src/lib/routeros/` y es independiente del transporte — los tests unitarios usan un `MockTransport` para cubrir codificación, login, parsing de respuestas y reads parciales.

## Habilitar la API en tu MikroTik

En el router (Winbox actual o terminal SSH):

```routeros
/ip service enable api
/ip service set api address=192.168.88.0/24   ; limita a tu LAN
```

Para TLS (recomendado en redes que no controlas) usa `api-ssl` en el puerto 8729 — soporte de TLS está en el roadmap.

## Desarrollo

```bash
npm install
npm run dev          # web preview (sin TCP, solo UI)
npm run test         # unit tests del protocolo RouterOS
npm run build
```

### Compilar la APK Android

Requiere **JDK 21**, **Android SDK** (`platforms;android-35`, `build-tools;35.0.1`) y `ANDROID_HOME` apuntando al SDK.

```bash
export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64
export ANDROID_HOME=$HOME/android-sdk
echo "sdk.dir=$ANDROID_HOME" > android/local.properties

npm run android:apk
# → android/app/build/outputs/apk/debug/app-debug.apk
```

Instala la APK en tu teléfono con `adb install` o copiándola directamente.

### Estructura

```
src/
  lib/routeros/         # cliente API binario + transporte TCP
  state/                # SessionContext (cliente activo)
  hooks/useRouterQuery  # hook de polling reactivo
  pages/                # Login / Dashboard / Interfaces / IPs / DHCP / Wireless / Logs
  components/           # Layout con bottom-nav, Loader, ErrorBox
android/                # proyecto Capacitor (no editar a mano lo no marcado como custom)
```

## Roadmap

- [ ] TLS (api-ssl en puerto 8729) usando `capacitor-tcp-socket` + `setSecure`.
- [ ] Hotspot users + vouchers.
- [ ] Firewall / NAT / Queues.
- [ ] Tema claro.
- [ ] PWA instalable + dev server con un proxy WebSocket→TCP.
