/** --- ELEMENTOS PRINCIPALES DEL REPRODUCTOR --- */
const tituloCancion = document.querySelector('.reproductor-musica h1');
const nombreArtista = document.querySelector('.reproductor-musica p');
const cancion = document.getElementById('cancion');
const progreso = document.getElementById('progreso');

/** --- CONTROLES DE REPRODUCCIÓN --- */
const iconoControl = document.getElementById('iconoControl');
const botonReproducirPausar = document.querySelector('.controles button.boton-reproducir-pausar');
const botonAtras = document.querySelector('.controles button.atras');
const botonAdelante = document.querySelector('.controles button.adelante');

/** --- ELEMENTOS DE LA BARRA INFERIOR --- */
const barraInferior = document.getElementById('barra-inferior');
const botonAbrirBarra = document.getElementById('boton-abrir-barra');
const botonCerrarBarra = document.getElementById('boton-cerrar-barra');

/** Contenedores de las listas en el HTML */
const contenedorRosarios = document.querySelector('#rosarios-list .lista-audios');
const contenedorCenaculo = document.querySelector('.seccion-oraciones .lista-audios');
const contenedorOtros = document.querySelector('.seccion-otros .lista-audios')

/**
 * @typedef {object} AudioData
 * @property {string} titulo - Título del audio.
 * @property {string} nombre - Información secundaria o duración del audio.
 * @property {string} fuente - Ruta al archivo de audio.
 * @property {string} [icono] - Clase de icono de Bootstrap (bi-).
 */

/** --- DATOS CENTRALES --- */

/** @type {AudioData[]} Audios para la sección "Rosarios" (Asignados por día de la semana) */
const cancionesDiarias = [
    {
        titulo: 'Misterios Gozosos',
        nombre: 'Lunes y Sábado/ 28:04 min',
        fuente: 'music/Santo Rosario en Audio - Misterios de Gozo - Lunes y Sábado.mp3'
    },
    {
        titulo: 'Misterios Dolorosos',
        nombre: 'Martes y Viernes / 27:55 min',
        fuente: 'music/Santo Rosario en Audio - Misterios de Dolor - Martes y Viernes.mp3'
    },
    {
        titulo: 'Misterios Gloriosos',
        nombre: 'Miercoles y Domingos/ 27:52 min',
        fuente: 'music/Santo Rosario en Audio - Misterios de Gloria - Miércoles y Domingo.mp3'
    },
    {
        titulo: 'Misterios Luminosos',
        nombre: 'Jueves/ 27:52 min',
        fuente: 'music/Santo Rosario en Audio - Misterios de Luz - Jueves.mp3'
    }
];

/** @type {AudioData[]} Audios para la sección de Oraciones/Cenáculo */
const cenaculoAudios = [
    {
        titulo: 'Pequeño silenciamiento',
        nombre: 'Oraciones / 03:38 min',
        fuente: 'music/PEQUEÑO SILENCIAMIENTO PADRE IGNACIO LARRAÑAGA.mp3',
        icono: 'bi-book'
    },
    {
        titulo: 'Ven Espíritu Divino',
        nombre: 'Cantos / 03:36 min',
        fuente: 'music/HERMANA GLENDA - Ven Espíritu Divino (oficial).mp3',
        icono: 'bi-music-note-beamed'
    }
];

/** @type {AudioData[]} Audios para la sección "Otros audios" */
const otrosAudios = [
    {
        titulo: 'Perdona a tu Pueblo Señor',
        nombre: 'Oraciones / 05:44 min',
        fuente: 'music/Perdona a tu Pueblo Señor LETRA.mp3',
        icono: 'bi-book'
    },
    {
        titulo: 'Coronilla de la Preciosa Sangre de Nuestro Señor Jesús',
        nombre: 'Oraciones / 32:33 min',
        fuente: 'music/Coronilla de la Preciosa Sangre de Nuestro Señor Jesús.mp3',
        icono: 'bi-book'
    },
    {
        titulo: 'Coronilla de la Divina Misericordia',
        nombre: 'Oraciones / 09:21 min',
        fuente: 'music/CORONILLA DE LA DIVINA MISERICORDIA.mp3',
        icono: 'bi-book'
    },
]

const hoy = new Date();
const diaDeLaSemana = hoy.getDay();

/**
 * Muestra una notificación push al usuario si el navegador lo soporta y el permiso es concedido.
 * @param {string} title - Título de la notificación.
 * @param {NotificationOptions} [options={}] - Opciones para la notificación.
 */
const mostrarNotificacionPush = (title, options = {}) => {
    if (!('Notification' in window)) {
        console.warn('Este navegador no soporta notificaciones.');
        return;
    }
    
    if (Notification.permission === 'granted') {
        new Notification(title, options);
    } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                new Notification(title, options);
            }
        });
    }
};

