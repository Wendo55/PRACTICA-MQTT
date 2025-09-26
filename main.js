let userId = "";
let salaActual = "general";
let usuarios = new Set();
let client;
let usuarioPrivado = ""; 

window.colorUsuarios = {};
window.mensajesPrivados = {}; 

function iniciarChat() {
  const input = document.getElementById("inputUsuario");
  if(!input.value) return alert("Escribe un nombre de usuario");
  userId = input.value;

  document.getElementById("login").style.display = "none";
  document.getElementById("chatContainer").style.display = "block";

  client = mqtt.connect('wss://c433bd2eda3a45698e8c799c19b09127.s1.eu.hivemq.cloud:8884/mqtt', {
    username: 'puche',   
    password: '1234@Uwu', 
    clean: true
  });

  client.on('connect', () => {
    console.log("Conectado");
    client.subscribe(`chat/sala/${salaActual}`);
    client.subscribe(`chat/privado/${userId}`);
    client.publish(`chat/sala/${salaActual}`, `${userId} se ha unido al chat`);
  });

  client.on('message', (topic, message) => {
    const msg = message.toString();
    let remitente = msg.split(":")[0];
    let contenido = msg.split(":").slice(1).join(":");

    if(!window.colorUsuarios[remitente]) {
      window.colorUsuarios[remitente] = '#' + Math.floor(Math.random()*16777215).toString(16);
    }

    if(topic.startsWith("chat/sala/")) {
      const chatDiv = document.getElementById("chat");
      const p = document.createElement("p");

      const spanUsuario = document.createElement("strong");
      spanUsuario.style.color = window.colorUsuarios[remitente];
      spanUsuario.textContent = remitente + ":";
      spanUsuario.style.cursor = "pointer";
      spanUsuario.onclick = () => abrirPrivado(remitente);

      p.appendChild(spanUsuario);
      p.append(" " + contenido);
      chatDiv.appendChild(p);
      chatDiv.scrollTop = chatDiv.scrollHeight;

      if(msg.includes("se ha unido al chat")) {
        usuarios.add(remitente);
        actualizarUsuarios();
      }
    }

    else if(topic === `chat/privado/${userId}`) {
      if(!window.mensajesPrivados[remitente]) window.mensajesPrivados[remitente] = [];
      window.mensajesPrivados[remitente].push({de: remitente, texto: contenido});


      if(usuarioPrivado === remitente) {
        const chatPrivadoDiv = document.getElementById("chatPrivado");
        chatPrivadoDiv.innerHTML += `<p><strong style="color:${window.colorUsuarios[remitente]}">${remitente}:</strong> ${contenido}</p>`;
        chatPrivadoDiv.scrollTop = chatPrivadoDiv.scrollHeight;
      } else {
        alert(`Nuevo mensaje privado de ${remitente}`);
      }
    }
  });

  document.getElementById("mensaje").addEventListener("keydown", function(event) {
    if(event.key === "Enter") {
      event.preventDefault();
      enviarMensaje();
    }
  });

  document.getElementById("mensajePrivado").addEventListener("keydown", function(event) {
    if(event.key === "Enter") {
      event.preventDefault();
      document.getElementById("enviarPrivadoBtn").click();
    }
  });
}

function enviarMensaje() {
  const mensaje = document.getElementById("mensaje").value;
  if(!mensaje) return;
  client.publish(`chat/sala/${salaActual}`, `${userId}: ${mensaje}`);
  document.getElementById("mensaje").value = "";
}

function actualizarUsuarios() {
  const lista = document.getElementById("listaUsuarios");
  lista.innerHTML = "";
  usuarios.forEach(u => {
    if(u !== userId) {
      const li = document.createElement("li");
      li.textContent = u;
      li.style.color = window.colorUsuarios[u];
      li.onclick = () => abrirPrivado(u);
      lista.appendChild(li);
    }
  });
}

function abrirPrivado(destino) {
  usuarioPrivado = destino;
  const modal = document.getElementById("chatPrivadoModal");
  modal.style.display = "flex";
  document.getElementById("chatPrivadoTitulo").innerText = `Chat privado con ${destino}`;

  const chatPrivadoDiv = document.getElementById("chatPrivado");
  chatPrivadoDiv.innerHTML = "";

  if(window.mensajesPrivados[destino]) {
    window.mensajesPrivados[destino].forEach(m => {
      chatPrivadoDiv.innerHTML += `<p><strong style="color:${window.colorUsuarios[m.de]}">${m.de}:</strong> ${m.texto}</p>`;
    });
    chatPrivadoDiv.scrollTop = chatPrivadoDiv.scrollHeight;
  }
}

document.getElementById("cerrarPrivado").onclick = function() {
  document.getElementById("chatPrivadoModal").style.display = "none";
}

document.getElementById("enviarPrivadoBtn").addEventListener("click", () => {
  const mensaje = document.getElementById("mensajePrivado").value;
  if(!mensaje || !usuarioPrivado) return;
  client.publish(`chat/privado/${usuarioPrivado}`, `${userId}:${mensaje}`);

  if(!window.mensajesPrivados[usuarioPrivado]) window.mensajesPrivados[usuarioPrivado] = [];
  window.mensajesPrivados[usuarioPrivado].push({de: "Tú", texto: mensaje});

  const chatPrivadoDiv = document.getElementById("chatPrivado");
  chatPrivadoDiv.innerHTML += `<p><strong style="color:${window.colorUsuarios[userId]}">Tú:</strong> ${mensaje}</p>`;
  document.getElementById("mensajePrivado").value = "";
  chatPrivadoDiv.scrollTop = chatPrivadoDiv.scrollHeight;
});
