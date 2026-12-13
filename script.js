(function () {
  "use strict";

  /* ========================================================================
     1. REFERENCIAS AL DOM Y ESTADO DE LA APLICACIÓN
     ======================================================================== */
  var contenedorSobre = document.getElementById("contenedorSobre");
  var botonSobre = document.getElementById("botonSobre");
  var escenarioPliego = document.getElementById("escenarioPliego");
  var pliego3d = document.getElementById("pliego3d");
  var escenarioCarta = document.getElementById("escenarioCarta");
  var botonCerrar = document.getElementById("botonCerrar");
  var capaFlotante = document.getElementById("capaFlotante");
  var musicaFondo = document.getElementById("musicaFondo");
  var botonMusica = document.getElementById("botonMusica");

  var camposTexto = [
    document.getElementById("cartaNombre"),
    document.getElementById("cartaMensaje"),
    document.getElementById("cartaFirma")
  ];

  var ESTADOS = {
    CERRADA: "cerrada",
    ABRIENDO: "abriendo",
    ABIERTA: "abierta",
    CERRANDO: "cerrando"
  };

  var estadoActual = ESTADOS.CERRADA;
  var temporizadores = [];
  var intervaloParticulas = null;
  var SVG_NS = "http://www.w3.org/2000/svg";

  var consultaMovimientoReducido = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  /* ========================================================================
     2. FORMATO DEL MENSAJE (RESPETA SALTOS DE LÍNEA DEL USUARIO)
     ======================================================================== */
  function normalizarTextoUsuario(elemento) {
    if (!elemento || elemento.children.length > 0) {
      return;
    }

    var lineas = elemento.textContent.replace(/\r\n/g, "\n").split("\n");

    // Quitar saltos vacíos únicamente al inicio y al final de la etiqueta HTML
    while (lineas.length > 0 && lineas[0].trim() === "") {
      lineas.shift();
    }
    while (lineas.length > 0 && lineas[lineas.length - 1].trim() === "") {
      lineas.pop();
    }

    // Quitar sangría del código HTML conservando párrafos y saltos internos
    elemento.textContent = lineas
      .map(function (linea) {
        return linea.trim();
      })
      .join("\n");
  }

  camposTexto.forEach(normalizarTextoUsuario);

  /* ========================================================================
     3. UTILIDADES DE TIEMPO, ACCESIBILIDAD Y FOCO
     ======================================================================== */
  function prefiereMovimientoReducido() {
    return Boolean(
      consultaMovimientoReducido && consultaMovimientoReducido.matches
    );
  }

  function programar(funcion, esperaMs) {
    var id = window.setTimeout(funcion, esperaMs);
    temporizadores.push(id);
    return id;
  }

  function limpiarTemporizadores() {
    while (temporizadores.length > 0) {
      window.clearTimeout(temporizadores.pop());
    }
  }

  function enfocarSinDesplazar(elemento) {
    if (!elemento || typeof elemento.focus !== "function") {
      return;
    }
    try {
      elemento.focus({ preventScroll: true });
    } catch (e) {
      elemento.focus();
    }
  }

  /* ========================================================================
     4. CORAZONES Y PÉTALOS FLOTANTES (CON LÍMITE DE RENDIMIENTO)
     ======================================================================== */
  function obtenerMaximoParticulas() {
    return window.innerWidth < 600 ? 10 : 16;
  }

  function crearParticula() {
    if (prefiereMovimientoReducido() || document.hidden) {
      return;
    }

    // Limitar cantidad simultánea para fluidez en celulares sencillos
    if (capaFlotante.childElementCount >= obtenerMaximoParticulas()) {
      return;
    }

    var particula = document.createElement("div");
    var indiceTono = Math.floor(Math.random() * 6) + 1;
    var esCorazon = Math.random() < 0.45;

    var tamano = Math.round(15 + Math.random() * 14);
    var posX = (4 + Math.random() * 92).toFixed(1);
    var duracion = (5.8 + Math.random() * 3.8).toFixed(2);
    var derivaX = Math.round((Math.random() - 0.5) * 120);
    var giroInicio = Math.round(Math.random() * 50 - 25);
    var direccionGiro = Math.random() > 0.5 ? 1 : -1;
    var giroFin = giroInicio + direccionGiro * Math.round(130 + Math.random() * 160);
    var escala = (0.8 + Math.random() * 0.45).toFixed(2);
    var opacidadMax = (0.65 + Math.random() * 0.25).toFixed(2);

    particula.className = "particula-flotante tono-rosa-" + indiceTono;
    particula.style.setProperty("--pos-x", posX + "%");
    particula.style.setProperty("--tamano", tamano + "px");
    particula.style.setProperty("--duracion", duracion + "s");
    particula.style.setProperty("--deriva-x", derivaX + "px");
    particula.style.setProperty("--giro-inicio", giroInicio + "deg");
    particula.style.setProperty("--giro-fin", giroFin + "deg");
    particula.style.setProperty("--escala", escala);
    particula.style.setProperty("--opacidad-max", opacidadMax);

    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "particula-svg");
    svg.setAttribute("viewBox", "0 0 32 32");

    var uso = document.createElementNS(SVG_NS, "use");
    uso.setAttribute("href", esCorazon ? "#icono-corazon" : "#icono-petalo");

    svg.appendChild(uso);
    particula.appendChild(svg);
    capaFlotante.appendChild(particula);

    var eliminada = false;
    function eliminarParticula() {
      if (eliminada) {
        return;
      }
      eliminada = true;
      if (particula.parentNode) {
        particula.parentNode.removeChild(particula);
      }
    }

    particula.addEventListener("animationend", eliminarParticula, { once: true });
    window.setTimeout(eliminarParticula, parseFloat(duracion) * 1000 + 350);
  }

  function iniciarParticulas() {
    detenerParticulas();
    if (prefiereMovimientoReducido()) {
      return;
    }

    var rafagaInicial = window.innerWidth < 600 ? 5 : 8;
    for (var i = 0; i < rafagaInicial; i++) {
      programar(crearParticula, i * 160);
    }

    var frecuenciaMs = window.innerWidth < 600 ? 620 : 460;
    intervaloParticulas = window.setInterval(crearParticula, frecuenciaMs);
  }

  function detenerParticulas() {
    if (intervaloParticulas !== null) {
      window.clearInterval(intervaloParticulas);
      intervaloParticulas = null;
    }
  }

  function limpiarParticulasActivas() {
    detenerParticulas();
    while (capaFlotante.firstChild) {
      capaFlotante.removeChild(capaFlotante.firstChild);
    }
  }

  /* ========================================================================
     5. SECUENCIA DE APERTURA Y CIERRE (PROTEGIDA CONTRA DOBLE CLIC)
     ======================================================================== */
  function abrirCarta() {
    if (estadoActual !== ESTADOS.CERRADA) {
      return;
    }

    estadoActual = ESTADOS.ABRIENDO;
    botonSobre.disabled = true;
    botonCerrar.disabled = true;
    limpiarTemporizadores();

    // Modo rápido y suave si el usuario prefiere movimiento reducido
    if (prefiereMovimientoReducido()) {
      contenedorSobre.classList.add("es-oculto");
      document.body.classList.add("carta-abierta");
      escenarioCarta.scrollTop = 0;
      escenarioCarta.setAttribute("aria-hidden", "false");
      botonSobre.setAttribute("aria-expanded", "true");
      escenarioCarta.classList.add("es-abierta");

      programar(function () {
        estadoActual = ESTADOS.ABIERTA;
        botonCerrar.disabled = false;
        enfocarSinDesplazar(botonCerrar);
      }, 220);
      return;
    }

    // Paso 1: Se abre la solapa del sobre blanco y desaparece el sello
    botonSobre.classList.add("solapa-abierta");

    // Paso 2: La carta doblada sale hacia arriba del sobre
    programar(function () {
      botonSobre.classList.add("carta-saliendo");
    }, 520);

    // Paso 3: El sobre desciende y el pliego doblado pasa al frente
    programar(function () {
      contenedorSobre.classList.add("es-oculto");
      escenarioPliego.classList.add("es-visible");
      void escenarioPliego.offsetWidth;
      escenarioPliego.classList.add("en-centro");
    }, 1120);

    // Paso 4: Se desdobla el pliegue inferior como una hoja real
    programar(function () {
      pliego3d.classList.add("despliegue-inferior");
    }, 1340);

    // Paso 5: Se desdobla el pliegue superior y surgen pétalos y corazones
    programar(function () {
      pliego3d.classList.add("despliegue-superior");
      iniciarParticulas();
    }, 1530);

    // Paso 6: Aparece la carta abierta y legible
    programar(function () {
      document.body.classList.add("carta-abierta");
      escenarioCarta.scrollTop = 0;
      escenarioCarta.setAttribute("aria-hidden", "false");
      botonSobre.setAttribute("aria-expanded", "true");
      escenarioCarta.classList.add("es-abierta");
      escenarioPliego.classList.add("es-desvaneciendo");
    }, 2160);

    // Paso 7: Fin de la animación y habilitación del botón cerrar
    programar(function () {
      escenarioPliego.classList.remove("es-visible", "es-desvaneciendo");
      estadoActual = ESTADOS.ABIERTA;
      botonCerrar.disabled = false;
      enfocarSinDesplazar(botonCerrar);
    }, 2580);
  }

  function cerrarCarta() {
    if (estadoActual !== ESTADOS.ABIERTA) {
      return;
    }

    estadoActual = ESTADOS.CERRANDO;
    botonCerrar.disabled = true;
    botonSobre.disabled = true;
    limpiarTemporizadores();
    detenerParticulas();

    // Modo rápido si el usuario prefiere movimiento reducido
    if (prefiereMovimientoReducido()) {
      escenarioCarta.classList.remove("es-abierta");
      escenarioCarta.setAttribute("aria-hidden", "true");
      botonSobre.setAttribute("aria-expanded", "false");
      document.body.classList.remove("carta-abierta");
      botonSobre.classList.remove("carta-saliendo", "solapa-abierta");
      pliego3d.classList.remove("despliegue-superior", "despliegue-inferior");
      escenarioPliego.classList.remove("es-visible", "en-centro", "es-desvaneciendo");
      contenedorSobre.classList.remove("es-oculto");

      programar(function () {
        estadoActual = ESTADOS.CERRADA;
        botonSobre.disabled = false;
        enfocarSinDesplazar(botonSobre);
      }, 220);
      return;
    }

    // Paso 1: Mostrar el pliego abierto debajo y desvanecer el texto
    pliego3d.classList.add("despliegue-inferior", "despliegue-superior");
    escenarioPliego.classList.remove("es-desvaneciendo");
    escenarioPliego.classList.add("es-visible", "en-centro");

    escenarioCarta.classList.remove("es-abierta");
    escenarioCarta.setAttribute("aria-hidden", "true");
    botonSobre.setAttribute("aria-expanded", "false");

    // Paso 2: Doblar el tercio superior hacia abajo
    programar(function () {
      pliego3d.classList.remove("despliegue-superior");
    }, 360);

    // Paso 3: Doblar el tercio inferior hacia arriba
    programar(function () {
      pliego3d.classList.remove("despliegue-inferior");
    }, 550);

    // Paso 4: Reaparece el sobre abierto mientras el pliego se recoge
    programar(function () {
      escenarioPliego.classList.remove("en-centro");
      escenarioPliego.classList.add("es-desvaneciendo");
      contenedorSobre.classList.remove("es-oculto");
      document.body.classList.remove("carta-abierta");
    }, 1150);

    // Paso 5: La carta entra de nuevo en el sobre
    programar(function () {
      escenarioPliego.classList.remove("es-visible", "es-desvaneciendo");
      botonSobre.classList.remove("carta-saliendo");
    }, 1450);

    // Paso 6: Se cierra la solapa y vuelve el sello de corazón rosa
    programar(function () {
      botonSobre.classList.remove("solapa-abierta");
    }, 1980);

    // Paso 7: Sobre listo para volverse a abrir
    programar(function () {
      estadoActual = ESTADOS.CERRADA;
      botonSobre.disabled = false;
      enfocarSinDesplazar(botonSobre);
    }, 2620);
  }

  /* ========================================================================
     6. MÚSICA DE FONDO AUTOMÁTICA AL ENTRAR
     ======================================================================== */
  var musicaPausadaPorUsuario = false;
  var desbloqueoRegistrado = false;
  var eventosDesbloqueo = ["click", "touchend", "pointerdown", "keydown"];

  function actualizarEstadoBotonMusica(sonando) {
    if (!botonMusica) {
      return;
    }
    if (sonando) {
      botonMusica.classList.add("esta-sonando");
      botonMusica.classList.remove("esperando-toque");
      botonMusica.setAttribute("aria-pressed", "true");
      botonMusica.setAttribute("aria-label", "Pausar música de fondo");
    } else {
      botonMusica.classList.remove("esta-sonando");
      botonMusica.setAttribute("aria-pressed", "false");
      botonMusica.setAttribute("aria-label", "Activar música de fondo");
    }
  }

  function quitarDesbloqueoPorGesto() {
    if (!desbloqueoRegistrado) {
      return;
    }
    desbloqueoRegistrado = false;
    eventosDesbloqueo.forEach(function (nombreEvento) {
      document.removeEventListener(nombreEvento, alPrimerGestoUsuario, true);
    });
  }

  function intentarReproducirMusica() {
    if (!musicaFondo || musicaPausadaPorUsuario) {
      return;
    }

    if (!musicaFondo.paused) {
      actualizarEstadoBotonMusica(true);
      quitarDesbloqueoPorGesto();
      return;
    }

    var promesa = musicaFondo.play();
    if (promesa && typeof promesa.then === "function") {
      promesa
        .then(function () {
          actualizarEstadoBotonMusica(true);
          quitarDesbloqueoPorGesto();
        })
        .catch(function () {
          // Si el navegador bloquea el sonido inicial, activarlo al primer toque o clic
          actualizarEstadoBotonMusica(false);
          if (botonMusica && !musicaPausadaPorUsuario) {
            botonMusica.classList.add("esperando-toque");
          }
          registrarDesbloqueoPorGesto();
        });
    }
  }

  function alPrimerGestoUsuario(evento) {
    if (musicaPausadaPorUsuario) {
      quitarDesbloqueoPorGesto();
      return;
    }
    // Si tocó directamente el botón de música, su propio evento click lo gestiona
    if (botonMusica && botonMusica.contains(evento.target)) {
      return;
    }
    intentarReproducirMusica();
  }

  function registrarDesbloqueoPorGesto() {
    if (desbloqueoRegistrado) {
      return;
    }
    desbloqueoRegistrado = true;
    eventosDesbloqueo.forEach(function (nombreEvento) {
      document.addEventListener(nombreEvento, alPrimerGestoUsuario, true);
    });
  }

  function alternarMusica() {
    if (!musicaFondo) {
      return;
    }
    if (musicaFondo.paused) {
      musicaPausadaPorUsuario = false;
      intentarReproducirMusica();
    } else {
      musicaPausadaPorUsuario = true;
      quitarDesbloqueoPorGesto();
      musicaFondo.pause();
      if (botonMusica) {
        botonMusica.classList.remove("esperando-toque");
      }
      actualizarEstadoBotonMusica(false);
    }
  }

  if (musicaFondo) {
    try {
      musicaFondo.volume = 0.72;
    } catch (e) {
      // En iOS el volumen se controla con los botones físicos del dispositivo
    }

    musicaFondo.addEventListener("playing", function () {
      actualizarEstadoBotonMusica(true);
      quitarDesbloqueoPorGesto();
    });

    musicaFondo.addEventListener("pause", function () {
      if (!musicaFondo.ended) {
        actualizarEstadoBotonMusica(false);
      }
    });

    // Intentar reproducir inmediatamente al entrar a index.html
    intentarReproducirMusica();
    window.addEventListener("load", intentarReproducirMusica, { once: true });
  }

  if (botonMusica) {
    botonMusica.addEventListener("click", alternarMusica);
  }

  /* ========================================================================
     7. EVENTOS DE INTERACCIÓN (MOUSE, TÁCTIL, TECLADO Y SISTEMA)
     ======================================================================== */
  botonSobre.addEventListener("click", function () {
    intentarReproducirMusica();
    abrirCarta();
  });
  botonCerrar.addEventListener("click", cerrarCarta);

  // Permitir cerrar con la tecla Escape cuando la carta está abierta
  document.addEventListener("keydown", function (evento) {
    if (evento.key === "Escape" && estadoActual === ESTADOS.ABIERTA) {
      evento.preventDefault();
      cerrarCarta();
    }
  });

  // Pausar creación de pétalos si la pestaña pasa a segundo plano en el celular
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      detenerParticulas();
    } else if (estadoActual === ESTADOS.ABIERTA && !prefiereMovimientoReducido()) {
      iniciarParticulas();
    }
  });

  // Responder dinámicamente si cambia la preferencia de movimiento reducido
  if (consultaMovimientoReducido) {
    var alCambiarMovimiento = function (evento) {
      if (evento.matches) {
        limpiarParticulasActivas();
      } else if (estadoActual === ESTADOS.ABIERTA) {
        iniciarParticulas();
      }
    };

    if (typeof consultaMovimientoReducido.addEventListener === "function") {
      consultaMovimientoReducido.addEventListener("change", alCambiarMovimiento);
    } else if (typeof consultaMovimientoReducido.addListener === "function") {
      consultaMovimientoReducido.addListener(alCambiarMovimiento);
    }
  }
})();