/**
 * Envía una notificación cuando un audio comienza a reproducirse.
 * @param {string} titulo - Título del audio.
 */
const notificarReproduccion = (titulo) => {
    // La comprobación de 'audioCumpleaños.titulo' se omite aquí por no estar definida en el código proporcionado.
    mostrarNotificacionPush(
        '▶️ Reproduciendo Audio',
        {
            body: `¡Escuchando: ${titulo}!`,
            icon: 'img/icono-app.png'
        }
    );
};

/** @type {Object.<number, number>} Mapeo del día de la semana (0=Dom, 1=Lun...) al índice en `cancionesDiarias` */
const mapeoDiaACancion = {
    0: 2, 
    1: 0, 
    2: 1, 
    3: 2, 
    4: 3, 
    5: 1, 
    6: 0
};

/** @type {number} Índice inicial del audio a cargar, basado en el día de la semana. */
const indiceInicial = mapeoDiaACancion[diaDeLaSemana]; 

/** --- ESTADO GLOBAL --- */
/** @type {NodeListOf<HTMLLIElement>} Lista de todos los ítems de audio en el DOM. */
let listaAudios = []; 
/** @type {number} Índice global del audio actualmente cargado en el reproductor. -1 si ninguno está cargado. */
let audioActualIndex = -1;

/** --- FUNCIÓN DE INYECCIÓN DE HTML --- */

/**
 * Crea el HTML para un ítem de audio (<li>)
 * @param {AudioData} data - Objeto de audio {titulo, nombre, fuente, icono}.
 * @param {number} globalIndex - Índice global en la lista combinada (necesario para la navegación).
 * @returns {string} HTML del elemento <li>.
 */
const crearItemAudioHTML = (data, globalIndex) => {
    const iconoClase = data.icono || 'bi-mic';
    return `
        <li class="item-audio" data-audio-src="${data.fuente}" data-global-index="${globalIndex}" data-original-icon="${iconoClase}">
            <div class="info-audio">
                <i class="bi ${iconoClase}"></i>
                <p class="titulo-audio">${data.titulo}</p>
            </div>
            <span class="duracion">${data.nombre}</span>
        </li>
    `;
};


/**
 * Inyecta los datos de los arrays al DOM y actualiza la listaAudios.
 * Asigna los 'click listeners' a cada ítem de audio.
 */
const inicializarAudiosDOM = () => {
    let globalIndex = 0;
    let htmlRosarios = '';
    let htmlCenaculo = '';
    let htmlOtros = '';

    cancionesDiarias.forEach(audio => {
        htmlRosarios += crearItemAudioHTML(audio, globalIndex++);
    });
    if (contenedorRosarios) contenedorRosarios.innerHTML = htmlRosarios;

    cenaculoAudios.forEach(audio => {
        htmlCenaculo += crearItemAudioHTML(audio, globalIndex++);
    });

    if (contenedorCenaculo) contenedorCenaculo.innerHTML = htmlCenaculo;

    otrosAudios.forEach(audio => {
        htmlOtros += crearItemAudioHTML (audio, globalIndex++);
    })

    if (contenedorOtros) contenedorOtros.innerHTML = htmlOtros;

    listaAudios = document.querySelectorAll('.item-audio');

    listaAudios.forEach((item) => {
        item.addEventListener('click', () => {
            const index = parseInt(item.dataset.globalIndex); 
            cargarAudio(index);
        });
    });
};


/** --- LÓGICA DE CONTROL DE LA BARRA INFERIOR --- */

/** Muestra la barra inferior del reproductor y oculta el botón de abrir. */
const abrirBarra = () => {
    barraInferior.classList.add('activo');
    botonAbrirBarra.style.visibility = 'hidden'; 
};

/** Oculta la barra inferior del reproductor y muestra el botón de abrir. */
const cerrarBarra = () => {
    barraInferior.classList.remove('activo');
    botonAbrirBarra.style.visibility = 'visible'; 
};

if (botonAbrirBarra && botonCerrarBarra) {
    botonAbrirBarra.addEventListener('click', abrirBarra);
    botonCerrarBarra.addEventListener('click', cerrarBarra);
}


/** --- LÓGICA DE REPRODUCCIÓN --- */

/** Inicia la reproducción del audio y actualiza el icono a pausa. */
const reproducirCancion = () => {
    cancion.play();
    iconoControl.classList.add('bi-pause-fill');
    iconoControl.classList.remove('bi-play-fill');
};

