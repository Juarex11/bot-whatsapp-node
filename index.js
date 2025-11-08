const express = require("express");
const bodyParser = require("body-parser");
const axios = require("axios");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(bodyParser.json());
app.use(cors());
app.use(express.static("views"));

const token = "EAFiZB96IE5iIBP9ehyj9zolxCvOgUYD2cUOc5TZBZAWawZCptUfy1KiLCM05wul7Mtc1uuQ2G6g3OqHgYSSEm8lyk1AnrdpCmEuYSzyOVCmCdw9bweGGHHP188fOXfzWThZCHYwdaMMlu5FpyVr2bWl7iMpv1NshY5LSC7Ousm8XnAiWXt3Emyjg7yzbF4mcitY3hsRet77X3cUYKREZCzCHQqz00w9cVKTXDIUcXpXNMOlPTZAQYQNDWodGJPNdb9fXBAgJ0ZAiDcT5I42ghWetyVIZD";
const verify_token = "RolandoWebhook123";
const phone_number_id = "870049226189743";

// 📦 Almacenamiento temporal de mensajes recibidos
let receivedMessages = [];

// ✅ Ruta principal
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "index.html"));
});

// ✅ Verificación de webhook
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode && token === verify_token) {
    console.log("✅ Webhook verificado correctamente");
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

// ✅ Recepción de mensajes
app.post("/webhook", (req, res) => {
  const body = req.body;
  console.log(JSON.stringify(body, null, 2));

  try {
    if (body.entry && body.entry[0].changes[0].value.messages) {
      const msg = body.entry[0].changes[0].value.messages[0];
      const from = msg.from;
      const text = msg.text?.body || "";
      const name = body.entry[0].changes[0].value.contacts?.[0]?.profile?.name || from;

      console.log(`💬 Mensaje recibido de ${name} (${from}): ${text}`);

      // Guardar mensaje recibido
      receivedMessages.push({
        from: name,
        number: from,
        text: text,
        timestamp: new Date().toISOString()
      });

      // Limitar a últimos 50 mensajes
      if (receivedMessages.length > 50) {
        receivedMessages = receivedMessages.slice(-50);
      }
    }
  } catch (error) {
    console.error("❌ Error procesando webhook:", error);
  }

  res.sendStatus(200);
});

// ✅ Endpoint para obtener mensajes recibidos
app.get("/messages", (req, res) => {
  const messages = [...receivedMessages];
  receivedMessages = []; // Limpiar después de enviar
  res.json({ messages });
});

// ✅ Endpoint para enviar mensajes
app.post("/send", async (req, res) => {
  const { number, message } = req.body;

  try {
    await axios.post(
      `https://graph.facebook.com/v19.0/${phone_number_id}/messages`,
      {
        messaging_product: "whatsapp",
        to: number,
        text: { body: message },
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );
    
    console.log(`✅ Mensaje enviado a ${number}: ${message}`);
    res.json({ success: true, message: "Mensaje enviado correctamente" });
  } catch (err) {
    console.error("❌ Error al enviar mensaje:", err.response?.data || err);
    res.status(500).json({ 
      success: false, 
      error: err.response?.data || "Error al enviar mensaje" 
    });
  }
});

app.listen(3000, () => console.log("🚀 Servidor corriendo en puerto 3000"));