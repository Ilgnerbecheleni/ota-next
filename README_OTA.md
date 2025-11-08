# 🚀 Guia de Atualização OTA — ESP32 + Next.js

## 1️⃣ Arquivos a alterar

### 📁 `include/config.h`
Defina a versão atual do firmware:
```cpp
#define FIRMWARE_VERSION "1.0.5"
```

### 📁 `.pio/build/esp32dev/firmware.bin`
Arquivo gerado após o build.  
Caminho padrão:
```
.pio/build/esp32dev/firmware.bin
```

### 📁 `src/main.cpp`
Chame o OTA logo após conectar ao Wi-Fi:
```cpp
#include "OTA.h"

void setup() {
  WiFi.begin("SSID", "SENHA");
  while (WiFi.status() != WL_CONNECTED) delay(100);
  OTA_Init({
    .baseUrl = "http://192.168.3.133:3000",
    .model = "esp32",
    .channel = "stable",
    .token = "",
    .intervalMs = 10UL * 60UL * 1000UL,
    .startImmediately = true
  });
}
```

### 📁 `src/OTA.cpp` e `include/OTA.h`
Esses arquivos contêm toda a lógica OTA e devem estar presentes no projeto.

---

## 2️⃣ Build do firmware

Compile com o PlatformIO:
```bash
pio run
```

Binário final:
```
.pio/build/esp32dev/firmware.bin
```

---

## 3️⃣ Subir no servidor OTA

1. Acesse o app Next.js de OTA.
2. Preencha o formulário:
   - Versão: `1.0.5`
   - Canal: `stable`
   - Modelo: `esp32`
   - Forçar atualização: desmarcado
   - Arquivo: selecione o `.bin`
3. Clique em **Enviar**.

---

## 4️⃣ Testar atualização no ESP32

1. O dispositivo checa automaticamente ou chame:
   ```cpp
   OTA_TriggerOnce();
   ```
2. Serial Monitor:
   ```
   [OTA] srv ver=1.0.5 update=true
   [OTA] baixando...
   [OTA] sucesso. Reiniciando...
   ```
3. Após reiniciar:
   ```
   [OTA] srv ver=1.0.5 update=false
   [OTA] mesma versao reportada, ignorando
   ```

---

## 5️⃣ Caminhos importantes

| Função | Caminho | Descrição |
|--------|----------|-----------|
| Definir versão | `include/config.h` | Número da versão |
| Inicializar OTA | `src/main.cpp` | Configura servidor OTA |
| Lógica OTA | `src/OTA.cpp` | Implementação completa |
| Cabeçalho OTA | `include/OTA.h` | Estruturas OTA |
| Binário gerado | `.pio/build/esp32dev/firmware.bin` | Arquivo a enviar |

---

## 6️⃣ Fluxo completo

1. Altere `FIRMWARE_VERSION`.
2. Compile (`pio run`).
3. Envie o `.bin` no servidor.
4. ESP detecta e aplica.
5. Reinicia e mostra `update=false`.

---