/** Pausa la reproducción del audio y actualiza el icono a reproducir. */
const pausarCancion = () => {
    cancion.pause();
    iconoControl.classList.add('bi-play-fill');
    iconoControl.classList.remove('bi-pause-fill');
};

/** Alterna entre reproducir y pausar. Si no hay audio cargado, carga el inicial. */
const reproducirPausar = () => {
    if (audioActualIndex === -1 && listaAudios.length > 0) {
        cargarAudio(indiceInicial); 
    }
    
    if (cancion.paused) {
        reproducirCancion();
    } else {
        pausarCancion(); 
    }
};

botonReproducirPausar.addEventListener('click', reproducirPausar);


/**
 * Carga un audio específico de la lista en el reproductor principal.
 * @param {number} index - Índice global del audio.
 * @param {boolean} [autoPlay=true] - Si se debe reproducir automáticamente.
 */
const cargarAudio = (index, autoPlay = true) => {
    if (index < 0 || index >= listaAudios.length) return;
    
    const item = listaAudios[index];
    const fuente = item.dataset.audioSrc;
    const titulo = item.querySelector('.titulo-audio')?.textContent || 'Título Desconocido';
    const duracion = item.querySelector('.duracion')?.textContent || '';
    
    cancion.src = fuente;
    tituloCancion.textContent = titulo;
    nombreArtista.textContent = duracion; 
    
    audioActualIndex = index;
    resaltarAudioActual(index);

    cancion.load();
    if (autoPlay) {
        cancion.addEventListener('loadeddata', function handler() {
            reproducirCancion();
            notificarReproduccion(titulo); 
            cancion.removeEventListener('loadeddata', handler);
        });
    } else {
        pausarCancion();
    }
    
    if (autoPlay) {
        cerrarBarra(); 
    }
};

/**
 * Resalta el audio que se está reproduciendo en la lista y actualiza su ícono.
 * @param {number} index - Índice del audio actual.
 */
const resaltarAudioActual = (index) => {
    listaAudios.forEach((item, i) => {
        item.classList.remove('activo');
        const icon = item.querySelector('.info-audio i');
        const originalIcon = item.dataset.originalIcon || 'bi-mic'; 
        
        if (icon) {
            Array.from(icon.classList).forEach(cls => {
                if (cls.startsWith('bi-')) {
                    icon.classList.remove(cls);
                }
            });

            if (i === index) {
                icon.classList.add('bi-mic-fill');
            } else {
                icon.classList.add(originalIcon);
            }
        }
    });

    if (index !== -1) {
        listaAudios[index].classList.add('activo');
    }
};


/** --- CONTROL DE TIEMPO Y BARRA DE PROGRESO --- */

/**
 * Actualiza la variable CSS para el ancho visual de la barra de progreso.
 * @param {number} current - Tiempo actual de reproducción.
 * @param {number} duration - Duración total del audio.
 */
const actualizarProgressFill = (current, duration) => {
    const porcentaje = (current / duration) * 100;
    progreso.style.setProperty('--progress-width', `${porcentaje}%`);
};

cancion.addEventListener('loadedmetadata', () => {
    progreso.max = cancion.duration;
    progreso.value = cancion.currentTime;
    actualizarProgressFill(cancion.currentTime, cancion.duration);
});

cancion.addEventListener('timeupdate', () => {
    progreso.value = cancion.currentTime;
    actualizarProgressFill(cancion.currentTime, cancion.duration);
});

progreso.addEventListener('input', () => {
    cancion.currentTime = progreso.value;
    actualizarProgressFill(progreso.value, progreso.max);
});

progreso.addEventListener('change', () => {
    reproducirCancion();    
});


/** --- LÓGICA DE NAVEGACIÓN (ADELANTE/ATRÁS) --- */

/** Carga y reproduce el siguiente audio en la lista (circular). */
const siguienteAudio = () => {
    if (listaAudios.length === 0) return;
    const nextIndex = (audioActualIndex + 1) % listaAudios.length;
    cargarAudio(nextIndex);
};

/** Carga y reproduce el audio anterior en la lista (circular). */
const audioAnterior = () => {
    if (listaAudios.length === 0) return;
    const prevIndex = (audioActualIndex - 1 + listaAudios.length) % listaAudios.length;
    cargarAudio(prevIndex);
};

botonAdelante.addEventListener('click', siguienteAudio);
botonAtras.addEventListener('click', audioAnterior);

cancion.addEventListener('ended', siguienteAudio);


/** Se ejecuta cuando la página está completamente cargada. */
window.onload = () => {
    inicializarAudiosDOM();
    if (listaAudios.length > 0) {
        // Carga el audio inicial sin reproducir automáticamente al cargar la página
        cargarAudio(indiceInicial, false); 
    }
};