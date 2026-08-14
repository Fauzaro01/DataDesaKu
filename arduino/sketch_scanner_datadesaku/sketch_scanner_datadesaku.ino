#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include "config.h"

WiFiClient client;
HTTPClient http;

// RFID setup
#define SS_PIN D4
#define RST_PIN D3
MFRC522 mfrc522(SS_PIN, RST_PIN);

// Buzzer
#define BUZZER_PIN D2

void setup() {
  Serial.begin(9600);
  SPI.begin();
  delay(2000);
  mfrc522.PCD_Init();
  pinMode(BUZZER_PIN, OUTPUT);
  delay(300);

  // Connect WiFi
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nConnected to WiFi!");
}

void loop() {
  if (!mfrc522.PICC_IsNewCardPresent() || !mfrc522.PICC_ReadCardSerial()) {
    return;
  }

  String uidStr = "";
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    if (mfrc522.uid.uidByte[i] < 0x10) {
      uidStr += "0";
    }
    uidStr += String(mfrc522.uid.uidByte[i], HEX);
  }
  uidStr.toUpperCase();
  Serial.println("UID: " + uidStr);

  if (WiFi.status() == WL_CONNECTED) {
    WiFiClient client;
    HTTPClient http;
    http.begin(client, SERVER_URL);
    http.addHeader("Content-Type", "application/x-www-form-urlencoded");

    String postData = "uid_kartu=" + uidStr;

    int httpResponseCode = http.POST(postData);

    if (httpResponseCode == 200) {
      Serial.println("Data terkirim!");
      buzzerSuccess();
    } else {
      Serial.println("Gagal kirim: " + String(httpResponseCode));
      buzzerFail();
    }

    http.end();
  } else {
    Serial.println("WiFi terputus!");
    buzzerFail();
  }

  delay(2000);
}

// Fungsi buzzer
void buzzerSuccess() {
  digitalWrite(BUZZER_PIN, HIGH);
  delay(500); // Beep panjang
  digitalWrite(BUZZER_PIN, LOW);
}

void buzzerFail() {
  for (int i = 0; i < 2; i++) {
    digitalWrite(BUZZER_PIN, HIGH);
    delay(100);
    digitalWrite(BUZZER_PIN, LOW);
    delay(100);
  }
}
