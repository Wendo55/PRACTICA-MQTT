let userId = "";
let salaActual = "general";
let usuarios = new Set();
let client;
let usuarioPrivado = ""; // Usuario con el que estás chateando en privado

function iniciarChat() {
  const input = document.getElementById("inputUsuario");
  if(!input.value) return alert("Escribe un nombre de usuario");
  userId = input.value;

  document.getElementById("login").style.display = "none";
  document.getElementById("chatContainer").style.display = "block";

  // Conectar a HiveMQ Cloud con WSS
  client = mqtt.connect('wss://c433bd2eda3a45698e8c799c19b09127.s1.eu.hivemq.cloud:8884/mqtt', {
    username: 'puche',   
    password: '1234@Uwu', 
    clean: true
  });

  client.on('connect', () => {
    console.log("Conectado ");
    client.subscribe(`chat/sala/${salaActual}`);
    client.subscribe(`chat/privado/${userId}`);
    client.publish(`chat/sala/${salaActual}`, `${userId} se ha unido al chat`);
  });

  client.on('message', (topic, message) => {
    const msg = message.toString();

    // Sala general
    if(topic.startsWith("chat/sala/")) {
      const chatDiv = document.getElementById("chat");
      chatDiv.innerHTML += `<p>${msg}</p>`;
      chatDiv.scrollTop = chatDiv.scrollHeight;

      if(msg.includes("se ha unido al chat")) {
        const nuevoUsuario = msg.split(" ")[0];
        usuarios.add(nuevoUsuario);
        actualizarUsuarios();
      }
    }

    // Mensaje privado
    else if(topic === `chat/privado/${userId}`) {
      const remitente = msg.split(":")[0];
      const contenido = msg.split(":").slice(1).join(":");
      if(usuarioPrivado === remitente) {
        document.getElementById("chatPrivado").innerHTML += `<p><strong>${remitente}:</strong> ${contenido}</p>`;
      } else {
        alert(`Nuevo mensaje privado de ${remitente}`);
      }
      const chatPrivadoDiv = document.getElementById("chatPrivado");
      chatPrivadoDiv.scrollTop = chatPrivadoDiv.scrollHeight;
    }
  });

  // Enviar con Enter en chat general
  const inputMensaje = document.getElementById("mensaje");
  inputMensaje.addEventListener("keydown", function(event) {
    if(event.key === "Enter") {
      event.preventDefault();
      enviarMensaje();
    }
  });

  // Enviar con Enter en chat privado
  const inputPrivado = document.getElementById("mensajePrivado");
  inputPrivado.addEventListener("keydown", function(event) {
    if(event.key === "Enter") {
      event.preventDefault();
      document.getElementById("enviarPrivadoBtn").click();
    }
  });
}

// Enviar mensaje a la sala
function enviarMensaje() {
  const mensaje = document.getElementById("mensaje").value;
  if(!mensaje) return;
  client.publish(`chat/sala/${salaActual}`, `${userId}: ${mensaje}`);
  document.getElementById("mensaje").value = "";
}

// Cambiar sala
function cambiarSala() {
  client.unsubscribe(`chat/sala/${salaActual}`);
  salaActual = document.getElementById("salas").value;
  client.subscribe(`chat/sala/${salaActual}`);
  document.getElementById("chat").innerHTML = `<p>--- Bienvenido a la sala ${salaActual} ---</p>`;
  client.publish(`chat/sala/${salaActual}`, `${userId} se ha unido al chat`);
}

// Actualizar lista de usuarios con colores y enlace clickeable
function actualizarUsuarios() {
  const lista = document.getElementById("listaUsuarios");
  lista.innerHTML = "";
  const colores = ["#f28b82","#fbbc04","#fff475","#ccff90","#a7ffeb","#cbf0f8","#aecbfa","#d7aefb"];
  let i = 0;
  usuarios.forEach(u => {
    if(u !== userId) {
      const li = document.createElement("li");
      li.textContent = u;
      li.style.color = colores[i % colores.length];
      li.onclick = () => { chatearPrivado(u); };
      lista.appendChild(li);
      i++;
    }
  });
}

// Abrir chat privado
function chatearPrivado(destino) {
  usuarioPrivado = destino;
  const container = document.getElementById("chatPrivadoContainer");
  container.style.display = "block";
  document.getElementById("chatPrivadoTitulo").innerText = `Chat privado con ${destino}`;
  document.getElementById("chatPrivado").innerHTML = "";
}

// Enviar mensaje privado
document.getElementById("enviarPrivadoBtn").addEventListener("click", () => {
  const mensaje = document.getElementById("mensajePrivado").value;
  if(!mensaje) return;
  client.publish(`chat/privado/${usuarioPrivado}`, `${userId}:${mensaje}`);
  document.getElementById("chatPrivado").innerHTML += `<p><strong>Tú:</strong> ${mensaje}</p>`;
  document.getElementById("mensajePrivado").value = "";
  const chatPrivadoDiv = document.getElementById("chatPrivado");
  chatPrivadoDiv.scrollTop = chatPrivadoDiv.scrollHeight;
});
